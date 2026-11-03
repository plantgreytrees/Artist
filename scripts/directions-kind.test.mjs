import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SCHOOLS, validateDirections, currentFrom, resolvePick, renderDirections } from "./directions.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const fx = join(here, "fixtures", "directions");
const json = (...p) => JSON.parse(readFileSync(join(fx, ...p), "utf8"));
const cur = currentFrom(readFileSync(join(fx, "DESIGN.md"), "utf8"));
const fontsMd = readFileSync(join(fx, "DESIGN-fonts.md"), "utf8");
const valid = () => json("directions.json");
const fontsOf = (school) => SCHOOLS.find((s) => s.id === school).fonts;

const throwsNamed = (fn, reason) =>
  assert.throws(fn, (e) => e.exitCode === 2 && e.reason === reason, `expected ${reason}`);
// The valid fixture with one axis of the first direction replaced by a single entry.
const withEntry = (axis, name, value) => {
  const d = valid();
  d.directions[0][axis] = { [name]: value };
  return d;
};
const line = (axes) =>
  `artist-pick v1 ${["base", "palette", "type", "shape", "motion"].map((a) => `${a}=${axes[a] ?? "current"}`).join(" ")}`;

// ---- a value keeps the kind of the token it replaces (R1) ----

test("a value of another kind than the DESIGN.md token it replaces exits 2 token-kind-mismatch", () => {
  for (const [axis, name, value] of [
    ["type", "heading", "fraunces, serif"],
    ["type", "body", "150ms"],
    ["base", "space.4", "150ms"],
    ["base", "space.4", "cubic-bezier(0.2, 0, 0, 1)"],
    ["motion", "dur.fast", "20px"],
    ["motion", "dur.fast", "inter"],
  ])
    throwsNamed(() => validateDirections(withEntry(axis, name, value), cur), "token-kind-mismatch");
});

test("a value of the same kind still validates", () => {
  for (const [axis, name, value] of [
    ["type", "body", "1.125rem"],
    ["motion", "dur.fast", "300ms"],
    ["motion", "ease.out", "ease-out"],
    ["shape", "radius.md", "0"],
  ])
    assert.doesNotThrow(() => validateDirections(withEntry(axis, name, value), cur), `${axis}.${name}=${value}`);
});

test("a font family goes only on a font.family token, and a font.family token holds only a family", () => {
  throwsNamed(
    () => validateDirections(withEntry("type", "display", { value: "fraunces, serif", proposed: true }), cur),
    "token-kind-mismatch",
  );
  throwsNamed(
    () => validateDirections(withEntry("type", "font.family.body", { value: "2rem", proposed: true }), cur),
    "token-kind-mismatch",
  );
  assert.doesNotThrow(() =>
    validateDirections(withEntry("type", "font.family.body", { value: "inter, sans-serif", proposed: true }), cur),
  );
});

test("a DESIGN.md value of no known kind (clamp(), a keyword) is checked by name only", () => {
  const loose = currentFrom(
    readFileSync(join(fx, "DESIGN.md"), "utf8")
      .replace("| heading | 1.5rem |", "| heading | clamp(1.25rem, 2vw, 2rem) |")
      .replace("| body | 1rem |", "| body | bold |"),
  );
  assert.doesNotThrow(() => validateDirections(withEntry("type", "heading", "1.75rem"), loose));
  assert.doesNotThrow(() => validateDirections(withEntry("type", "body", "700"), loose));
  throwsNamed(() => validateDirections(withEntry("type", "heading", "fraunces, serif"), loose), "token-kind-mismatch");
});

test("the CSS grammar still runs first, so a malformed value keeps reason css-value", () => {
  for (const f of ["css-brace.json", "css-semicolon.json", "css-url.json", "css-expression.json"])
    throwsNamed(() => validateDirections(json("invalid", f), cur), "css-value");
});

// ---- each axis takes only its own kind (C1) ----

test("a token on another axis than its kind exits 2 axis-kind-mismatch", () => {
  for (const [axis, name, value] of [
    ["motion", "heading", "2rem"],
    ["shape", "dur.fast", "4px"],
    ["palette", "space.4", "4px"],
    ["type", "radius.md", "4px"],
    ["motion", "font.family.heading", { value: "fraunces, serif", proposed: true }],
  ])
    throwsNamed(() => validateDirections(withEntry(axis, name, value), cur), "axis-kind-mismatch");
});

test("a border token validates on shape, and a colour off palette keeps reason colour-off-palette", () => {
  assert.doesNotThrow(() =>
    validateDirections(withEntry("shape", "border.width", { value: "3px", proposed: true }), cur),
  );
  throwsNamed(
    () => validateDirections(withEntry("shape", "color.text", { light: "#eeeeee", dark: "#111111" }), cur),
    "colour-off-palette",
  );
});

// ---- fonts travel as font.family tokens (C2) ----

test("a type pick carries the school's default fonts the page previews", () => {
  const dirs = validateDirections(valid(), cur);
  const bold = dirs.directions.find((d) => d.id === "bold-block");
  assert.equal(bold.school, "brutalist");
  assert.equal(bold.type["font.family.body"], undefined, "the fixture leaves bold-block's fonts to its school");
  const inventory = json("inventory.json");
  const p = resolvePick({ line: line({ type: "bold-block" }), directions: dirs, current: cur, inventory });
  const added = Object.fromEntries(p.tokenDiff.added.map((x) => [x.name, x.value]));
  const [body, heading] = fontsOf("brutalist");
  assert.ok(added["font.family.body"]?.startsWith(`${body}, `), JSON.stringify(added));
  assert.ok(added["font.family.heading"]?.startsWith(`${heading}, `), JSON.stringify(added));
  assert.ok(p.impact.items.some((i) => i.token === "font.family.body" && i.axis === "type"));
});

test("type=current adds no font tokens", () => {
  const dirs = validateDirections(valid(), cur);
  const p = resolvePick({ line: line({ palette: "bold-block" }), directions: dirs, current: cur });
  assert.ok(!p.tokenDiff.added.some((x) => x.name.startsWith("font.family.")));
  assert.ok(!p.tokenDiff.changed.some((x) => x.name.startsWith("font.family.")));
});

test("a font.family.heading token sets the card and specimen heading font", () => {
  const dirs = validateDirections(valid(), cur);
  assert.deepEqual(dirs.directions.find((d) => d.id === "paper").type["font.family.heading"], {
    value: "fraunces, serif",
    proposed: true,
  });
  const { html } = renderDirections({ directions: dirs, current: cur });
  const block = /\[data-v="paper"\]\{([^}]*)\}/.exec(html)?.[1] ?? "";
  const heads = [...block.matchAll(/--ff-heading:([^;]*)/g)].map((m) => m[1]);
  assert.equal(heads.at(-1), "fraunces, serif", block);
  assert.ok(!html.includes("--ff-font-family-"), "font.family tokens map to the card's --ff-body/--ff-heading");
  assert.match(html, /class="ramp" style="font-family:var\(--ff-heading,inherit\)"/);
});

test("with font.family rows in DESIGN.md a direction's fonts are changed, not added", () => {
  const curF = currentFrom(fontsMd);
  assert.equal(curF.tokens.get("font.family.heading")?.value, "inter, sans-serif");
  const d = valid();
  d.directions.find((x) => x.id === "paper").type["font.family.heading"] = "fraunces, serif";
  const dirs = validateDirections(d, curF);
  const p = resolvePick({ line: line({ type: "paper" }), directions: dirs, current: curF });
  const changed = Object.fromEntries(p.tokenDiff.changed.map((x) => [x.name, x]));
  assert.deepEqual(changed["font.family.heading"], {
    name: "font.family.heading",
    from: "inter, sans-serif",
    to: "fraunces, serif",
  });
  assert.equal(changed["font.family.body"]?.to.split(",")[0], fontsOf("editorial")[0]);
  assert.ok(!p.tokenDiff.added.some((x) => x.name.startsWith("font.family.")));
});

test("a font.family row is never taken as the sample screen's body or heading size", () => {
  const curF = currentFrom(fontsMd.replace("| body |", "| size.copy |").replace("| heading |", "| size.large |"));
  const d = valid();
  for (const x of d.directions) x.type = {};
  const { html } = renderDirections({ directions: validateDirections(d, curF), current: curF });
  assert.ok(html.includes("--s-fs-body:var(--size-copy,1rem)"), "body size slot");
  assert.ok(html.includes("--s-fs-head:var(--size-large,1.5rem)"), "heading size slot");
});
