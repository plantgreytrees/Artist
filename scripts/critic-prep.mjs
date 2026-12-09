#!/usr/bin/env node
// critic-prep: stage the rubric inside the project and report, read-only, whether craftsman will let the
// design-critic be dispatched. Usage: node critic-prep.mjs --project <dir>
// Prints one JSON object. Exit 0 for any preflight result (it warns, never blocks: ARCH-PLUGIN-03);
// exit 2 only on a tool error (bad argument, refused path). ARCH-VERIFY-29, ARCH-PLUGIN-43.
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE_RUBRIC = join(HERE, "..", "skills", "create", "references", "rubric.md");
const CRITIC = "artist:design-critic";
// The files craftsman's loadConfig merges over its defaults, in order (later wins).
const CONFIG_FILES = ["craftsman.config.json", "craftsman.project.json"];
const MAX_PARENTS = 8;

// One table: the reason is chosen, the verdict is derived from it, so they cannot disagree.
export const REASONS = Object.freeze({
  allowlisted: true,
  "agent-mode-subagents": true,
  "allowlist-missing": false,
  "no-config-at-root": false,
  "config-unreadable": null,
  "not-craftsman": null,
});

// The closed vocabulary of a round's isolationReason (D3). review-html.mjs shows any string.
export const ISOLATION_REASONS = Object.freeze([
  "allowlist-missing",
  "no-config-at-root",
  "config-unreadable",
  "scope-blocked",
  "unreadable-input",
  "malformed-reply",
  "dispatch-failed",
]);

class ToolError extends Error {}

// --------------------------------------------------------------- staging --

const within = (child, parent) => child.startsWith(parent.endsWith(sep) ? parent : parent + sep);

function lstatOrNull(p) {
  try {
    return lstatSync(p);
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw new ToolError(`cannot inspect ${p}: ${e.message}`);
  }
}

// opts is a test seam: `suffix` replaces the random part of the temp name, `beforeRename(dir, tmp)` runs after the
// write and before the re-check. Production callers pass neither.
export function stageRubric(project, { suffix, beforeRename } = {}) {
  let realProject;
  try {
    if (!statSync(project).isDirectory()) throw new Error("not a directory");
    realProject = realpathSync(project);
  } catch {
    throw new ToolError(`--project ${project} is not a directory`);
  }
  let source;
  try {
    source = readFileSync(SOURCE_RUBRIC);
  } catch (e) {
    throw new ToolError(`cannot read the shipped rubric ${SOURCE_RUBRIC}: ${e.message}`);
  }

  const dir = join(project, ".artist");
  const target = join(dir, "rubric.md");

  const dirStat = lstatOrNull(dir);
  if (dirStat?.isSymbolicLink()) throw new ToolError(`${dir} is a symlink; refusing to stage through it`);
  if (dirStat && !dirStat.isDirectory()) throw new ToolError(`${dir} exists and is not a directory`);
  if (!dirStat) {
    try {
      mkdirSync(dir);
    } catch (e) {
      if (e.code !== "EEXIST") throw new ToolError(`cannot create ${dir}: ${e.message}`);
    }
    // A concurrent run, or a planted link, may have won the race: look again.
    const again = lstatOrNull(dir);
    if (!again || again.isSymbolicLink() || !again.isDirectory()) {
      throw new ToolError(`${dir} is not a plain directory; refusing to stage`);
    }
  }
  let realDir;
  try {
    realDir = realpathSync(dir);
  } catch (e) {
    throw new ToolError(`cannot resolve ${dir}: ${e.message}`);
  }
  if (!within(realDir, realProject)) throw new ToolError(`${dir} resolves outside the project; refusing to stage`);

  const targetStat = lstatOrNull(target);
  if (targetStat?.isSymbolicLink()) throw new ToolError(`${target} is a symlink; refusing to overwrite it`);
  if (targetStat && !targetStat.isFile()) throw new ToolError(`${target} exists and is not a file`);

  let current = null;
  if (targetStat) {
    try {
      current = readFileSync(target);
    } catch {
      current = null;
    }
  }
  if (current && current.equals(source)) return target;

  // A uniquely named temp file in the same directory, then rename: two concurrent runs never leave a torn rubric.
  // "wx" refuses any existing entry, a planted symlink included, so the write cannot be steered elsewhere.
  // The window between the checks above and this write (and between the re-check and the rename) is not closed,
  // only bounded: wx plus an unguessable name mean a swapped directory cannot make the write follow a planted
  // entry, and the re-check refuses a swap that happened after the write.
  const tmp = join(dir, `.rubric.md.${process.pid}.${suffix ?? randomBytes(6).toString("hex")}.tmp`);
  // Clean up only what this run wrote, and only while `dir` is still the directory it wrote into: after a swap,
  // `tmp` resolves through the new link, so removing it would act on a file outside the project.
  let written = false;
  let swapped = false;
  try {
    writeFileSync(tmp, source, { flag: "wx", mode: 0o644 });
    written = true;
    if (beforeRename) beforeRename(dir, tmp);
    // The directory may have been swapped for a link since the first look: check again before the rename.
    const after = lstatOrNull(dir);
    if (!after || after.isSymbolicLink() || !after.isDirectory()) {
      swapped = true;
      throw new ToolError(`${dir} is no longer a plain directory; refusing to stage`);
    }
    if (!within(realpathSync(dir), realProject)) {
      swapped = true;
      throw new ToolError(`${dir} now resolves outside the project; refusing to stage`);
    }
    renameSync(tmp, target);
  } catch (e) {
    // Cleanup must not mask e.
    if (written && !swapped) {
      try {
        rmSync(tmp, { force: true });
      } catch {
        /* best effort */
      }
    }
    if (e instanceof ToolError) throw e;
    throw new ToolError(`cannot stage ${target}: ${e.message}`);
  }
  return target;
}

// ------------------------------------------------------------- preflight --

function gitTop(dir) {
  try {
    const out = execFileSync("git", ["-C", dir, "rev-parse", "--show-toplevel"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5000,
    }).trim();
    return out || null;
  } catch {
    return null;
  }
}

function sameDir(a, b) {
  try {
    return realpathSync(a) === realpathSync(b);
  } catch {
    return false;
  }
}

// Which root craftsman judges: its own rule for CLAUDE_PROJECT_DIR (core.mjs resolveProjectRoot), else --project.
function judgedRoot(project, env) {
  if (env.CLAUDE_PROJECT_DIR) {
    const projectDir = resolve(env.CLAUDE_PROJECT_DIR);
    const top = gitTop(projectDir);
    return { root: !top || sameDir(projectDir, top) ? projectDir : top, rootSource: "project-dir" };
  }
  const top = gitTop(project);
  if (top) return { root: top, rootSource: "project" };
  let root = resolve(project);
  try {
    root = realpathSync(root);
  } catch {
    /* keep the resolved spelling */
  }
  return { root, rootSource: "project" };
}

const isPlain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
function deepMerge(base, over) {
  if (!isPlain(base) || !isPlain(over)) return over;
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = k in base ? deepMerge(base[k], over[k]) : over[k];
  return out;
}

// Read the config files at the root. Returns {state: "absent"|"unreadable"|"ok", execution}; "unreadable" names the file.
function readConfigs(root) {
  let any = false;
  let execution = {};
  for (const name of CONFIG_FILES) {
    const file = join(root, name);
    try {
      lstatSync(file);
    } catch (e) {
      if (e.code === "ENOENT") continue;
      return { state: "unreadable", any: true, file };
    }
    any = true;
    let cfg;
    try {
      cfg = JSON.parse(readFileSync(file, "utf8"));
    } catch {
      return { state: "unreadable", any, file };
    }
    if (!isPlain(cfg)) return { state: "unreadable", any, file };
    if (cfg.execution !== undefined && !isPlain(cfg.execution)) return { state: "unreadable", any, file };
    if (cfg.execution) execution = deepMerge(execution, cfg.execution);
  }
  return any ? { state: "ok", any, execution } : { state: "absent", any };
}

function hasCraftsmanDir(root) {
  try {
    return statSync(join(root, ".craftsman")).isDirectory();
  } catch {
    return false;
  }
}

// The nearest ancestor (at most MAX_PARENTS up) holding a craftsman.config.json, which craftsman will not read.
function parentConfig(root) {
  let dir = root;
  for (let i = 0; i < MAX_PARENTS; i++) {
    const up = dirname(dir);
    if (up === dir) return null;
    const candidate = join(up, CONFIG_FILES[0]);
    if (existsSync(candidate)) return candidate;
    dir = up;
  }
  return null;
}

export function preflight({ project, env = process.env } = {}) {
  const { root, rootSource } = judgedRoot(project, env);
  const configPath = join(root, CONFIG_FILES[0]);
  const result = (reason, message, withPath = true) => ({
    dispatchable: REASONS[reason],
    reason,
    root,
    rootSource,
    configPath: withPath ? configPath : null,
    message,
  });
  const fix = `add "${CRITIC}" to execution.builtinAgents in ${configPath} (or craftsman.project.json)`;

  const configs = readConfigs(root);
  if (!hasCraftsmanDir(root) && !configs.any) {
    return result("not-craftsman", `${root} is not a craftsman project; the critic dispatch is not gated`, false);
  }
  if (configs.state === "unreadable") {
    return result(
      "config-unreadable",
      `${configs.file} could not be read or parsed, so craftsman ignores it; the preflight does not guess the verdict`,
    );
  }
  if (configs.state === "absent") {
    const parent = parentConfig(root);
    const note = parent
      ? ` The parent's config at ${parent} is not read: craftsman reads only the root's own files.`
      : "";
    return result(
      "no-config-at-root",
      `craftsman has no config at ${root}; create ${configPath} with "${CRITIC}" in execution.builtinAgents.${note}`,
    );
  }
  const { agentMode, builtinAgents } = configs.execution;
  if (agentMode === "subagents") {
    return result("agent-mode-subagents", `execution.agentMode is "subagents"; ${CRITIC} may be dispatched`);
  }
  if (Array.isArray(builtinAgents) && builtinAgents.includes(CRITIC)) {
    return result("allowlisted", `${CRITIC} is in execution.builtinAgents`);
  }
  return result("allowlist-missing", `${CRITIC} is not allowed by craftsman; ${fix}`);
}

// -------------------------------------------------------------------- CLI --

function parseArgs(argv) {
  let project = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--project") {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) throw new ToolError("--project needs a directory");
      project = v;
    } else if (a.startsWith("--project=")) {
      project = a.slice("--project=".length);
    } else {
      throw new ToolError(`unknown argument ${a}`);
    }
  }
  if (!project) throw new ToolError("--project <dir> is required");
  return project;
}

export function main(argv = process.argv.slice(2), env = process.env) {
  try {
    const project = resolve(parseArgs(argv));
    const rubric = stageRubric(project);
    const out = { schema: 1, rubric, ...preflight({ project, env }) };
    process.stdout.write(JSON.stringify(out) + "\n");
    return 0;
  } catch (e) {
    if (!(e instanceof ToolError)) throw e;
    process.stderr.write(`critic-prep: ${e.message}\nusage: node critic-prep.mjs --project <dir>\n`);
    return 2;
  }
}

const invoked = (() => {
  try {
    return process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (invoked) process.exitCode = main();
