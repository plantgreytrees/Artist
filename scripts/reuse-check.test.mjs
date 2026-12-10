import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, existsSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { checkReuse } from "./reuse-check.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const fx = join(here, "fixtures", "reuse");
const read = (p) => readFileSync(join(fx, p), "utf8");
const changed = [
  "src/components/PriceCard.tsx",
  "src/app/pricing/layout.tsx",
  "src/app/pricing/page.tsx",
  "package.json",
];
const files = changed.map((path) => ({ path, content: read(path) }));
const designMd = read("DESIGN.md");
const justifications = JSON.parse(read("justifications.json"));
const run = () => checkReuse({ designMd, files, justifications });

test("new component and date-fns are justified", () => {
  const r = run();
  const c = r.new_components.find((x) => x.name === "PriceCard");
  assert.equal(c.justified, true);
  assert.equal(c.reason, "no existing card component");
  assert.equal(
    r.new_components.some((x) => x.name === "Button"),
    false,
  );
  const d = r.new_packages.find((x) => x.name === "date-fns");
  assert.equal(d.justified, true);
  assert.equal(d.duplicates, undefined);
});

test("layout, raw colours and recharts are unjustified", () => {
  const r = run();
  const l = r.new_layouts.find((x) => x.file === "src/app/pricing/layout.tsx");
  assert.equal(l.justified, false);
  const vals = r.raw_colours.map((x) => x.value).sort();
  assert.deepEqual(vals, ["#1d6b4f", "#7b5cff", "#ff0000"]);
  assert.ok(r.raw_colours.every((x) => !x.justified && x.file && x.line > 0));
  const rc = r.new_packages.find((x) => x.name === "recharts");
  assert.equal(rc.justified, false);
  assert.equal(rc.duplicates, "chart.js");
  assert.equal(
    r.new_packages.some((x) => x.name === "chart.js"),
    false,
  );
  assert.equal(r.unjustified, 6);
  assert.equal(r.schema, 4);
});

test("a colour equal to a token value is reported outside token files (strict)", () => {
  const r = run();
  assert.ok(r.raw_colours.some((x) => x.value === "#1d6b4f" && x.file === "src/app/pricing/page.tsx"));
});

test("the same hex inside the declared token file is not reported", () => {
  const r = checkReuse({
    designMd,
    files: [{ path: "src/styles/tokens.css", content: read("src/styles/tokens.css") }],
  });
  assert.deepEqual(r.raw_colours, []);
  assert.deepEqual(r.raw_spacing, []);
  assert.deepEqual(r.raw_motion, []);
});

const one = (path, content) => checkReuse({ designMd, files: [{ path, content }] });

// ---- new_components detection (ARCH-VERIFY-30 a-c). Seeded inline: nothing is added under fixtures/reuse. ----
const BUTTON_ROW = "src/components/Button.tsx";
const onDisk =
  (...paths) =>
  (p) =>
    paths.includes(p);
const comps = (list, opts = {}) =>
  checkReuse({ designMd, files: list.map(([path, content]) => ({ path, content })), ...opts }).new_components;
const cloneBtn = "export function Button() { return null; }\n";

test("a same-name clone under components/ is reported while the inventoried file still exists", () => {
  const r = comps([["src/components/marketing/Button.tsx", cloneBtn]], { exists: onDisk(BUTTON_ROW) });
  assert.deepEqual(
    r.map((x) => [x.name, x.file, x.justified]),
    [["Button", "src/components/marketing/Button.tsx", false]],
  );
});

test("an inventoried name exported outside components/ is reported while the inventoried file still exists", () => {
  const r = comps([["src/features/x.tsx", "const a = 1;\n" + cloneBtn]], { exists: onDisk(BUTTON_ROW) });
  assert.deepEqual(
    r.map((x) => [x.name, x.file, x.line, x.justified]),
    [["Button", "src/features/x.tsx", 2, false]],
  );
});

test("with no exists predicate the inventoried path is assumed present, so a clone is still reported", () => {
  assert.equal(comps([["src/components/marketing/Button.tsx", cloneBtn]]).length, 1);
  assert.equal(comps([["src/features/x.tsx", cloneBtn]]).length, 1);
});

test("a moved component (its inventory row's path is gone) is not reported on either path", () => {
  const gone = () => false;
  assert.deepEqual(comps([["src/components/marketing/Button.tsx", cloneBtn]], { exists: gone }), []);
  assert.deepEqual(comps([["src/features/x.tsx", cloneBtn]], { exists: gone }), []);
});

test("--all without a predicate reads existence from the scanned files: move exempt, clone reported", () => {
  const moved = comps([["src/components/marketing/Button.tsx", cloneBtn]], {
    all: true,
    inventory: { components: [] },
  });
  assert.deepEqual(moved, []);
  const clone = comps(
    [
      [BUTTON_ROW, cloneBtn],
      ["src/components/marketing/Button.tsx", cloneBtn],
    ],
    { all: true, inventory: { components: [] } },
  );
  assert.deepEqual(
    clone.map((x) => x.file),
    ["src/components/marketing/Button.tsx"],
  );
});

test("the file at the inventoried path itself is never a new component", () => {
  assert.deepEqual(comps([[BUTTON_ROW, cloneBtn]], { exists: onDisk(BUTTON_ROW) }), []);
});

test("index files are named by their first exported PascalCase identifier, else their folder", () => {
  const list = [
    ["src/components/Fancy/index.tsx", "const helper = 1;\nexport function FancyCard() { return null; }\n"],
    ["src/components/Other/index.tsx", "const other = () => null;\nexport default other;\n"],
    ["src/components/Tile/index.vue", "<template><div /></template>\n"],
    ["src/components/Barrel/index.ts", 'export { Thing } from "./Thing";\nexport * from "./x";\n'],
  ];
  const r = comps(list);
  assert.deepEqual(
    r.map((x) => [x.name, x.file]),
    [
      ["FancyCard", "src/components/Fancy/index.tsx"],
      ["Other", "src/components/Other/index.tsx"],
      ["Tile", "src/components/Tile/index.vue"],
      ["Barrel", "src/components/Barrel/index.ts"],
    ],
  );
  const j = comps(list, { justifications: { FancyCard: "asked for" } });
  assert.deepEqual(
    j.map((x) => x.justified),
    [true, false, false, false],
  );
});

test("an index file re-declaring an inventoried name is a clone", () => {
  const r = comps([["src/components/cta/index.tsx", "export default function Button() { return null; }\n"]], {
    exists: onDisk(BUTTON_ROW),
  });
  assert.deepEqual(
    r.map((x) => [x.name, x.file]),
    [["Button", "src/components/cta/index.tsx"]],
  );
});

test("new components are de-duplicated by name and path, never by name alone", () => {
  const card = "export function Card() { return null; }\n";
  const two = comps([
    ["src/components/a/Card.tsx", card],
    ["src/components/b/Card.tsx", card],
  ]);
  assert.deepEqual(
    two.map((x) => [x.name, x.file]),
    [
      ["Card", "src/components/a/Card.tsx"],
      ["Card", "src/components/b/Card.tsx"],
    ],
  );
  const exported = comps([
    ["src/features/a.tsx", card],
    ["src/features/b.tsx", card],
  ]);
  assert.deepEqual(
    exported.map((x) => x.file),
    ["src/features/a.tsx", "src/features/b.tsx"],
  );
  const same = comps([
    ["src/components/a/Card.tsx", card],
    ["src/components/a/Card.tsx", card],
  ]);
  assert.equal(same.length, 1);
  assert.equal(comps([["src/features/a.tsx", card + card]]).length, 1);
});

test("off-scale spacing in CSS and Tailwind arbitrary values is raw_spacing", () => {
  const r = one("src/a.tsx", 'const s = { padding: "13px" }; const c = "p-[13px] md:gap-[0.8125rem]";');
  assert.deepEqual(r.raw_spacing.map((x) => x.value).sort(), ["0.8125rem", "13px"]);
  assert.ok(r.raw_spacing.every((x) => !x.justified && x.file === "src/a.tsx" && x.line === 1));
  const css = one("src/a.css", ".a{ padding: 13px 16px; margin-top: 7px }");
  assert.deepEqual(css.raw_spacing.map((x) => x.value).sort(), ["13px", "7px"]);
});

test("on-scale spacing is not reported", () => {
  const r = one(
    "src/a.tsx",
    'const s = { padding: "16px", gap: 8 }; const c = "p-4 p-[16px] m-[2rem] mt-0"; const w = "w-[13px]";',
  );
  assert.deepEqual(r.raw_spacing, []);
});

test("raw durations and unknown easings are raw_motion; token values are not", () => {
  const r = one(
    "src/a.css",
    ".a{ transition: opacity 0.42s ease; animation-duration: 420ms; transition-timing-function: cubic-bezier(0.1, 0.9, 0.2, 1) }\n@media (prefers-reduced-motion: reduce){.a{transition:none}}",
  );
  assert.deepEqual(r.raw_motion.map((x) => x.value).sort(), ["0.42s", "420ms", "cubic-bezier(0.1,0.9,0.2,1)"].sort());
  const ok = one(
    "src/a.css",
    ".a{ transition: opacity 300ms cubic-bezier(0.2,0,0,1); transition-duration: 150ms }\n@media (prefers-reduced-motion: reduce){.a{transition:none}}",
  );
  assert.deepEqual(ok.raw_motion, []);
  const js = one("src/a.tsx", "const t = { duration: 0.42 }; const u = 'duration-[420ms]'; // useReducedMotion");
  assert.equal(js.raw_motion.length, 2);
});

test("animation without a reduced-motion fallback is flagged", () => {
  const r = checkReuse({
    designMd,
    files: [{ path: "src/components/FadeIn.tsx", content: read("src/components/FadeIn.tsx") }],
    justifications,
  });
  assert.ok(r.missing_reduced_motion.some((x) => x.file === "src/components/FadeIn.tsx" && !x.justified));
  assert.ok(r.raw_motion.some((x) => x.value === "0.42s"));
  for (const sig of [
    "const r = useReducedMotion();",
    "className='motion-reduce:transition-none'",
    "@media (prefers-reduced-motion: reduce) {}",
    "className='motion-safe:animate-spin'",
  ]) {
    const ok = one("src/b.tsx", `<motion.div animate={{x:1}} />\n${sig}`);
    assert.deepEqual(ok.missing_reduced_motion, [], sig);
  }
  assert.deepEqual(one("src/c.tsx", "export const c = 1;").missing_reduced_motion, []);
  for (const code of [
    "gsap.to(a, {x:1})",
    "Animated.timing(v)",
    "withTiming(1)",
    "@keyframes spin{}",
    "animation: spin 1s",
  ])
    assert.equal(one("src/d.ts", code).missing_reduced_motion.length, 1, code);
});

// ---- duplicates[] on new_components (ARCH-VERIFY-30 d). The Components table is seeded inline. ----
const withComponents = (header, rows) => {
  const table = [header, header.replace(/[^|]+/g, "---"), ...rows].join("\n");
  const md = designMd.replace(
    "| name | path | use |\n|---|---|---|\n| Button | src/components/Button.tsx | actions |",
    table,
  );
  assert.notEqual(md, designMd, "the fixture Components table was replaced");
  return md;
};
const propsMd = withComponents("| name | path | props | use |", [
  "| Button | src/components/Button.tsx | label, variant? | actions |",
  "| PriceCard | src/components/PriceCard.tsx | title, price, features, cta?, className? | pricing |",
  "| PlanCard | src/components/PlanCard.tsx | title, price, features, cta | plans |",
  "| Wrapper | src/components/Wrapper.tsx | children, className, title | layout |",
]);
const mkComp = (name, props) =>
  `type ${name}Props = { ${props.map((p) => `${p}: string`).join("; ")} };\nexport function ${name}({ ${props.join(", ")} }: ${name}Props) { return null; }\n`;
const dupOf = (md, path, content, opts = {}) =>
  checkReuse({ designMd: md, files: [{ path, content }], ...opts }).new_components.find((x) => x.file === path);

test("a new component names the inventoried components it duplicates by props, sorted", () => {
  const c = dupOf(
    propsMd,
    "src/components/PricingCard.tsx",
    mkComp("PricingCard", ["title", "price", "features", "cta", "className"]),
  );
  assert.deepEqual(c.duplicates, ["PlanCard", "PriceCard"]);
  assert.equal(c.justified, false);
});

test("a same-name clone names the row it clones", () => {
  const c = dupOf(propsMd, "src/components/marketing/Button.tsx", mkComp("Button", ["size"]), {
    exists: () => true,
  });
  assert.deepEqual(c.duplicates, ["Button"]);
  const viaExport = dupOf(propsMd, "src/features/x.tsx", mkComp("Button", ["size"]), { exists: () => true });
  assert.deepEqual(viaExport.duplicates, ["Button"]);
});

test("duplicates is omitted when no row clears the near-duplicate rule", () => {
  const below = dupOf(propsMd, "src/components/Lite.tsx", mkComp("Lite", ["title", "price", "features"]));
  assert.equal("duplicates" in below, false, "3 of 4 shared props is 0.75, under 0.8");
  const one = dupOf(propsMd, "src/components/Solo.tsx", mkComp("Solo", ["title"]));
  assert.equal("duplicates" in one, false, "fewer than two meaningful props");
  const generic = dupOf(propsMd, "src/components/Shell.tsx", mkComp("Shell", ["children", "className", "title"]));
  assert.equal("duplicates" in generic, false, "children and className are dropped before comparing");
  const fresh = dupOf(propsMd, "src/components/Chart.tsx", mkComp("Chart", ["series", "axis"]));
  assert.equal("duplicates" in fresh, false);
});

test("a Components table without a props column gives same-name matches only", () => {
  const md = withComponents("| name | path | use |", [
    "| Button | src/components/Button.tsx | actions |",
    "| PriceCard | src/components/PriceCard.tsx | pricing |",
  ]);
  const overlap = dupOf(md, "src/components/PricingCard.tsx", mkComp("PricingCard", ["title", "price", "features"]));
  assert.equal("duplicates" in overlap, false);
  const clone = dupOf(md, "src/components/marketing/Button.tsx", mkComp("Button", ["label", "variant"]), {
    exists: () => true,
  });
  assert.deepEqual(clone.duplicates, ["Button"]);
});

test("a justification records a reason but leaves duplicates in place, in every mode", () => {
  const path = "src/components/PricingCard.tsx";
  const content = mkComp("PricingCard", ["title", "price", "features", "cta"]);
  const j = dupOf(propsMd, path, content, { justifications: { PricingCard: "asked for" } });
  assert.equal(j.justified, true);
  assert.deepEqual(j.duplicates, ["PlanCard", "PriceCard"]);
  const all = dupOf(propsMd, path, content, { all: true, inventory: { components: [] } });
  assert.deepEqual(all.duplicates, ["PlanCard", "PriceCard"]);
});

const fixtureInventory = () => JSON.parse(read("docs/design/inventory.json"));
const pricingCard = {
  path: "src/components/PricingCard.tsx",
  content:
    "type PricingCardProps = { price: string; period: string };\nexport function PricingCard({ price, period }: PricingCardProps) { return <div>{price}/{period}</div>; }\n",
};
const allFiles = () => [
  ...[...changed, "src/components/Button.tsx", "src/components/FadeIn.tsx", "src/styles/tokens.css"].map((path) => ({
    path,
    content: read(path),
  })),
  pricingCard,
];

test("--all adds stale inventory and near-duplicates; default mode does not", () => {
  const r = checkReuse({ designMd, files: allFiles(), justifications, all: true, inventory: fixtureInventory() });
  assert.ok(
    r.stale_inventory.some((x) => x.name === "OldBanner" && x.file === "src/components/OldBanner.tsx" && !x.justified),
  );
  assert.equal(
    r.stale_inventory.some((x) => x.name === "Button"),
    false,
  );
  const d = r.near_duplicates.find((x) => x.name === "PriceCard");
  assert.ok(d, "PriceCard near-duplicates PricingCard");
  assert.deepEqual([].concat(d.duplicates), ["PricingCard"]);
  assert.equal(d.file, "src/components/PriceCard.tsx");
  assert.ok(
    r.near_duplicates.some((x) => x.name === "PricingCard"),
    "pairwise: both sides are reported",
  );
  const plain = checkReuse({ designMd, files: allFiles(), justifications });
  assert.equal(plain.stale_inventory, undefined);
  assert.equal(plain.near_duplicates, undefined);
});

test("same component name at a different path is a near-duplicate", () => {
  const hero = "export function Hero() { return null; }";
  const r = checkReuse({
    designMd,
    files: [
      { path: "src/components/Hero.tsx", content: hero },
      { path: "src/ui/Hero.tsx", content: hero },
    ],
    all: true,
    inventory: { components: [] },
  });
  assert.ok(r.near_duplicates.some((x) => x.name === "Hero" && x.file === "src/ui/Hero.tsx"));
});

test("format 1 DESIGN.md exits 2 with an instruction", () => {
  const p = mkdtempSync(join(tmpdir(), "fmt1-"));
  writeFileSync(join(p, "DESIGN.md"), designMd.replace("format: 2", "format: 1"));
  const { res } = runCli(join(here, "reuse-check.mjs"), p, ["--files", "x.tsx"]);
  assert.equal(res.status, 2);
  assert.match(res.stderr, /format 2.*design-system init/);
});

test("CLI --all scans every file and writes schema 2 with the new categories", () => {
  const { p, commit } = mkRepo();
  spawnSync("cp", ["-r", fx + "/.", p]);
  writeFileSync(join(p, "src/components/PricingCard.tsx"), pricingCard.content);
  commit();
  writeFileSync(join(p, "src/untracked.tsx"), "export const x = <p style={{color:'#abcdef'}} />;\n");
  mkdirSync(join(p, "node_modules/foo"), { recursive: true });
  writeFileSync(join(p, "node_modules/foo/i.js"), "const c='#999999'");
  const { res, out } = runCli(join(here, "reuse-check.mjs"), p, ["--all"]);
  assert.equal(res.status, 1, res.stderr);
  const j = JSON.parse(readFileSync(join(out, "reuse.json"), "utf8"));
  assert.equal(j.schema, 4);
  assert.ok(j.raw_colours.some((x) => x.value === "#abcdef"));
  assert.equal(
    j.raw_colours.some((x) => x.value === "#999999"),
    false,
  );
  assert.ok(j.missing_reduced_motion.some((x) => x.file === "src/components/FadeIn.tsx"));
  assert.ok(j.stale_inventory.some((x) => x.name === "OldBanner"));
  assert.ok(j.near_duplicates.some((x) => x.name === "PriceCard"));
});

function cli(project, extra = []) {
  const out = mkdtempSync(join(tmpdir(), "reuse-"));
  const res = spawnSync(
    process.execPath,
    [join(here, "reuse-check.mjs"), "--project", project, "--run", out, "--files", changed.join(","), ...extra],
    { encoding: "utf8" },
  );
  return { res, out };
}

test("CLI exits 1 and writes reuse.json with schema 2", () => {
  const { res, out } = cli(fx, ["--justifications", join(fx, "justifications.json")]);
  assert.equal(res.status, 1, res.stderr);
  const j = JSON.parse(readFileSync(join(out, "reuse.json"), "utf8"));
  assert.equal(j.schema, 4);
  assert.equal(j.unjustified, 6);
});

test("CLI exits 0 when everything is justified", () => {
  const all = {
    ...justifications,
    "src/app/pricing/layout.tsx": "x",
    "#7b5cff": "x",
    "#ff0000": "x",
    "#1d6b4f": "x",
    "13px": "x",
    recharts: "x",
  };
  const jf = join(mkdtempSync(join(tmpdir(), "just-")), "justifications.json");
  writeFileSync(jf, JSON.stringify(all));
  const { res, out } = cli(fx, ["--justifications", jf]);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(JSON.parse(readFileSync(join(out, "reuse.json"), "utf8")).unjustified, 0);
});

test("missing DESIGN.md exits 2", () => {
  const empty = mkdtempSync(join(tmpdir(), "nodesign-"));
  const { res } = cli(empty);
  assert.equal(res.status, 2);
});

test("without --files, untracked new files are checked too", () => {
  const p = mkdtempSync(join(tmpdir(), "untracked-"));
  const git = (...args) => spawnSync("git", ["-C", p, ...args], { encoding: "utf8" });
  git("init", "-q");
  writeFileSync(join(p, "DESIGN.md"), designMd);
  git("add", "DESIGN.md");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "base");
  spawnSync("mkdir", ["-p", join(p, "src/components")]);
  writeFileSync(join(p, "src/components/PriceCard.tsx"), read("src/components/PriceCard.tsx"));
  const out = mkdtempSync(join(tmpdir(), "reuse-"));
  const res = spawnSync(process.execPath, [join(here, "reuse-check.mjs"), "--project", p, "--run", out], {
    encoding: "utf8",
  });
  assert.equal(res.status, 1, res.stderr);
  const j = JSON.parse(readFileSync(join(out, "reuse.json"), "utf8"));
  assert.ok(j.new_components.some((x) => x.name === "PriceCard"));
});

test("bad JSON exits 2", () => {
  const p = mkdtempSync(join(tmpdir(), "badjson-"));
  writeFileSync(join(p, "DESIGN.md"), designMd);
  writeFileSync(join(p, "package.json"), "{nope");
  const out = mkdtempSync(join(tmpdir(), "reuse-"));
  const res = spawnSync(
    process.execPath,
    [join(here, "reuse-check.mjs"), "--project", p, "--run", out, "--files", "package.json"],
    { encoding: "utf8" },
  );
  assert.equal(res.status, 2);
  assert.equal(existsSync(join(out, "reuse.json")), false);
});

const mkRepo = () => {
  const p = mkdtempSync(join(tmpdir(), "repo-"));
  const git = (...args) => spawnSync("git", ["-C", p, ...args], { encoding: "utf8" });
  git("init", "-q");
  return {
    p,
    git,
    commit: () => {
      git("add", "-A");
      git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "c");
    },
  };
};
const runCli = (script, project, extra = []) => {
  const out = mkdtempSync(join(tmpdir(), "reuse-"));
  const res = spawnSync(process.execPath, [script, "--project", project, "--run", out, ...extra], { encoding: "utf8" });
  return { res, out };
};

test("W1: project in a monorepo subdirectory sees edited committed files", () => {
  const { p, commit } = mkRepo();
  const web = join(p, "mono", "web");
  mkdirSync(join(web, "src/components"), { recursive: true });
  writeFileSync(join(web, "DESIGN.md"), designMd);
  writeFileSync(join(web, "src/components/Button.tsx"), "export const Button = () => null;\n");
  commit();
  writeFileSync(
    join(web, "src/components/Button.tsx"),
    "export const Button = () => <p style={{color:'#123456'}} />;\n",
  );
  const { res, out } = runCli(join(here, "reuse-check.mjs"), web);
  assert.equal(res.status, 1, res.stderr);
  const j = JSON.parse(readFileSync(join(out, "reuse.json"), "utf8"));
  assert.ok(j.raw_colours.some((x) => x.value === "#123456"));
});

test("deleted tracked file is not an error", () => {
  const { p, commit } = mkRepo();
  writeFileSync(join(p, "DESIGN.md"), designMd);
  writeFileSync(join(p, "gone.txt"), "x");
  commit();
  rmSync(join(p, "gone.txt"));
  const { res } = runCli(join(here, "reuse-check.mjs"), p);
  assert.equal(res.status, 0, res.stderr);
});

test("unreadable listed file exits 2 naming it", () => {
  const p = mkdtempSync(join(tmpdir(), "unread-"));
  writeFileSync(join(p, "DESIGN.md"), designMd);
  const { res } = runCli(join(here, "reuse-check.mjs"), p, ["--files", "nope.tsx"]);
  assert.equal(res.status, 2);
  assert.match(res.stderr, /nope\.tsx/);
});

test("W2: CLI through a symlinked directory still runs", () => {
  const link = join(mkdtempSync(join(tmpdir(), "lnk-")), "scripts-link");
  symlinkSync(here, link);
  const { res, out } = runCli(join(link, "reuse-check.mjs"), fx, [
    "--files",
    changed.join(","),
    "--justifications",
    join(fx, "justifications.json"),
  ]);
  assert.equal(res.status, 1, res.stderr);
  assert.ok(existsSync(join(out, "reuse.json")));
});

test("W4: .artist/** and binary files are not scanned", () => {
  const { p, commit } = mkRepo();
  writeFileSync(join(p, "DESIGN.md"), designMd);
  commit();
  mkdirSync(join(p, ".artist/runs/x"), { recursive: true });
  writeFileSync(join(p, ".artist/runs/x/375.png"), randomBytes(4096));
  writeFileSync(join(p, ".artist/runs/x/review.html"), "<p style='color:#abcdef'>");
  writeFileSync(join(p, "shot.png"), randomBytes(4096));
  const { res, out } = runCli(join(here, "reuse-check.mjs"), p);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(JSON.parse(readFileSync(join(out, "reuse.json"), "utf8")).raw_colours.length, 0);
});

test("S6: href anchors and var() colour functions are not colours", () => {
  const r = checkReuse({
    designMd,
    files: [
      {
        path: "src/a.css",
        content: 'a{color:hsl(var(--primary))}\n<a href="#feed"></a><a href=#bead></a><b id="#abc"></b>',
      },
    ],
  });
  assert.deepEqual(r.raw_colours, []);
});

// ---- fix2-scan: whole-project audit over a real git repo ----
const AUDIT = join(here, "fixtures", "audit");
const INV = join(here, "inventory.mjs");
const gitCommit = (git) => {
  git("add", "-A");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "c");
};
const auditRepo = ({ only, ignore } = {}) => {
  const { p, git } = mkRepo();
  if (only)
    for (const f of only) {
      mkdirSync(dirname(join(p, f)), { recursive: true });
      writeFileSync(join(p, f), readFileSync(join(AUDIT, f)));
    }
  else spawnSync("cp", ["-r", AUDIT + "/.", p]);
  if (ignore) writeFileSync(join(p, ".gitignore"), ignore);
  gitCommit(git);
  return { p, git };
};
const inventory = (p) => spawnSync(process.execPath, [INV, "--project", p], { encoding: "utf8" });
const reuseAll = (p) => {
  const { res, out } = runCli(join(here, "reuse-check.mjs"), p, ["--all"]);
  const f = join(out, "reuse.json");
  return { res, j: existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null };
};

test("W1: after inventory, --all reports same-name and prop-overlap near-duplicates", () => {
  const { p } = auditRepo();
  assert.equal(inventory(p).status, 0);
  const { res, j } = reuseAll(p);
  assert.equal(res.status, 1, res.stderr);
  const files = j.near_duplicates.map((x) => x.file);
  assert.ok(
    files.includes("src/components/Hero.tsx") && files.includes("src/ui/Hero.tsx"),
    JSON.stringify(j.near_duplicates),
  );
  const banner = j.near_duplicates.find((x) => x.name === "Banner");
  assert.deepEqual([].concat(banner.duplicates), ["Promo"]);
  assert.ok(j.near_duplicates.some((x) => x.name === "Promo"));
  assert.deepEqual(j.stale_inventory, []);
});

test("W1: an inventoried file that was deleted is stale; a fresh inventory has none", () => {
  const { p } = auditRepo();
  assert.equal(inventory(p).status, 0);
  assert.deepEqual(reuseAll(p).j.stale_inventory, []);
  rmSync(join(p, "src/components/Promo.tsx"));
  const { j } = reuseAll(p);
  assert.deepEqual(
    j.stale_inventory.map((x) => x.file),
    ["src/components/Promo.tsx"],
  );
  assert.equal(
    j.near_duplicates.some((x) => x.name === "Banner"),
    false,
  );
});

test("W3: a tracked file deleted without staging does not make --all or inventory exit 2", () => {
  const { p } = auditRepo();
  rmSync(join(p, "src/ui/Hero.tsx"));
  assert.equal(inventory(p).status, 0);
  const { res, j } = reuseAll(p);
  assert.ok(res.status === 0 || res.status === 1, res.stderr);
  assert.ok(j);
});

test("W4: markdown, svg and docs/design/** are not scanned", () => {
  const { p, git } = auditRepo({ only: ["DESIGN.md", "NOTES.md", "public/logo.svg", "src/styles/tokens.css"] });
  mkdirSync(join(p, "docs/design"), { recursive: true });
  writeFileSync(join(p, "docs/design/consistency.md"), "# Consistency\n\n#abcdef at 13px, transition: all 0.42s\n");
  writeFileSync(join(p, "docs/design/extra.css"), "a{color:#abcdef;padding:13px}");
  gitCommit(git);
  const { res, j } = reuseAll(p);
  assert.equal(res.status, 0, res.stderr);
  for (const k of ["raw_colours", "raw_spacing", "raw_motion", "missing_reduced_motion"]) assert.deepEqual(j[k], [], k);
});

test("W5: git-ignored build output is neither inventoried nor flagged", () => {
  const { p } = auditRepo({ ignore: "dist/\n" });
  mkdirSync(join(p, "dist"), { recursive: true });
  writeFileSync(join(p, "dist/Foo.tsx"), "export function Foo() { return <i style={{color:'#abcdef'}} />; }\n");
  assert.equal(inventory(p).status, 0);
  const inv = JSON.parse(readFileSync(join(p, "docs/design/inventory.json"), "utf8"));
  assert.equal(
    inv.components.some((c) => c.name === "Foo"),
    false,
  );
  const { j } = reuseAll(p);
  assert.equal(JSON.stringify(j).includes("dist/Foo.tsx"), false);
  assert.equal(JSON.stringify(j).includes("#abcdef"), false);
});

test("S6: Unparsed rows are not read as packages", () => {
  const md =
    "---\nformat: 2\n---\n## Packages\n| package | version | capability |\n|---|---|---|\n| lucide-react | 1 | icons |\n\n## Unparsed\n| path | reason |\n|---|---|\n| d3 | invalid JSON |\n";
  const r = checkReuse({
    designMd: md,
    files: [{ path: "package.json", content: '{"dependencies":{"recharts":"1"}}' }],
  });
  assert.equal(r.new_packages[0].duplicates, undefined);
});

test("thin wrappers sharing only children are not near-duplicates", () => {
  const designMd = readFileSync(join(here, "fixtures/reuse/DESIGN.md"), "utf8");
  const files = [
    {
      path: "src/components/Card.tsx",
      content:
        "type CardProps = { children: React.ReactNode };\nexport function Card({ children }: CardProps) { return <div>{children}</div>; }\n",
    },
    {
      path: "src/components/Panel.tsx",
      content:
        "type PanelProps = { children: React.ReactNode };\nexport function Panel({ children }: PanelProps) { return <section>{children}</section>; }\n",
    },
    {
      path: "src/components/Box.tsx",
      content:
        "type BoxProps = { children: React.ReactNode; className?: string };\nexport function Box({ children, className }: BoxProps) { return <div className={className}>{children}</div>; }\n",
    },
    {
      path: "src/components/Frame.tsx",
      content:
        "type FrameProps = { children: React.ReactNode; className?: string };\nexport function Frame({ children, className }: FrameProps) { return <section className={className}>{children}</section>; }\n",
    },
  ];
  const r = checkReuse({ designMd, files, all: true, inventory: { components: [], layouts: [], schemas: [] } });
  assert.deepEqual(r.near_duplicates, []);
});

test("components sharing a single meaningful prop are not near-duplicates", () => {
  const designMd = readFileSync(join(here, "fixtures/reuse/DESIGN.md"), "utf8");
  const files = [
    {
      path: "src/components/Price.tsx",
      content:
        "type PriceProps = { price: string };\nexport function Price({ price }: PriceProps) { return <span>{price}</span>; }\n",
    },
    {
      path: "src/components/Cost.tsx",
      content:
        "type CostProps = { price: string };\nexport function Cost({ price }: CostProps) { return <b>{price}</b>; }\n",
    },
  ];
  const r = checkReuse({ designMd, files, all: true, inventory: { components: [], layouts: [], schemas: [] } });
  assert.deepEqual(r.near_duplicates, []);
});

test("--all finds near-duplicate Vue components under their Nuxt names", () => {
  const sfc = '<script setup lang="ts">\ndefineProps<{ title: string; price: string; cta?: string }>()\n</script>\n';
  const files = [
    { path: "package.json", content: '{"dependencies":{"nuxt":"3"}}' },
    { path: "components/pricing/Card.vue", content: sfc },
    { path: "components/shop/PriceTile.vue", content: sfc },
  ];
  const r = checkReuse({ designMd, files, all: true, inventory: { components: [], layouts: [], schemas: [] } });
  assert.deepEqual(
    r.near_duplicates.map((d) => [d.name, [].concat(d.duplicates)]),
    [
      ["PricingCard", ["ShopPriceTile"]],
      ["ShopPriceTile", ["PricingCard"]],
    ],
  );
});

test("a Nuxt layouts/*.vue file missing from DESIGN.md is a new layout", () => {
  const r = one("layouts/marketing.vue", "<template><slot/></template>\n");
  assert.deepEqual(
    r.new_layouts.map((x) => x.name),
    ["layouts/marketing.vue"],
  );
});

// ---- schema 3: ratios (ARCH-VERIFY-22) ----
const R_KEYS = ["ratios", "component_token_literals", "off_token_classes", "prop_synonyms"];
const CAT = ["colours", "spacing", "motion", "reduced_motion", "component_tokens", "component_api"];
const noInv = { components: [], layouts: [], schemas: [] };
const withSection = (extra) => designMd.replace("\n## Platform notes", `\n${extra}\n## Platform notes`);
const btn = (name, size, extra = "") =>
  `type ${name}Props = { size: ${size.map((s) => `"${s}"`).join(" | ")}; ${extra} };\nexport function ${name}({ size }: ${name}Props) { return <b className="bg-action" />; }\n`;
const comp = (name, content) => ({ path: `src/components/${name}.tsx`, content });
const all = (files, md = designMd, justs = {}) =>
  checkReuse({ designMd: md, files, justifications: justs, all: true, inventory: noInv });
const sumOk = (r) => {
  for (const k of CAT) {
    const x = r.ratios[k];
    assert.deepEqual(Object.keys(x), ["conforming", "justified", "unjustified", "total"], k);
    assert.equal(x.conforming + x.justified + x.unjustified, x.total, k);
  }
};

test("schema 4: default mode has none of the --all keys", () => {
  const r = one("src/a.tsx", "const a = 1;");
  assert.equal(r.schema, 4);
  for (const k of R_KEYS) assert.equal(Object.hasOwn(r, k), false, k);
  assert.equal(Object.hasOwn(all([]), "ratios"), true);
});

test("--all ratios: sum invariant per category; justification never makes an item conforming", () => {
  const files = [
    {
      path: "src/a.tsx",
      content:
        'const a = { color: "var(--color-action-primary)", padding: "13px", transition: "opacity 150ms var(--motion-fast)" };\nconst b = "#ff0000";\nconst c = "p-2";',
    },
    { path: "src/b.css", content: ".x{ color:#00ff00; animation: spin 2s linear infinite }" },
    {
      path: "src/c.css",
      content: ".y{ animation: spin 1s; } @media (prefers-reduced-motion: reduce){ .y{animation:none} }",
    },
  ];
  const plain = all(files);
  sumOk(plain);
  assert.equal(plain.ratios.colours.conforming, 1);
  assert.equal(plain.ratios.colours.unjustified, 2);
  assert.equal(plain.ratios.spacing.conforming, 1); // p-2 = 2 x 4px lands on space.2
  assert.equal(plain.ratios.spacing.unjustified, 1);
  assert.equal(plain.ratios.motion.conforming, 1);
  assert.equal(plain.ratios.reduced_motion.conforming, 1);
  assert.equal(plain.ratios.reduced_motion.unjustified, 2);
  const j = all(files, designMd, { "#ff0000": "brand red", "13px": "x", "src/b.css": "decorative" });
  sumOk(j);
  assert.equal(j.ratios.colours.conforming, 1);
  assert.equal(j.ratios.colours.justified, 2); // the file key also justifies b.css colour
  assert.equal(j.ratios.spacing.conforming, 1);
  assert.equal(j.ratios.spacing.justified, 1);
  assert.deepEqual(j.ratios.reduced_motion, { conforming: 1, justified: 1, unjustified: 1, total: 3 });
});

test("--all: a variant-bearing component without a Component tokens block is unjustified; justifiable by name", () => {
  const files = [comp("Chip", btn("Chip", ["sm", "lg"]))];
  const r = all(files);
  assert.deepEqual(r.ratios.component_tokens, { conforming: 0, justified: 0, unjustified: 1, total: 1 });
  assert.equal(r.ratios.colours.conforming, 0);
  const j = all(files, designMd, { Chip: "deliberate" });
  assert.deepEqual(j.ratios.component_tokens, { conforming: 0, justified: 1, unjustified: 0, total: 1 });
  const md = withSection(
    "## Component tokens\n| component | variable | semantic | use |\n|---|---|---|---|\n| Chip | --chip-bg | color.surface | bg |\n",
  );
  const ok = all(files, md);
  assert.deepEqual(ok.ratios.component_tokens, { conforming: 1, justified: 0, unjustified: 0, total: 1 });
  assert.deepEqual(ok.component_token_literals, []);
  const plainComp = all([comp("Plain", "export function Plain() { return <i />; }\n")]);
  assert.equal(plainComp.ratios.component_tokens.total, 0);
});

test("--all: a literal in a Component tokens cell is a component_token_literal and keeps the component off conforming", () => {
  const md = withSection(
    "## Component tokens\n| component | variable | semantic | use |\n|---|---|---|---|\n| Chip | --chip-bg | #ff00ff | bg |\n| Chip | --chip-pad | space.2 | pad |\n",
  );
  const files = [comp("Chip", btn("Chip", ["sm", "lg"]))];
  const r = all(files, md);
  assert.deepEqual(
    r.component_token_literals.map((x) => [x.name, x.value, x.justified]),
    [["Chip.--chip-bg", "#ff00ff", false]],
  );
  assert.equal(r.ratios.component_tokens.conforming, 0);
  assert.equal(r.ratios.component_tokens.unjustified, 1);
  assert.equal(r.unjustified >= 1, true);
  const j = all(files, md, { "Chip.--chip-bg": "legacy" });
  assert.equal(j.component_token_literals[0].justified, true);
  assert.deepEqual(j.ratios.component_tokens, { conforming: 0, justified: 1, unjustified: 0, total: 1 });
  sumOk(j);
});

test("--all component_api: majority value set conforms; tie broken by smallest joined set", () => {
  const maj = all([
    comp("A", btn("A", ["sm", "md"])),
    comp("B", btn("B", ["md", "sm"])),
    comp("C", btn("C", ["lg", "sm"])),
  ]);
  assert.deepEqual(maj.ratios.component_api, { conforming: 2, justified: 0, unjustified: 1, total: 3 });
  const tie = all([comp("A", btn("A", ["sm", "md"])), comp("B", btn("B", ["lg", "xl"]))]);
  // "lg,xl" < "md,sm": B conforms, A does not
  assert.deepEqual(tie.ratios.component_api, { conforming: 1, justified: 0, unjustified: 1, total: 2 });
  const j = all([comp("A", btn("A", ["sm", "md"])), comp("B", btn("B", ["lg", "xl"]))], designMd, { "A.size": "x" });
  assert.deepEqual(j.ratios.component_api, { conforming: 1, justified: 1, unjustified: 0, total: 2 });
  const solo = all([comp("A", btn("A", ["sm", "md"]))]);
  assert.equal(solo.ratios.component_api.total, 0);
});

test("--all: <Component>.<prop> justification keys do not collide with new_components", () => {
  const files = [comp("A", btn("A", ["sm", "md"])), comp("B", btn("B", ["lg", "xl"]))];
  const r = all(files, designMd, { A: "new component reason" });
  assert.equal(r.new_components.find((x) => x.name === "A").justified, true);
  assert.equal(r.ratios.component_api.justified, 0);
  assert.equal(r.ratios.component_api.unjustified, 1);
});

test("--all: off_token_classes and prop_synonyms are advisory and uncounted", () => {
  const files = [
    comp("A", btn("A", ["sm", "md"]).replace("bg-action", "bg-nothing-here")),
    comp("B", btn("B", ["sm", "md"]).replace("size", "scale")),
  ];
  const r = all(files);
  assert.ok(r.off_token_classes.some((x) => x.class === "bg-nothing-here" && x.reason === "unknown"));
  assert.deepEqual(
    r.prop_synonyms.map((x) => [x.props, x.values]),
    [
      [
        ["scale", "size"],
        ["md", "sm"],
      ],
    ],
  );
  const base = all(files.map((f) => ({ ...f, content: f.content.replace("bg-nothing-here", "bg-action") })));
  assert.equal(r.unjustified, base.unjustified);
  sumOk(r);
});

test("--all: docs/design/** is never scanned for ratios and breakpoints are exempt", () => {
  const r = all([
    { path: "docs/design/a.css", content: "a{color:#abcdef;padding:13px;animation:x 2s}" },
    { path: "src/m.css", content: "@media (min-width: 768px){ .a{ color: var(--color-surface) } }" },
  ]);
  assert.deepEqual(r.ratios.colours, { conforming: 1, justified: 0, unjustified: 0, total: 1 });
  assert.equal(r.ratios.spacing.total, 0);
  assert.equal(r.ratios.reduced_motion.total, 0);
  assert.deepEqual(r.raw_spacing, []);
});

// ---- scrutinise round 1: DESIGN.md read through design-md.mjs (ARCH-VERIFY-25) ----
test("a fenced ## Spacing example is not a section; the real Spacing scale still applies", () => {
  const md = withSection(
    "```md\n## Spacing\n| name | value | use |\n|---|---|---|\n| space.x | 13px | example |\n```\n",
  );
  const r = checkReuse({ designMd: md, files: [{ path: "src/a.css", content: ".a{ padding: 13px; margin: 8px }" }] });
  assert.deepEqual(
    r.raw_spacing.map((x) => x.value),
    ["13px"],
  );
});

test("Spacing, Motion, Components and Layouts are read by header name, whatever the column order", () => {
  const flip = (block) =>
    block.replace(/^\| (.+?) \| (.+?) \| (.+?) \|$/gm, (line, a, b, c) =>
      /^-+$/.test(a) ? line : `| ${b} | ${a} | ${c} |`,
    );
  let md = designMd;
  for (const title of ["Spacing", "Motion", "Components", "Layouts"]) {
    md = md.replace(new RegExp(`(## ${title}\\n)([\\s\\S]*?)(\\n\\n)`), (_, h, body, tail) => h + flip(body) + tail);
  }
  assert.match(md, /## Spacing\n\| value \| name \| use \|/);
  assert.match(md, /## Components\n\| path \| name \| use \|/);
  const r = checkReuse({
    designMd: md,
    files: [
      {
        path: "src/a.css",
        content:
          ".a{ padding: 4px 8px; transition: opacity 150ms cubic-bezier(0.2, 0, 0, 1) } @media (prefers-reduced-motion: reduce){.a{transition:none}}",
      },
      { path: "src/components/Button.tsx", content: "export function Button() { return <b />; }\n" },
      { path: "src/app/layout.tsx", content: "export default function L({ children }) { return children; }\n" },
    ],
  });
  assert.deepEqual(r.raw_spacing, []);
  assert.deepEqual(r.raw_motion, []);
  assert.deepEqual(r.new_components, []);
  assert.deepEqual(r.new_layouts, []);
});

test("--all: a Component tokens variable aliasing a colour token counts as a conforming colour reference", () => {
  const md = withSection(
    "## Component tokens\n| component | variable | semantic | use |\n|---|---|---|---|\n| Chip | --chip-bg | color.surface | bg |\n",
  );
  const r = all([{ path: "src/x.css", content: ".chip{ background: var(--chip-bg) }" }], md);
  assert.deepEqual(r.ratios.colours, { conforming: 1, justified: 0, unjustified: 0, total: 1 });
  const lit = withSection(
    "## Component tokens\n| component | variable | semantic | use |\n|---|---|---|---|\n| Chip | --chip-bg | #ff00ff | bg |\n",
  );
  assert.equal(
    all([{ path: "src/x.css", content: ".chip{ background: var(--chip-bg) }" }], lit).ratios.colours.conforming,
    0,
  );
});

test("--all: a file-path justification does not justify component_tokens or component_api items", () => {
  const files = [comp("A", btn("A", ["sm", "md"])), comp("B", btn("B", ["lg", "xl"]))];
  const r = all(files, designMd, { "src/components/A.tsx": "reduced motion handled elsewhere" });
  assert.equal(r.ratios.component_api.justified, 0);
  assert.equal(r.ratios.component_api.unjustified, 1);
  assert.equal(r.ratios.component_tokens.justified, 0);
  sumOk(r);
});

test("a capitalised Spacing table is read by header name", () => {
  const md = designMd.replace("## Spacing\n| name | value | use |", "## Spacing\n| Name | Value | Use |");
  assert.match(md, /\| Name \| Value \| Use \|/);
  const r = checkReuse({ designMd: md, files: [{ path: "src/a.css", content: ".a{ padding: 4px 8px }" }] });
  assert.deepEqual(r.raw_spacing, []);
});

test("CLI resolves a relative --run against --project, whatever the cwd", () => {
  const p = mkdtempSync(join(tmpdir(), "reuse-proj-"));
  spawnSync("cp", ["-r", fx + "/.", p]);
  const elsewhere = mkdtempSync(join(tmpdir(), "reuse-cwd-"));
  const res = spawnSync(
    process.execPath,
    [join(here, "reuse-check.mjs"), "--project", p, "--run", ".artist/audit", "--files", "src/components/Button.tsx"],
    { encoding: "utf8", cwd: elsewhere },
  );
  assert.ok(res.status === 0 || res.status === 1, res.stderr);
  assert.ok(existsSync(join(p, ".artist/audit/reuse.json")));
  assert.equal(existsSync(join(elsewhere, ".artist")), false);
});

test("CLI reads the default justifications.json from the --run folder under --project, whatever the cwd", () => {
  const p = mkdtempSync(join(tmpdir(), "reuse-proj-"));
  spawnSync("cp", ["-r", fx + "/.", p]);
  mkdirSync(join(p, ".artist/audit"), { recursive: true });
  const allJust = {
    ...justifications,
    "src/app/pricing/layout.tsx": "x",
    "#7b5cff": "x",
    "#ff0000": "x",
    "#1d6b4f": "x",
    "13px": "x",
    recharts: "x",
  };
  writeFileSync(join(p, ".artist/audit/justifications.json"), JSON.stringify(allJust));
  const elsewhere = mkdtempSync(join(tmpdir(), "reuse-cwd-"));
  const res = spawnSync(
    process.execPath,
    [join(here, "reuse-check.mjs"), "--project", p, "--run", ".artist/audit", "--files", changed.join(",")],
    { encoding: "utf8", cwd: elsewhere },
  );
  assert.equal(res.status, 0, res.stderr);
  assert.equal(JSON.parse(readFileSync(join(p, ".artist/audit/reuse.json"), "utf8")).unjustified, 0);
});

test("CLI checks the inventoried path on disk: a clone exits 1, a move exits 0", () => {
  const clone = "src/components/marketing/Button.tsx";
  const runIn = (withOriginal) => {
    const p = mkdtempSync(join(tmpdir(), "clone-"));
    writeFileSync(join(p, "DESIGN.md"), designMd);
    mkdirSync(join(p, "src/components/marketing"), { recursive: true });
    writeFileSync(join(p, clone), cloneBtn);
    if (withOriginal) writeFileSync(join(p, "src/components/Button.tsx"), cloneBtn);
    const out = mkdtempSync(join(tmpdir(), "reuse-"));
    const res = spawnSync(
      process.execPath,
      [join(here, "reuse-check.mjs"), "--project", p, "--run", out, "--files", clone],
      { encoding: "utf8" },
    );
    return { res, j: JSON.parse(readFileSync(join(out, "reuse.json"), "utf8")) };
  };
  const cloned = runIn(true);
  assert.equal(cloned.res.status, 1, cloned.res.stderr);
  assert.deepEqual(
    cloned.j.new_components.map((x) => [x.name, x.file]),
    [["Button", clone]],
  );
  const moved = runIn(false);
  assert.equal(moved.res.status, 0, moved.res.stderr);
  assert.deepEqual(moved.j.new_components, []);
});

// ---- html_sinks and dynamic_render: report-only review lists (ARCH-VERIFY-30 e, f) ----
const review = (path, content, opts = {}) => checkReuse({ designMd, files: [{ path, content }], ...opts });
const sinksOf = (path, content) => review(path, content).html_sinks.map((x) => [x.value, x.line]);
const dynOf = (path, content) => review(path, content).dynamic_render.map((x) => [x.value, x.line]);

test("html_sinks lists every raw-HTML sink with its file and line", () => {
  const table = [
    [
      "src/a.tsx",
      "export const A = ({ html }) => (\n  <div dangerouslySetInnerHTML={{ __html: html }} />\n);\n",
      [["dangerouslySetInnerHTML", 2]],
    ],
    ["src/b.vue", '<template>\n  <p>ok</p>\n  <div v-html="raw"></div>\n</template>\n', [["v-html", 3]]],
    ["src/c.svelte", "<script>export let raw;</script>\n<article>{@html raw}</article>\n", [["{@html", 2]]],
    [
      "src/d.ts",
      "el.innerHTML = value;\nel.outerHTML += value;\n",
      [
        [".innerHTML =", 1],
        [".outerHTML =", 2],
      ],
    ],
    ["src/e.js", 'node.insertAdjacentHTML("beforeend", markup);\n', [["insertAdjacentHTML(", 1]]],
    ["src/f.html", "<script>\n  document.body.innerHTML = q;\n</script>\n", [[".innerHTML =", 2]]],
    [
      "src/g.tsx",
      "a.innerHTML = x;\nb.innerHTML = y;\n",
      [
        [".innerHTML =", 1],
        [".innerHTML =", 2],
      ],
    ],
  ];
  for (const [path, content, want] of table) assert.deepEqual(sinksOf(path, content), want, path);
  const item = review("src/a.tsx", table[0][1]).html_sinks[0];
  assert.deepEqual(item, { value: "dangerouslySetInnerHTML", file: "src/a.tsx", line: 2 });
});

test("a sink named in a string, a comment or a comparison is not listed", () => {
  const table = [
    ["src/a.ts", 'const hint = "never use dangerouslySetInnerHTML or v-html";\n'],
    ["src/b.ts", "const hint = 'el.innerHTML = x';\n"],
    ["src/c.ts", 'const tpl = `<div v-html="x"></div> {@html y}`;\n'],
    ["src/d.ts", "// el.innerHTML = x; insertAdjacentHTML(a, b)\nconst a = 1;\n"],
    [
      "src/e.tsx",
      "/* dangerouslySetInnerHTML\n   el.outerHTML = x */\nexport const E = () => <i>{/* v-html */}</i>;\n",
    ],
    ["src/f.vue", '<template>\n  <!-- <div v-html="raw"></div> -->\n  <p>ok</p>\n</template>\n'],
    ["src/g.ts", "if (el.innerHTML === expected || el.outerHTML == other) run();\nconst t = el.innerHTML;\n"],
    ["src/h.css", ".a::after { content: 'v-html' } /* .innerHTML = */\n"],
  ];
  for (const [path, content] of table) assert.deepEqual(sinksOf(path, content), [], path);
});

test("a string or comment before a real sink does not hide it", () => {
  assert.deepEqual(sinksOf("src/a.ts", 'const a = "x"; el.innerHTML = a; // set\n'), [[".innerHTML =", 1]]);
  assert.deepEqual(sinksOf("src/b.vue", '<template>\n  <p>Don\'t</p> <div v-html="raw"></div>\n</template>\n'), [
    ["v-html", 2],
  ]);
  assert.deepEqual(
    sinksOf("src/c.vue", '<template>\n  <a href="https://x.test/a">x</a> <i v-html="raw" />\n</template>\n'),
    [["v-html", 2]],
  );
  assert.deepEqual(sinksOf("src/d.ts", "const t = `a ${(el.innerHTML = v)} b`;\n"), [[".innerHTML =", 1]]);
  assert.deepEqual(sinksOf("src/e.ts", "/* note */ el.outerHTML = v;\n"), [[".outerHTML =", 1]]);
});

test("markup text and unterminated comments never hide a sink (the scan fails towards reporting)", () => {
  const vue = (body) => `<template>\n${body}\n</template>\n`;
  // a glob or `//` in template text is text, not a comment
  assert.deepEqual(sinksOf("src/a.vue", vue('  <p>match src/**/*.ts // all</p>\n  <div v-html="raw" />')), [
    ["v-html", 3],
  ]);
  // two apostrophes around a sink on one line
  assert.deepEqual(sinksOf("src/b.vue", vue("  <p>it's</p> <div v-html=\"raw\" /> <p>it's</p>")), [["v-html", 2]]);
  // code inside an attribute value is still code
  assert.deepEqual(sinksOf("src/c.vue", vue('  <button @click="el.innerHTML = raw">x</button>')), [
    [".innerHTML =", 2],
  ]);
  assert.deepEqual(sinksOf("src/d.html", '<p onclick="this.outerHTML = v">a /* b</p>\n<i id="x"></i>\n'), [
    [".outerHTML =", 1],
  ]);
  // an attribute value holding `>` before :is
  assert.deepEqual(dynOf("src/e.vue", vue('  <component v-if="a > b" :is="kind" />')), [["<component :is", 2]]);
  // comments that never close mask nothing
  assert.deepEqual(sinksOf("src/f.ts", "const r = a /* b;\nel.innerHTML = v;\n"), [[".innerHTML =", 2]]);
  assert.deepEqual(sinksOf("src/g.vue", vue('  <!-- open\n  <div v-html="raw" />')), [["v-html", 3]]);
  assert.deepEqual(sinksOf("src/h.ts", "const t = `open\nel.innerHTML = v;\n"), [[".innerHTML =", 2]]);
  // a <script> block in a .vue file follows code rules; its template follows markup rules
  const sfc =
    '<script setup>\n// el.innerHTML = a\nconst hint = "v-html";\nel.outerHTML = b;\n</script>\n<template>\n  <div v-html="raw" />\n</template>\n';
  assert.deepEqual(sinksOf("src/i.vue", sfc), [
    [".outerHTML =", 4],
    ["v-html", 7],
  ]);
});

test("dynamic_render lists each dynamic component site with its file and line", () => {
  const table = [
    ["src/a.vue", '<template>\n  <component :is="kind" />\n</template>\n', [["<component :is", 2]]],
    [
      "src/b.vue",
      '<template>\n  <component\n    class="x"\n    v-bind:is="kind"\n  />\n</template>\n',
      [["<component v-bind:is", 2]],
    ],
    ["src/c.svelte", "<svelte:component this={Kind} />\n", [["<svelte:component", 1]]],
    ["src/d.ts", "const C = resolveDynamicComponent(name);\n", [["resolveDynamicComponent(", 1]]],
    [
      "src/e.ts",
      "const m = await import(path);\nconst n = import(`./panels/${kind}.tsx`);\n",
      [
        ["import(", 1],
        ["import(", 2],
      ],
    ],
  ];
  for (const [path, content, want] of table) assert.deepEqual(dynOf(path, content), want, path);
  assert.deepEqual(review("src/d.ts", table[3][1]).dynamic_render[0], {
    value: "resolveDynamicComponent(",
    file: "src/d.ts",
    line: 1,
  });
});

test("static imports, literal dynamic imports and a plain <component> are not dynamic_render", () => {
  const table = [
    [
      "src/a.ts",
      'import x from "./x";\nconst m = import("./a");\nconst n = import(\'./b\');\nconst o = import(`./c`);\n',
    ],
    ["src/b.ts", 'type T = typeof import("./types");\nexport const meta = import.meta.url;\n'],
    ["src/c.vue", '<template>\n  <component class="x" />\n  <my-component :is="a" />\n</template>\n'],
    ["src/d.ts", '// import(path)\nconst s = "resolveDynamicComponent(name)";\nreimport(path);\n'],
  ];
  for (const [path, content] of table) assert.deepEqual(dynOf(path, content), [], path);
});

test("the review lists skip DESIGN.md, JSON and docs/design, and exist empty in every mode", () => {
  const sink = "el.innerHTML = x;\nconst m = import(p);\n";
  for (const path of ["DESIGN.md", "data/x.json", "docs/design/snippet.ts", "notes.md"]) {
    const r = review(path, path.endsWith(".json") ? "{}" : sink);
    assert.deepEqual([r.html_sinks, r.dynamic_render], [[], []], path);
  }
  const clean = run();
  assert.deepEqual([clean.html_sinks, clean.dynamic_render], [[], []]);
  const audit = review("src/a.ts", "const a = 1;\n", { all: true, inventory: { components: [] } });
  assert.deepEqual([audit.html_sinks, audit.dynamic_render], [[], []]);
});

test("anti-gaming: no justification alters, labels or counts a review-list item", () => {
  const path = "src/components/Rich.tsx";
  const content =
    "export function Rich({ html, kind }) {\n  const m = import(kind);\n  return <div dangerouslySetInnerHTML={{ __html: html }} />;\n}\n";
  const base = review(path, content);
  assert.equal(base.html_sinks.length, 1);
  assert.equal(base.dynamic_render.length, 1);
  const gamed = review(path, content, {
    justifications: {
      dangerouslySetInnerHTML: "trusted",
      "import(": "trusted",
      [path]: "trusted",
      html_sinks: "trusted",
      dynamic_render: "trusted",
    },
  });
  assert.deepEqual(gamed.html_sinks, base.html_sinks);
  assert.deepEqual(gamed.dynamic_render, base.dynamic_render);
  for (const it of [...gamed.html_sinks, ...gamed.dynamic_render])
    assert.deepEqual(Object.keys(it).sort(), ["file", "line", "value"]);
  // the only counted finding is the new component; the sink and the import add nothing
  assert.equal(base.unjustified, 1);
  const plain = review(path, "export function Rich() {\n  return null;\n}\n");
  assert.equal(plain.unjustified, base.unjustified);
  for (const mode of [{}, { all: true, inventory: { components: [] } }]) {
    const withSink = review("src/x.ts", "el.innerHTML = v;\n", mode);
    const without = review("src/x.ts", "el.textContent = v;\n", mode);
    assert.equal(withSink.unjustified, without.unjustified);
    assert.equal(withSink.html_sinks.length, 1);
    if (mode.all) assert.deepEqual(withSink.ratios, without.ratios);
  }
});

test("CLI: a change whose only finding is a sink exits 0 and still lists it", () => {
  const p = mkdtempSync(join(tmpdir(), "sink-"));
  writeFileSync(join(p, "DESIGN.md"), designMd);
  mkdirSync(join(p, "src"), { recursive: true });
  writeFileSync(join(p, "src/x.ts"), "el.innerHTML = v;\nconst m = import(p);\n");
  const out = mkdtempSync(join(tmpdir(), "reuse-"));
  writeFileSync(join(out, "justifications.json"), JSON.stringify({ ".innerHTML =": "ok", "src/x.ts": "ok" }));
  const res = spawnSync(
    process.execPath,
    [join(here, "reuse-check.mjs"), "--project", p, "--run", out, "--files", "src/x.ts"],
    { encoding: "utf8" },
  );
  assert.equal(res.status, 0, res.stderr);
  const j = JSON.parse(readFileSync(join(out, "reuse.json"), "utf8"));
  assert.equal(j.schema, 4);
  assert.equal(j.unjustified, 0);
  assert.deepEqual(j.html_sinks, [{ value: ".innerHTML =", file: "src/x.ts", line: 1 }]);
  assert.deepEqual(j.dynamic_render, [{ value: "import(", file: "src/x.ts", line: 2 }]);
});

// ---- scrutinise round 1 ----
test("a quote or glob in JSX text never hides a sink on the same line", () => {
  const SINK = [["dangerouslySetInnerHTML", 1]];
  const formatted =
    "export function A({ body }) {\n  return (\n    <p>\n      It's here: <span dangerouslySetInnerHTML={{ __html: render(body, 'inline') }} />\n    </p>\n  );\n}\n";
  assert.deepEqual(sinksOf("src/a.tsx", formatted), [["dangerouslySetInnerHTML", 4]]);
  assert.deepEqual(sinksOf("src/b.tsx", "<p>Don't <b dangerouslySetInnerHTML={{__html: x}} /> isn't it</p>\n"), SINK);
  assert.deepEqual(
    sinksOf("src/c.jsx", '<p>5" screen <i dangerouslySetInnerHTML={{__html: h}} /> and 7" too</p>\n'),
    SINK,
  );
  assert.deepEqual(
    sinksOf("src/d.tsx", "<p>match src/*.ts <i dangerouslySetInnerHTML={{__html: h}} /> {/* note */}</p>\n"),
    SINK,
  );
  assert.deepEqual(
    sinksOf("src/e.tsx", "<p>all of src/**/*.ts</p>\n<i dangerouslySetInnerHTML={{__html: h}} />\n{/* x */}\n"),
    [["dangerouslySetInnerHTML", 2]],
  );
});

test("strings in operand position are still masked", () => {
  const quiet = [
    "const a = 'el.innerHTML = x';\n",
    'call("v-html", "dangerouslySetInnerHTML");\n',
    "const o = { k: 'v-html', l: ['{@html x}'] };\n",
    "function f() {\n  return 'el.outerHTML = x';\n}\n",
    "const t = cond ? 'v-html' : \"insertAdjacentHTML(\";\n",
    "switch (k) {\n  case 'v-html':\n    break;\n}\n",
    "const m = a + 'v-html' || 'v-html';\n",
    "x = typeof y === 'v-html';\n",
    "const list = [\n  'v-html',\n  \"dangerouslySetInnerHTML\",\n];\n",
    "foo(a /* el.innerHTML = x */);\n",
    "const n = 1; /* v-html */\n",
  ];
  for (const src of quiet) assert.deepEqual(sinksOf("src/q.ts", src), [], src);
  assert.deepEqual(sinksOf("src/r.tsx", "<a title=\"v-html\" className='v-html'>x</a>\n"), []);
});

test("an index file is named by its component, not by a leading constant export", () => {
  const src =
    'export const CARD_SIZES = ["sm", "lg"] as const;\nexport const VARIANTS = 2;\nexport function Card() { return null; }\n';
  const files = [{ path: "src/components/Card/index.tsx", content: src }];
  const r = checkReuse({ designMd, files, justifications: { Card: "new card" } });
  assert.deepEqual(
    r.new_components.map((x) => [x.name, x.justified]),
    [["Card", true]],
  );
  assert.equal(r.unjustified, 0);
  // an all-capitals component falls back to its folder name
  const faq = checkReuse({
    designMd,
    files: [{ path: "src/components/FAQ/index.tsx", content: "export function FAQ() { return null; }\n" }],
  });
  assert.deepEqual(
    faq.new_components.map((x) => x.name),
    ["FAQ"],
  );
  // outside components/, a SCREAMING_CASE constant is not a truncated component name
  const page = checkReuse({
    designMd,
    files: [
      {
        path: "src/widgets/Thing.tsx",
        content: "export const MAX_ROWS = 3;\nexport function Thing() { return null; }\n",
      },
    ],
  });
  assert.deepEqual(
    page.new_components.map((x) => x.name),
    ["Thing"],
  );
});

test("a registry file under the components path is reported as a new component", () => {
  const src = "import { ChartPanel } from './ChartPanel';\nexport const PANELS = { chart: ChartPanel };\n";
  const r = checkReuse({ designMd, files: [{ path: "src/components/panels/registry.ts", content: src }] });
  assert.deepEqual(
    r.new_components.map((x) => [x.name, x.file, x.justified]),
    [["registry", "src/components/panels/registry.ts", false]],
  );
  assert.equal(r.unjustified, 1);
});

test("the :is shorthand without a value is a dynamic-render site", () => {
  assert.deepEqual(dynOf("src/a.vue", "<template>\n  <component :is />\n</template>\n"), [["<component :is", 2]]);
  assert.deepEqual(dynOf("src/b.vue", "<template>\n  <component\n    v-bind:is\n  >x</component>\n</template>\n"), [
    ["<component v-bind:is", 2],
  ]);
  assert.deepEqual(dynOf("src/c.vue", '<template>\n  <component :island="x" />\n</template>\n'), []);
});

test("a declared token file is scanned for the review lists, and for nothing else", () => {
  const sink = "el.innerHTML = x;\nconst m = import(p);\n";
  const css = review("src/styles/tokens.css", sink);
  assert.deepEqual(css.html_sinks, [{ value: ".innerHTML =", file: "src/styles/tokens.css", line: 1 }]);
  assert.deepEqual(css.dynamic_render, [{ value: "import(", file: "src/styles/tokens.css", line: 2 }]);
  const md = designMd.replace(
    "- token files: src/styles/tokens.css",
    "- token files: src/styles/tokens.css, src/theme.ts",
  );
  assert.notEqual(md, designMd);
  const files = [{ path: "src/theme.ts", content: "export const c = '#123456';\nel.innerHTML = c;\n" }];
  const r = checkReuse({ designMd: md, files });
  assert.deepEqual(r.html_sinks, [{ value: ".innerHTML =", file: "src/theme.ts", line: 2 }]);
  assert.deepEqual(r.raw_colours, []);
  assert.equal(r.unjustified, 0);
});

// ---- scrutinise round 2 ----
test("a quoted span that holds markup is never blanked, wherever the quote sits", () => {
  const SINK = [["dangerouslySetInnerHTML", 1]];
  const lines = [
    'return <p>Status: "<span dangerouslySetInnerHTML={{ __html: s }} />"</p>;\n',
    '      "Hello, <b dangerouslySetInnerHTML={{ __html: name }} />!" she said.\n',
    "<p>Born in '84, <span dangerouslySetInnerHTML={{__html: bio}} /> and that's that</p>\n",
    "<p>Tip: 'tis the season <i dangerouslySetInnerHTML={{__html: h}} /> isn't it</p>\n",
    '<p>(see "<b dangerouslySetInnerHTML={{__html: h}} />")</p>\n',
    '<p>Tip: "a <b className="x" dangerouslySetInnerHTML={{__html: h}} /> b"</p>\n',
  ];
  for (const src of lines) assert.deepEqual(sinksOf("src/q.tsx", src), SINK, src);
  // strings without markup are still masked, and so is a sink named in a plain string
  assert.deepEqual(sinksOf("src/r.tsx", "const label = cond ? \"dangerouslySetInnerHTML\" : 'v-html';\n"), []);
  assert.deepEqual(sinksOf("src/s.ts", "log('set el.innerHTML = x here');\n"), []);
});

test("a lone backtick in JSX text never hides what follows it", () => {
  const key = "export const K = () => <p>Press <kbd>`</kbd></p>;\n";
  assert.deepEqual(
    sinksOf(
      "src/d.tsx",
      key + "export function A({h}) { return <div dangerouslySetInnerHTML={{__html: h}} />; }\nconst s = `x`;\n",
    ),
    [["dangerouslySetInnerHTML", 2]],
  );
  const e = review("src/e.tsx", key + "el.innerHTML = h;\nconst m = import(p);\nconst s = `x`;\n");
  assert.deepEqual(
    e.html_sinks.map((x) => [x.value, x.line]),
    [[".innerHTML =", 2]],
  );
  assert.deepEqual(
    e.dynamic_render.map((x) => [x.value, x.line]),
    [["import(", 3]],
  );
  // a template literal on one line is still masked, around ${} too
  assert.deepEqual(sinksOf("src/t.ts", "const t = `set el.innerHTML = ${x} then v-html`;\n"), []);
  assert.deepEqual(sinksOf("src/t2.ts", "const t = `a ${f(`el.innerHTML = ${y}`)} v-html`;\n"), []);
  assert.deepEqual(dynOf("src/u.ts", "const m = import(`./a`);\nconst t = `import(x)`;\n"), []);
});

test("template text is blanked only within one line, so an earlier line never changes a later one", () => {
  const key = "export const K = () => <p>Press <kbd>`</kbd></p>;\n";
  const between = "export function f(el, h) {\n  const a = `x`;\n  el.innerHTML = h;\n  return `y`;\n}\n";
  assert.deepEqual(sinksOf("src/d.tsx", key + between), [[".innerHTML =", 4]]);
  assert.deepEqual(
    dynOf("src/i.tsx", key + "const a = `x`;\nconst Page = lazy(() => import(path));\nconst b = `y`;\n"),
    [["import(", 3]],
  );
  // a backtick in JSX text after a colon, where a value could start
  assert.deepEqual(sinksOf("src/j.tsx", "const K = () => <p>Key: `</p>;\n" + between), [[".innerHTML =", 4]]);
  // a markup string that holds a backtick
  assert.deepEqual(
    sinksOf("src/md.js", 'const tick = "<kbd>`</kbd>";\nconst a = `x`;\nel.innerHTML = h;\nconst b = `y`;\n'),
    [[".innerHTML =", 3]],
  );
  // the price, by decision: later lines of a multi-line template literal are read as code
  assert.deepEqual(sinksOf("src/m.ts", "const t = `set el.innerHTML = ${x}\n  then v-html`;\n"), [["v-html", 2]]);
  // the same holds after a ${} expression that spans lines
  assert.deepEqual(sinksOf("src/n.ts", "const t = `a ${fn(\n  b,\n)} v-html`;\nel.outerHTML = t;\n"), [
    ["v-html", 3],
    [".outerHTML =", 4],
  ]);
});

test("outside components/, an all-capitals constant is not a new component", () => {
  const src = "export const SIZES = [1, 2];\nexport const API = 3;\nexport function Thing() { return null; }\n";
  const r = checkReuse({
    designMd,
    files: [{ path: "src/widgets/Thing.tsx", content: src }],
    justifications: { Thing: "new" },
  });
  assert.deepEqual(
    r.new_components.map((x) => x.name),
    ["Thing"],
  );
  assert.equal(r.unjustified, 0);
  const caps = checkReuse({
    designMd,
    files: [
      {
        path: "src/widgets/Faq.tsx",
        content: "export function FAQ() { return null; }\nexport class CTA {}\nexport const Row = () => null;\n",
      },
    ],
  });
  assert.deepEqual(
    caps.new_components.map((x) => x.name),
    ["FAQ", "CTA", "Row"],
  );
});

test("an all-capitals constant is a component when it is a function or a component wrapper", () => {
  const src = [
    "export const FAQ = () => null;",
    "export const CTA = memo(function Inner() { return null; });",
    "export const SEO: FC<Props> = ({ title }) => null;",
    "export const NAV = React.forwardRef((p, ref) => null);",
    "export const ROW = async (p) => null;",
    "export const BOX = function () { return null; };",
    "export const ONE = x => null;",
    "export async function Stats() { return null; }",
    "export const SIZES = [1, 2];",
    "export const API = 3;",
    'export const URL = "https://example.test";',
    "export const MAX_ROWS = () => 3;",
  ].join("\n");
  const r = checkReuse({ designMd, files: [{ path: "src/widgets/Caps.tsx", content: src + "\n" }] });
  assert.deepEqual(
    r.new_components.map((x) => [x.name, x.line]),
    [
      ["FAQ", 1],
      ["CTA", 2],
      ["SEO", 3],
      ["NAV", 4],
      ["ROW", 5],
      ["BOX", 6],
      ["ONE", 7],
      ["Stats", 8],
    ],
  );
});

test("a new component never takes its duplicates from another component of the same file", () => {
  const src =
    "export async function Stats({ label, count }: { label: string; count: number }) { return null; }\n" +
    mkComp("Plan", ["title", "price", "features", "cta"]);
  const r = checkReuse({ designMd: propsMd, files: [{ path: "src/widgets/Stats.tsx", content: src }] });
  assert.deepEqual(
    r.new_components.map((x) => [x.name, x.duplicates]),
    [
      ["Stats", undefined],
      ["Plan", ["PlanCard", "PriceCard"]],
    ],
  );
  // a component the file inventory has no entry for is matched by name only
  const named = checkReuse({
    designMd: propsMd,
    files: [{ path: "src/components/Stats.tsx", content: mkComp("Plan", ["title", "price", "features", "cta"]) }],
  }).new_components.find((x) => x.name === "Stats");
  assert.equal(named.duplicates, undefined);
});

test("a component whose file stem is not its name still names what it duplicates by props", () => {
  const props = ["title", "price", "features", "cta"];
  const kebab = dupOf(propsMd, "src/components/ui/pricing-card.tsx", mkComp("PricingCard", props));
  assert.deepEqual(kebab.duplicates, ["PlanCard", "PriceCard"]);
  const snake = dupOf(propsMd, "src/components/pricing_card.tsx", mkComp("PricingCard", props));
  assert.deepEqual(snake.duplicates, ["PlanCard", "PriceCard"]);
  // Nuxt names a nested component by its path: components/pricing/Card.vue is PricingCard
  const nuxt = checkReuse({
    designMd: propsMd,
    files: [
      { path: "package.json", content: '{"dependencies":{"nuxt":"3"}}' },
      {
        path: "components/pricing/Card.vue",
        content:
          '<script setup lang="ts">\ndefineProps<{ title: string; price: string; features: string; cta: string }>()\n</script>\n<template><div /></template>\n',
      },
    ],
  }).new_components.find((x) => x.file === "components/pricing/Card.vue");
  assert.deepEqual(nuxt.duplicates, ["PlanCard", "PriceCard"]);
});

test("a constant beside the component never stands in for it when props are compared", () => {
  const props = ["title", "price", "features", "cta"];
  const plan = mkComp("Plan", props);
  const path = "src/components/ui/plan.tsx";
  const truncated = dupOf(propsMd, path, "export const PLAN_VARIANTS = { a: 1 };\n" + plan);
  assert.deepEqual(truncated.duplicates, ["PlanCard", "PriceCard"]);
  const capitals = dupOf(propsMd, path, "export const PLAN = { a: 1 };\n" + plan);
  assert.deepEqual(capitals.duplicates, ["PlanCard", "PriceCard"]);
  // a pin, not a regression case: the entry whose name is the stem is taken, not the first of
  // the file; the file is named `Button`, so the inventoried `Button` matches by name too
  const beside = dupOf(
    propsMd,
    "src/components/ui/button.tsx",
    mkComp("AaIconButton", ["icon", "size"]) + mkComp("IconButton", ["icon", "size"]) + mkComp("Button", props),
  );
  assert.equal(beside.name, "Button");
  assert.deepEqual(beside.duplicates, ["Button", "PlanCard", "PriceCard"]);
});

test("a lowercase or kebab-case component file is named by the component it exports", () => {
  const path = "src/components/ui/button.tsx";
  const file = { path, content: mkComp("Button", ["size"]) };
  // a move: the inventoried path is gone
  const moved = checkReuse({ designMd, files: [file], exists: () => false });
  assert.deepEqual(moved.new_components, []);
  assert.equal(moved.unjustified, 0);
  // a clone: the inventoried file is still there, and the table has no props column
  const cloned = checkReuse({ designMd, files: [file], exists: () => true });
  assert.deepEqual(
    cloned.new_components.map((x) => [x.name, x.duplicates, x.justified]),
    [["Button", ["Button"], false]],
  );
  // the component's name is the justification key
  const justified = checkReuse({ designMd, files: [file], exists: () => true, justifications: { Button: "x" } });
  assert.equal(justified.new_components[0].justified, true);
  assert.equal(justified.unjustified, 0);
  // separators are ignored, the component is preferred to a constant, other exports are not taken
  const names = (p, content) => comps([[p, content]]).map((x) => x.name);
  assert.deepEqual(names("src/components/pricing-card.tsx", mkComp("PricingCard", ["a"])), ["PricingCard"]);
  assert.deepEqual(names("src/components/faq.tsx", "export const FAQ = [1];\n" + mkComp("Faq", ["a"])), ["Faq"]);
  assert.deepEqual(names("src/components/tab_bar.jsx", "const TabBar = () => null;\nexport default TabBar;\n"), [
    "TabBar",
  ]);
  assert.deepEqual(names("src/components/helpers.tsx", mkComp("Tooltip", ["a"])), ["helpers"]);
  assert.deepEqual(names("src/components/card.vue", "<template><div /></template>\n"), ["Card"]);
  assert.deepEqual(names("src/components/card.svelte", "<div />\n"), ["card"]);
});

test("a .vue component file is named by its inventory entry, for moves, clones and justifications", () => {
  const sfc =
    '<script setup lang="ts">\ndefineProps<{ title: string; price: string }>()\n</script>\n<template><div /></template>\n';
  const cases = [
    ["src/components/PricingCard.vue", [{ path: "src/components/pricing-card.vue", content: sfc }]],
    [
      "components/PricingCard.vue",
      [
        { path: "package.json", content: '{"dependencies":{"nuxt":"3"}}' },
        { path: "components/pricing/Card.vue", content: sfc },
      ],
    ],
  ];
  for (const [rowPath, files] of cases) {
    const md = withComponents("| name | path | use |", [`| PricingCard | ${rowPath} | pricing |`]);
    const file = files.at(-1).path;
    const moved = checkReuse({ designMd: md, files, exists: () => false });
    assert.deepEqual(moved.new_components, [], file);
    const cloned = checkReuse({ designMd: md, files, exists: () => true });
    assert.deepEqual(
      cloned.new_components.map((x) => [x.name, x.file, x.duplicates, x.justified]),
      [["PricingCard", file, ["PricingCard"], false]],
    );
    const justified = checkReuse({
      designMd: md,
      files,
      exists: () => true,
      justifications: { PricingCard: "x" },
    });
    assert.equal(justified.new_components[0].justified, true, file);
  }
});

const NUXT_SFC =
  '<script setup lang="ts">\ndefineProps<{ title: string; price: string }>()\n</script>\n<template><div /></template>\n';
const nuxtMd = withComponents("| name | path | use |", ["| PricingCard | components/PricingCard.vue | pricing |"]);

test("context files name a Nuxt component and are never scanned themselves", () => {
  const files = [{ path: "components/pricing/Card.vue", content: NUXT_SFC }];
  const context = [{ path: "package.json", content: '{"dependencies":{"nuxt":"3","left-pad":"1"}}' }];
  const moved = checkReuse({ designMd: nuxtMd, files, context, exists: () => false });
  assert.deepEqual(moved.new_components, []);
  assert.deepEqual(moved.new_packages, []);
  assert.equal(moved.unjustified, 0);
  const cloned = checkReuse({
    designMd: nuxtMd,
    files,
    context,
    exists: () => true,
    justifications: { PricingCard: "x" },
  });
  assert.deepEqual(
    cloned.new_components.map((x) => [x.name, x.duplicates, x.justified]),
    [["PricingCard", ["PricingCard"], true]],
  );
  // without the context the app is not known to be Nuxt
  const bare = checkReuse({ designMd: nuxtMd, files, exists: () => false });
  assert.deepEqual(
    bare.new_components.map((x) => x.name),
    ["Card"],
  );
});

test("CLI, diff mode: an unchanged package.json still names a Nuxt component", () => {
  const p = mkdtempSync(join(tmpdir(), "nuxt-diff-"));
  const git = (...args) => spawnSync("git", ["-C", p, ...args], { encoding: "utf8" });
  git("init", "-q");
  writeFileSync(join(p, "DESIGN.md"), nuxtMd);
  writeFileSync(join(p, "package.json"), '{"dependencies":{"nuxt":"3","left-pad":"1"}}');
  git("add", "DESIGN.md", "package.json");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "base");
  spawnSync("mkdir", ["-p", join(p, "components/pricing")]);
  writeFileSync(join(p, "components/pricing/Card.vue"), NUXT_SFC);
  const out = mkdtempSync(join(tmpdir(), "reuse-"));
  const res = spawnSync(process.execPath, [join(here, "reuse-check.mjs"), "--project", p, "--run", out], {
    encoding: "utf8",
  });
  // the inventoried components/PricingCard.vue is not on disk, so this is a move
  assert.equal(res.status, 0, res.stderr);
  const j = JSON.parse(readFileSync(join(out, "reuse.json"), "utf8"));
  assert.deepEqual(j.new_components, []);
  assert.deepEqual(j.new_packages, []);
});

test("a parenthesised value is a function only when an arrow follows it", () => {
  const src = [
    "export const SIZES = (typeof window === 'undefined' ? 1 : 2);",
    "export const API = (process.env.API ?? '');",
    "export const FAQ = () => null;",
    "export const NAV = ({ items }: Props): JSX.Element => null;",
    "export const ROW = async (p) => null;",
  ].join("\n");
  const r = checkReuse({ designMd, files: [{ path: "src/widgets/Caps.tsx", content: src + "\n" }] });
  assert.deepEqual(
    r.new_components.map((x) => x.name),
    ["FAQ", "NAV", "ROW"],
  );
});
