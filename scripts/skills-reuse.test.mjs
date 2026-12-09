// Pins the skill text that ARCH-PLUGIN-44 and ARCH-PLUGIN-46 name in their checks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const doc = (...p) => readFileSync(join(root, "skills", ...p), "utf8");
const section = (text, heading) => {
  const parts = text.split(`\n${heading}\n`);
  assert.equal(parts.length, 2, `exactly one "${heading}" section`);
  return parts[1].split("\n## ")[0];
};
const PLATFORM = /\b(React|Next|Vue|Nuxt|Svelte|Tailwind|shadcn|Expo|JSX|TSX)\b/i;

const create = doc("create", "SKILL.md");
const reuseFirst = section(create, "## Reuse first (before writing anything)");
// The ladder runs from its opening line to the sentence that keeps composition free.
const ladder = () => {
  const lines = reuseFirst.split("\n");
  const start = lines.findIndex((l) => /^Extend before new\b/.test(l));
  const end = lines.findIndex((l) => /stay free for design intent\.$/.test(l));
  assert.ok(start >= 0, "the ladder opens with 'Extend before new'");
  assert.ok(end > start, "the ladder closes with the composition-is-free sentence");
  return lines.slice(start, end + 1);
};

test("create's Reuse first section holds the six-step ladder, in order", () => {
  const steps = ladder().filter((l) => /^\d+\. /.test(l));
  assert.equal(steps.length, 6);
  steps.forEach((l, i) => assert.ok(l.startsWith(`${i + 1}. `), l));
  assert.match(steps[0], /Reuse an inventoried component as it is/);
  assert.match(steps[1], /Add a variant/);
  assert.match(steps[2], /Add a slot or children/);
  assert.match(steps[3], /Compose existing components/);
  assert.match(steps[4], /Render from an existing kind list, field schema or column definition through a registry/);
  assert.match(steps[5], /^6\. Only then create a component/);
  assert.match(steps[5], /children and slots and a small closed set of variants over boolean flags/);
  assert.match(ladder()[0], /Before creating a component/);
  assert.match(ladder()[0], /in order/);
});

test("the ladder is at most 12 lines, platform-neutral, and leaves composition free", () => {
  const lines = ladder();
  assert.ok(lines.length <= 12, `ladder is ${lines.length} lines`);
  for (const l of lines) assert.doesNotMatch(l, PLATFORM, l);
  const last = lines[lines.length - 1];
  assert.match(last, /governs how components are built only/);
  assert.match(last, /Page and layout composition, type, colour and motion stay free for design intent\.$/);
});

test("the ladder adds no stop criterion, prop limit or score", () => {
  const text = ladder().join("\n");
  assert.doesNotMatch(text, /\b(stop|score|scored|limit|maximum|at most \d+ props?|no more than)\b/i);
  const stop = section(create, "## Stop condition");
  assert.doesNotMatch(stop, /ladder|variant|registry|html_sinks|dynamic_render/i);
  assert.equal((stop.match(/^- /gm) || []).length, 6, "the stop condition still has its six criteria");
});

test("create links registry.md once, from the registry step of the ladder only", () => {
  const linking = create.split("\n").filter((l) => l.includes("registry.md"));
  assert.equal(linking.length, 1);
  assert.match(linking[0], /^5\. .*\[references\/registry\.md\]\(references\/registry\.md\)/);
  assert.match(linking[0], /before building or changing one/);
  assert.ok(ladder().includes(linking[0]));
});

test("optimise names the order in one sentence and points at registry.md", () => {
  const optimise = doc("optimise", "SKILL.md");
  const lines = optimise.split("\n").filter((l) => l.includes("registry.md"));
  assert.equal(lines.length, 1);
  const sentence = lines[0].split(/(?<=\.)\s+/).find((s) => s.includes("registry.md"));
  assert.match(
    sentence,
    /Before creating a component, try in order: reuse an inventoried one as it is, add a variant, add a slot or children, compose existing components, render through a registry .*, and only then create one\.$/,
  );
  assert.match(sentence, /\(\.\.\/create\/references\/registry\.md\)/);
  assert.match(sentence, /read it before building or changing one/);
  assert.doesNotMatch(sentence, PLATFORM);
});

test("registry.md states every rule of the registry pattern", () => {
  const reg = doc("create", "references", "registry.md");
  const rules = section(reg, "## Rules");
  for (const re of [
    /kind list, field schema or column definition already exists/,
    /Do not hand-write a branch or a form per kind/,
    /One closed map from kind to component/,
    /imported explicitly/,
    /DESIGN\.md Components inventory/,
    /TypeScript.*a missing kind fails typecheck/,
    /An unknown kind resolves to a defined fallback/,
    /Never build an import path or look a component up by a name taken from data/,
    /one shared prop contract/,
    /explicit props, or an object built in code/,
    /Never spread a caller-supplied or data-supplied object onto a component or element/,
    /Validate the data at the boundary with the project's installed schema library when there is one/,
    /Do not add a library/,
    /extend it\. Do not add a second dispatch/,
    /Keep the registry file under the project's components path\. There a registry file counts as a component for reuse-check/,
    /`dynamic_render`/,
    /human review/,
  ])
    assert.match(reg, re);
  assert.equal((rules.match(/^\d+\. /gm) || []).length, 6);
  assert.match(reg, /^Load this before building or changing a registry/m);
});

test("registry.md shows a closed map with a fallback, and the counter-example", () => {
  const reg = doc("create", "references", "registry.md");
  const example = section(reg, "## Example");
  assert.match(example, /satisfies Record<Kind,/);
  assert.match(example, /Object\.hasOwn\(PANELS, kind\) \? PANELS\[kind as Kind\] : UnknownPanel/);
  assert.match(example, /^import \{ UnknownPanel \} from /m);
  assert.doesNotMatch(example, /\{\.\.\./, "the example never spreads");
  assert.doesNotMatch(example, /import\(/, "the example never imports by name");
  const wrong = section(reg, "## Counter-example");
  assert.match(wrong, /\{\.\.\.block\.props\}/);
  assert.match(wrong, /import\(`/);
  assert.match(wrong, /^\/\/ Wrong:/m);
});

test("the registry is a reference, not a new skill, agent or command", () => {
  assert.deepEqual(readdirSync(join(root, "skills")).sort(), ["create", "design-system", "optimise", "verify"]);
  assert.deepEqual(readdirSync(join(root, "agents")), ["design-critic.md"]);
  assert.deepEqual(readdirSync(join(root, "skills", "create", "references")).sort(), [
    "directions.md",
    "mobile.md",
    "registry.md",
    "rubric.md",
    "web.md",
  ]);
  assert.deepEqual(readdirSync(join(root, "skills", "create")).sort(), ["SKILL.md", "references"]);
});

// ---- component security prose (ARCH-PLUGIN-45) ----
const optimiseDoc = doc("optimise", "SKILL.md");
const smellsOf = () => section(optimiseDoc, "## Security smells");

test("create's Finish step and optimise's Security smells report both review lists", () => {
  for (const [name, text] of [
    ["create Finish", section(create, "## Finish")],
    ["optimise Security smells", smellsOf()],
  ]) {
    assert.match(text, /`html_sinks`/, name);
    assert.match(text, /`dynamic_render`/, name);
    assert.match(text, /Report every item[^.]*to the user as needing human review/, name);
    assert.match(text, /A justification never clears one/, name);
    assert.match(text, /do not block the loop/, name);
    assert.match(text, /Never describe a component as secure/, name);
    assert.match(text, /text scan/, name);
    assert.match(text, /`react\/no-danger`/, name);
    assert.match(text, /`vue\/no-v-html`/, name);
    assert.match(text, /the project's own linter/, name);
  }
});

test("the review lists add nothing to the loop or the stop condition", () => {
  const stop = section(create, "## Stop condition");
  assert.doesNotMatch(stop, /html_sinks|dynamic_render|human review/);
  assert.equal((stop.match(/^- /gm) || []).length, 6);
  assert.doesNotMatch(section(create, "## Loop (max 3 rounds)"), /html_sinks|dynamic_render/);
});

test("web.md and mobile.md carry the component security lines", () => {
  const security = (ref) => section(doc("create", "references", ref), "## Component security");
  for (const ref of ["web.md", "mobile.md"]) {
    const sec = security(ref);
    assert.match(sec, /No raw-HTML sink fed by a prop/, ref);
    assert.match(sec, /URL-bearing props/, ref);
    assert.match(sec, /scheme/, ref);
    assert.match(sec, /Spread only typed pass-through props, never a data object/, ref);
    assert.match(sec, /human review/, ref);
  }
  for (const s of ["dangerouslySetInnerHTML", "v-html", "{@html", "innerHTML", "javascript:", "href"])
    assert.ok(security("web.md").includes(s), s);
  for (const s of ["WebView", "Linking.openURL"]) assert.ok(security("mobile.md").includes(s), s);
});

test("platform-specific component security lines live in the references, not in a SKILL.md body", () => {
  for (const [name, text] of [
    ["create", create],
    ["optimise", optimiseDoc],
  ])
    for (const re of [/javascript:/, /\bWebView\b/, /Linking\.openURL/, /URL-bearing/, /pass-through props/])
      assert.doesNotMatch(text, re, `${name} ${re}`);
  assert.match(
    smellsOf(),
    /Component security[^.]*\(\.\.\/create\/references\/web\.md\)[^.]*\(\.\.\/create\/references\/mobile\.md\)/,
  );
});
