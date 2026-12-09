import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  readdirSync,
  symlinkSync,
  realpathSync,
  lstatSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, relative, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync, execFile } from "node:child_process";
import { stageRubric } from "./critic-prep.mjs";
import { promisify } from "node:util";

const here = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(here, "critic-prep.mjs");
const SOURCE = join(here, "..", "skills", "create", "references", "rubric.md");
const CRITIC = "artist:design-critic";
const execFileP = promisify(execFile);

const tmp = (p = "cp-") => mkdtempSync(join(tmpdir(), p));
const baseEnv = () => {
  const env = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  return env;
};
function run(args, env = baseEnv()) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", env });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}
const json = (r) => JSON.parse(r.stdout);
function repo(prefix) {
  const d = tmp(prefix);
  execFileSync("git", ["init", "-q"], { cwd: d });
  return d;
}
const put = (dir, name, value) =>
  writeFileSync(join(dir, name), typeof value === "string" ? value : JSON.stringify(value));
// Every file under dir (except .git) with its bytes, for before/after comparison.
function snapshot(dir) {
  const out = {};
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name === ".git") continue;
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out[relative(dir, p)] = e.isSymbolicLink() ? "symlink" : readFileSync(p).toString("base64");
    }
  };
  walk(dir);
  return out;
}
// The snapshot after a run may differ from the one before only by the staged rubric.
function assertOnlyRubricAdded(before, after) {
  const { [join(".artist", "rubric.md")]: staged, ...rest } = after;
  assert.ok(staged !== undefined, "rubric staged");
  assert.deepEqual(rest, before);
}
const preflightOf = (dir, env) => {
  const r = run(["--project", dir], env);
  assert.equal(r.status, 0, r.stderr);
  return json(r);
};

// ---------------------------------------------------------------- staging --

test("stages .artist/rubric.md byte-identical to the shipped rubric, inside the project", () => {
  const dir = tmp();
  const r = run(["--project", dir]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim().split("\n").length, 1, "one JSON line");
  const out = json(r);
  assert.equal(out.schema, 1);
  assert.equal(out.rubric, join(dir, ".artist", "rubric.md"));
  assert.ok(existsSync(out.rubric));
  assert.deepEqual(readFileSync(out.rubric), readFileSync(SOURCE));
  const real = realpathSync(out.rubric);
  assert.ok(real.startsWith(realpathSync(dir) + "/"), "realpath inside the project");
});

test("a hand-edited staged copy is restored; no temp file is left behind", () => {
  const dir = tmp();
  const out = preflightOf(dir);
  writeFileSync(out.rubric, "edited by hand");
  preflightOf(dir);
  assert.deepEqual(readFileSync(out.rubric), readFileSync(SOURCE));
  assert.deepEqual(readdirSync(join(dir, ".artist")), ["rubric.md"]);
});

test("an unchanged staged copy is not rewritten", () => {
  const dir = tmp();
  const out = preflightOf(dir);
  const before = lstatSync(out.rubric).ino;
  preflightOf(dir);
  assert.equal(lstatSync(out.rubric).ino, before);
});

test("concurrent runs leave a whole rubric", async () => {
  const dir = tmp();
  const runs = Array.from({ length: 6 }, () =>
    execFileP(process.execPath, [SCRIPT, "--project", dir], { env: baseEnv() }),
  );
  await Promise.all(runs);
  assert.deepEqual(readFileSync(join(dir, ".artist", "rubric.md")), readFileSync(SOURCE));
  assert.deepEqual(readdirSync(join(dir, ".artist")), ["rubric.md"]);
});

test("exit 2 and nothing written when --project is absent or not a directory", () => {
  const none = run([]);
  assert.equal(none.status, 2);
  assert.match(none.stderr, /--project/);
  assert.equal(none.stdout, "");

  const flagOnly = run(["--project"]);
  assert.equal(flagOnly.status, 2);

  const dir = tmp();
  const file = join(dir, "a-file");
  writeFileSync(file, "x");
  const notDir = run(["--project", file]);
  assert.equal(notDir.status, 2);
  assert.equal(notDir.stdout, "");
  assert.deepEqual(readdirSync(dir), ["a-file"]);

  const missing = run(["--project", join(dir, "nope")]);
  assert.equal(missing.status, 2);
  assert.equal(existsSync(join(dir, "nope")), false);
});

test("exit 2 and nothing written when .artist is a symlink leaving the project", () => {
  const dir = tmp();
  const outside = tmp("cp-out-");
  symlinkSync(outside, join(dir, ".artist"));
  const r = run(["--project", dir]);
  assert.equal(r.status, 2);
  assert.equal(r.stdout, "");
  assert.deepEqual(readdirSync(outside), []);
});

test("exit 2 and nothing written when .artist is a symlink to a directory inside the project", () => {
  const dir = tmp();
  mkdirSync(join(dir, "elsewhere"));
  symlinkSync(join(dir, "elsewhere"), join(dir, ".artist"));
  const r = run(["--project", dir]);
  assert.equal(r.status, 2);
  assert.deepEqual(readdirSync(join(dir, "elsewhere")), []);
});

test("exit 2 when the staged target is a symlink; the link target is untouched", () => {
  const dir = tmp();
  const outside = tmp("cp-out-");
  const victim = join(outside, "victim.md");
  writeFileSync(victim, "keep");
  mkdirSync(join(dir, ".artist"));
  symlinkSync(victim, join(dir, ".artist", "rubric.md"));
  const r = run(["--project", dir]);
  assert.equal(r.status, 2);
  assert.equal(readFileSync(victim, "utf8"), "keep");
});

test("a symlink planted at the old predictable temp name is not followed: its target is untouched", () => {
  const dir = tmp();
  const outside = tmp("cp-out-");
  const victim = join(outside, "victim.md");
  writeFileSync(victim, "keep");
  mkdirSync(join(dir, ".artist"));
  symlinkSync(victim, join(dir, ".artist", `.rubric.md.${process.pid}.tmp`));
  const target = stageRubric(dir);
  assert.equal(readFileSync(victim, "utf8"), "keep");
  assert.equal(target, join(dir, ".artist", "rubric.md"));
  assert.ok(lstatSync(target).isFile() && !lstatSync(target).isSymbolicLink(), "regular file");
  assert.deepEqual(readFileSync(target), readFileSync(SOURCE));
  const left = readdirSync(join(dir, ".artist")).filter(
    (n) => /^\.rubric\.md\..*\.tmp$/.test(n) && n !== `.rubric.md.${process.pid}.tmp`,
  );
  assert.deepEqual(left, [], "no temp file of ours is left");
});

const isToolError = (e) => e instanceof Error && e.constructor.name === "ToolError";

test("a symlink planted at a forced temp name makes stageRubric throw ToolError: wx refuses it, the target is untouched, no rubric is staged", () => {
  const dir = tmp();
  const outside = tmp("cp-out-");
  const victim = join(outside, "victim.md");
  writeFileSync(victim, "keep");
  mkdirSync(join(dir, ".artist"));
  symlinkSync(victim, join(dir, ".artist", `.rubric.md.${process.pid}.fixed.tmp`));
  assert.throws(() => stageRubric(dir, { suffix: "fixed" }), isToolError);
  assert.equal(readFileSync(victim, "utf8"), "keep");
  assert.deepEqual(readdirSync(outside), ["victim.md"]);
  assert.equal(existsSync(join(dir, ".artist", "rubric.md")), false, "no rubric staged");
});

test("a .artist swapped for a link to an outside directory between the write and the rename makes stageRubric throw ToolError: nothing is renamed out and nothing outside is touched", () => {
  const dir = tmp();
  const outside = tmp("cp-out-");
  let planted;
  const beforeRename = (artistDir, tmpFile) => {
    // The attacker's best case: a file with the same name as our temp file already waits in the outside directory.
    rmSync(artistDir, { recursive: true, force: true });
    symlinkSync(outside, artistDir);
    planted = join(outside, basename(tmpFile));
    writeFileSync(planted, "attacker");
  };
  assert.throws(() => stageRubric(dir, { suffix: "swap", beforeRename }), isToolError);
  // The stager must never act through the swapped link: no rubric.md renamed out, and the planted file is
  // neither renamed nor deleted (a cleanup that resolved the temp path through the link would delete it).
  assert.deepEqual(readdirSync(outside), [basename(planted)], "only the attacker's own file is outside");
  assert.equal(readFileSync(planted, "utf8"), "attacker", "the planted file is untouched");
});

test("exit 2, empty stdout and the file unchanged when .artist is a regular file", () => {
  const dir = tmp();
  writeFileSync(join(dir, ".artist"), "not a dir");
  const r = run(["--project", dir]);
  assert.equal(r.status, 2);
  assert.equal(r.stdout, "");
  assert.equal(readFileSync(join(dir, ".artist"), "utf8"), "not a dir");
});

// -------------------------------------------------------------- preflight --

test("a plain repo with no craftsman marker is not-craftsman (null)", () => {
  const dir = repo("cp-plain-");
  const before = snapshot(dir);
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, null);
  assert.equal(out.reason, "not-craftsman");
  assertOnlyRubricAdded(before, snapshot(dir));
});

test(".craftsman present with no config at the root is no-config-at-root (false) and names the file", () => {
  const dir = repo("cp-noconf-");
  mkdirSync(join(dir, ".craftsman"));
  const before = snapshot(dir);
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, false);
  assert.equal(out.reason, "no-config-at-root");
  assert.equal(out.configPath, join(realpathSync(dir), "craftsman.config.json"));
  assert.ok(out.message.includes(out.configPath), out.message);
  assert.ok(out.message.includes(CRITIC), out.message);
  assertOnlyRubricAdded(before, snapshot(dir));
});

test("a config whose builtinAgents lacks the critic is allowlist-missing (false)", () => {
  const dir = repo("cp-missing-");
  put(dir, "craftsman.config.json", { execution: { builtinAgents: ["Explore"] } });
  const before = snapshot(dir);
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, false);
  assert.equal(out.reason, "allowlist-missing");
  assert.ok(out.message.includes(CRITIC));
  assertOnlyRubricAdded(before, snapshot(dir));
});

test("a config with no execution block is allowlist-missing (false)", () => {
  const dir = repo("cp-noexec-");
  put(dir, "craftsman.config.json", { other: 1 });
  assert.equal(preflightOf(dir).reason, "allowlist-missing");
});

test("a near-miss agent name is not the allowlist", () => {
  const dir = repo("cp-near-");
  put(dir, "craftsman.config.json", { execution: { builtinAgents: ["design-critic", "artist:design-critic "] } });
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, false);
  assert.equal(out.reason, "allowlist-missing");
});

test("the critic in builtinAgents is allowlisted (true)", () => {
  const dir = repo("cp-allow-");
  put(dir, "craftsman.config.json", { execution: { builtinAgents: ["Explore", CRITIC] } });
  const before = snapshot(dir);
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, true);
  assert.equal(out.reason, "allowlisted");
  assertOnlyRubricAdded(before, snapshot(dir));
});

test("agentMode subagents is agent-mode-subagents (true)", () => {
  const dir = repo("cp-mode-");
  put(dir, "craftsman.config.json", { execution: { agentMode: "subagents" } });
  const before = snapshot(dir);
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, true);
  assert.equal(out.reason, "agent-mode-subagents");
  assertOnlyRubricAdded(before, snapshot(dir));
});

test("an allowlist only in craftsman.project.json counts, as loadConfig merges it after the first file", () => {
  const dir = repo("cp-project-");
  put(dir, "craftsman.config.json", { execution: { builtinAgents: ["Explore"], agentMode: "root-only" } });
  put(dir, "craftsman.project.json", { execution: { builtinAgents: ["Explore", CRITIC] } });
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, true);
  assert.equal(out.reason, "allowlisted");
});

test("craftsman.project.json overrides craftsman.config.json (later file wins)", () => {
  const dir = repo("cp-override-");
  put(dir, "craftsman.config.json", { execution: { builtinAgents: [CRITIC] } });
  put(dir, "craftsman.project.json", { execution: { builtinAgents: ["Explore"] } });
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, false);
  assert.equal(out.reason, "allowlist-missing");
});

test("execution is deep-merged: agentMode from one file, builtinAgents from the other", () => {
  const dir = repo("cp-deep-");
  put(dir, "craftsman.config.json", { execution: { builtinAgents: [CRITIC] } });
  put(dir, "craftsman.project.json", { execution: { agentMode: "root-only" } });
  assert.equal(preflightOf(dir).reason, "allowlisted");
});

test("a config file without a .craftsman directory still marks a craftsman project", () => {
  const dir = repo("cp-fileonly-");
  put(dir, "craftsman.project.json", { execution: { builtinAgents: [CRITIC] } });
  assert.equal(preflightOf(dir).reason, "allowlisted");
});

test("malformed JSON is config-unreadable (null) and still exits 0", () => {
  const dir = repo("cp-bad-");
  put(dir, "craftsman.config.json", "{ not json");
  const before = snapshot(dir);
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, null);
  assert.equal(out.reason, "config-unreadable");
  assertOnlyRubricAdded(before, snapshot(dir));
});

test("a malformed config beside a valid one: unknown verdict, and the message names the file and says craftsman ignores it", () => {
  const dir = repo("cp-badmsg-");
  put(dir, "craftsman.config.json", "{ not json");
  put(dir, "craftsman.project.json", { execution: { builtinAgents: [CRITIC] } });
  const out = preflightOf(dir);
  assert.equal(out.reason, "config-unreadable");
  assert.equal(out.dispatchable, null);
  assert.ok(out.message.includes("craftsman.config.json"), out.message);
  assert.ok(!out.message.includes("craftsman.project.json"), out.message);
  assert.match(out.message, /ignor/i);
});

test("a malformed second file is config-unreadable even when the first allows", () => {
  const dir = repo("cp-bad2-");
  put(dir, "craftsman.config.json", { execution: { builtinAgents: [CRITIC] } });
  put(dir, "craftsman.project.json", "][");
  const out = preflightOf(dir);
  assert.equal(out.dispatchable, null);
  assert.equal(out.reason, "config-unreadable");
});

test("a config that is a directory or a non-object is config-unreadable, never true", () => {
  const a = repo("cp-dir-");
  mkdirSync(join(a, "craftsman.config.json"));
  assert.equal(preflightOf(a).dispatchable, null);
  const b = repo("cp-arr-");
  put(b, "craftsman.config.json", ["x"]);
  assert.equal(preflightOf(b).dispatchable, null);
  const c = repo("cp-exec-");
  put(c, "craftsman.config.json", { execution: "subagents" });
  const out = preflightOf(c);
  assert.equal(out.dispatchable, null);
  assert.equal(out.reason, "config-unreadable");
});

test("a nested repo with .craftsman and no config of its own is no-config-at-root; the parent's config is not read", () => {
  const outer = repo("cp-outer-");
  put(outer, "craftsman.config.json", { execution: { builtinAgents: [CRITIC] } });
  const inner = join(outer, "sub", "inner");
  mkdirSync(inner, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: inner });
  mkdirSync(join(inner, ".craftsman"));
  const beforeOuter = snapshot(outer);
  const out = preflightOf(inner);
  assert.equal(out.dispatchable, false);
  assert.equal(out.reason, "no-config-at-root");
  assert.equal(out.root, realpathSync(inner));
  assert.equal(out.configPath, join(realpathSync(inner), "craftsman.config.json"));
  assert.ok(out.message.includes(out.configPath), out.message);
  assert.ok(out.message.includes(CRITIC), out.message);
  assert.match(out.message, /parent/i);
  assert.match(out.message, /not read/i);
  assert.ok(out.message.includes(join(realpathSync(outer), "craftsman.config.json")), out.message);
  const after = snapshot(outer);
  delete after[join("sub", "inner", ".artist", "rubric.md")];
  assert.deepEqual(after, beforeOuter);
});

test("CLAUDE_PROJECT_DIR decides the judged root: its git toplevel, reported as project-dir", () => {
  const a = repo("cp-a-");
  const b = repo("cp-b-");
  put(b, "craftsman.config.json", { execution: { builtinAgents: [CRITIC] } });
  mkdirSync(join(b, "pkg"));
  const out = preflightOf(a, { ...baseEnv(), CLAUDE_PROJECT_DIR: join(b, "pkg") });
  assert.equal(out.root, realpathSync(b));
  assert.equal(out.rootSource, "project-dir");
  assert.equal(out.reason, "allowlisted");
  // the rubric is still staged in --project
  assert.ok(existsSync(join(a, ".artist", "rubric.md")));
  assert.equal(existsSync(join(b, ".artist")), false);
});

test("without CLAUDE_PROJECT_DIR the root is the git toplevel of --project", () => {
  const a = repo("cp-top-");
  mkdirSync(join(a, "app"));
  const out = preflightOf(join(a, "app"));
  assert.equal(out.root, realpathSync(a));
  assert.notEqual(out.rootSource, "project-dir");
});

test("outside git the root is --project itself", () => {
  const d = tmp("cp-nogit-");
  const out = preflightOf(d);
  assert.equal(out.root, realpathSync(d));
  assert.equal(out.reason, "not-craftsman");
});

test("dispatchable always agrees with the REASONS table, and the table is the specified one", async () => {
  const mod = await import("./critic-prep.mjs");
  assert.deepEqual(mod.REASONS, {
    allowlisted: true,
    "agent-mode-subagents": true,
    "allowlist-missing": false,
    "no-config-at-root": false,
    "config-unreadable": null,
    "not-craftsman": null,
  });
  for (const dir of [repo("cp-t1-"), repo("cp-t2-")]) {
    const out = preflightOf(dir);
    assert.equal(out.dispatchable, mod.REASONS[out.reason]);
  }
  const direct = mod.preflight({ project: repo("cp-t3-"), env: baseEnv() });
  assert.equal(direct.dispatchable, mod.REASONS[direct.reason]);
});

test("ISOLATION_REASONS is the closed vocabulary", async () => {
  const { ISOLATION_REASONS } = await import("./critic-prep.mjs");
  assert.deepEqual(ISOLATION_REASONS, [
    "allowlist-missing",
    "no-config-at-root",
    "config-unreadable",
    "scope-blocked",
    "unreadable-input",
    "malformed-reply",
    "dispatch-failed",
  ]);
});
