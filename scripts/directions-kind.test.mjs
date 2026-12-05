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

// currentFrom over the fixture DESIGN.md with extra rows inserted after the last row of a named table.
const LAST_ROW = {
  spacing: "| radius.md | 8px |",
  type: "| heading | 1.5rem | 1.25 | headings |",
  motion: "| ease.out | cubic-bezier(0.2, 0, 0, 1) |",
};
const curWith = (table, ...rows) => {
  const md = readFileSync(join(fx, "DESIGN.md"), "utf8");
  assert.ok(md.includes(LAST_ROW[table]), `the fixture's ${table} table ends with ${LAST_ROW[table]}`);
  return currentFrom(md.replace(LAST_ROW[table], [LAST_ROW[table], ...rows].join("\n")));
};
const proposed = (value) => ({ value, proposed: true });

// One rendered specimen article of the page.
const specimenOf = (html, id) =>
  new RegExp(`<article class="spec scope" data-v="${id}">[\\s\\S]*?</article>`).exec(html)?.[0] ?? "";
// An article's token names per group heading: { "Type ramp": ["body", ...], ... }, read from each <small>name: value</small>.
const groupsIn = (article) =>
  Object.fromEntries(
    article
      .split("<h5>")
      .slice(1)
      .map((part) => [
        part.split("</h5>")[0],
        [...part.matchAll(/<small>([^<]*)<\/small>/g)].map((m) => m[1].slice(0, m[1].indexOf(": "))),
      ]),
  );
const ids = (html) => [...html.matchAll(/<article class="spec scope" data-v="([^"]+)">/g)].map((m) => m[1]);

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

// ---- the DESIGN.md table decides the axis before the name does (ARCH-DIRECTIONS-05) ----

test("a known token goes on the axis its DESIGN.md table names, whatever it is called", () => {
  const spacing = curWith("spacing", "| border.width | 1px |");
  assert.doesNotThrow(() => validateDirections(withEntry("shape", "border.width", "2px"), spacing), "shape");
  assert.doesNotThrow(() => validateDirections(withEntry("base", "border.width", "2px"), spacing), "base");
  const gap = curWith("type", "| paragraph.gap | 1rem | 1.5 | paragraph spacing |");
  assert.doesNotThrow(() => validateDirections(withEntry("type", "paragraph.gap", "1.25rem"), gap), "paragraph.gap");
  const release = curWith("type", "| text.release | 0.875rem | 1.4 | release notes |");
  assert.doesNotThrow(() => validateDirections(withEntry("type", "text.release", "1rem"), release), "text.release");
});

test("a proposed token goes by its name: a whole motion word, a component variable, any axis for --*", () => {
  for (const [axis, name, value] of [
    ["type", "text.release", proposed("1rem")],
    ["type", "--btn-radius", proposed("4px")],
    ["motion", "motion.duration.slow", proposed("400ms")],
    ["motion", "easing.in-out", proposed("ease-in-out")],
    ["shape", "border.width", proposed("3px")],
  ])
    assert.doesNotThrow(() => validateDirections(withEntry(axis, name, value), cur), `${axis}.${name}`);
});

test("a border token is a shape token, and a --* colour still belongs on palette", () => {
  throwsNamed(() => validateDirections(withEntry("type", "border.width", proposed("3px")), cur), "axis-kind-mismatch");
  throwsNamed(
    () => validateDirections(withEntry("type", "--btn-bg", { light: "#eeeeee", dark: "#111111", proposed: true }), cur),
    "colour-off-palette",
  );
});

// ---- the specimen files each token under the group its kind or name gives (ARCH-DIRECTIONS-05, 13) ----

test("each specimen article groups its tokens: Type ramp, Spacing, Radius and Motion, with no Border group", () => {
  const { html } = renderDirections({ directions: validateDirections(valid(), cur), current: cur });
  const direction = ids(html).filter((id) => id !== "current");
  assert.ok(direction.length >= 3, `the fixture renders directions: ${direction}`);
  assert.deepEqual(groupsIn(specimenOf(html, "current"))["Type ramp"], ["body", "heading"]);
  for (const id of direction) {
    const g = groupsIn(specimenOf(html, id));
    assert.deepEqual(g["Type ramp"].sort(), ["body", "font.family.body", "font.family.heading", "heading"], id);
    assert.deepEqual(g["Spacing"].sort(), ["space.2", "space.4"], id);
    assert.deepEqual(g["Radius"], ["radius.md"], id);
    assert.deepEqual(g["Motion"].sort(), ["dur.fast", "ease.out"], id);
    assert.equal(g["Other"], undefined, `${id}: the plain fixture has nothing for Other`);
  }
});

test("a known Type row files under Type ramp whatever it is called; border and --* tokens file under Other", () => {
  const gap = curWith("type", "| paragraph.gap | 1rem | 1.5 | paragraph spacing |");
  const d = valid();
  d.directions[0].shape = { "border.width": proposed("3px") };
  d.directions[0].type = { "--btn-radius": proposed("4px") };
  const { html } = renderDirections({ directions: validateDirections(d, gap), current: gap });
  const own = groupsIn(specimenOf(html, d.directions[0].id));
  assert.ok(own["Type ramp"].includes("paragraph.gap"), JSON.stringify(own));
  assert.ok(!own["Spacing"].includes("paragraph.gap"), "a Type row never files under Spacing for its gap word");
  assert.deepEqual(own["Other"].sort(), ["--btn-radius", "border.width"]);
  assert.ok(groupsIn(specimenOf(html, "current"))["Type ramp"].includes("paragraph.gap"), "Current");
  assert.equal(groupsIn(specimenOf(html, d.directions[1].id))["Other"], undefined);
});

test("a Spacing row named like a radius files under Radius", () => {
  const renamed = curWith("spacing", "| rounded.lg | 12px |");
  const { html } = renderDirections({ directions: validateDirections(valid(), renamed), current: renamed });
  assert.ok(groupsIn(specimenOf(html, "current"))["Radius"].includes("rounded.lg"));
});

// ---- a token name is read in whole words, in any spelling (ARCH-DIRECTIONS-05) ----

test("a motion word counts in dot, dash, underscore and camelCase spellings", () => {
  for (const name of ["dur_slow", "motion_slow", "durSlow"]) {
    throwsNamed(() => validateDirections(withEntry("shape", name, proposed("400ms")), cur), "axis-kind-mismatch");
    assert.doesNotThrow(() => validateDirections(withEntry("motion", name, proposed("400ms")), cur), `motion.${name}`);
  }
  for (const [axis, name, value] of [
    ["motion", "motion.duration.slow", proposed("400ms")],
    ["motion", "easing.in-out", proposed("ease-in-out")],
  ])
    assert.doesNotThrow(() => validateDirections(withEntry(axis, name, value), cur), `${axis}.${name}`);
});

// ---- a Motion zero may take a duration (ARCH-DIRECTIONS-05) ----

test("a Motion row holding 0 takes a duration; a bare 0 is not a CSS time", () => {
  const instant = curWith("motion", "| dur.instant | 0 |");
  assert.doesNotThrow(() => validateDirections(withEntry("motion", "dur.instant", "100ms"), instant), "0 -> 100ms");
  assert.doesNotThrow(() => validateDirections(withEntry("motion", "dur.fast", "0ms"), instant), "150ms -> 0ms");
  throwsNamed(() => validateDirections(withEntry("motion", "dur.fast", "0"), instant), "token-kind-mismatch");
  const zero = curWith("spacing", "| space.0 | 0 |");
  throwsNamed(() => validateDirections(withEntry("base", "space.0", "150ms"), zero), "token-kind-mismatch");
});

test("a Motion row holding 0 takes only a 0 or a duration, and a Spacing 0 row still takes a length or a number", () => {
  const instant = curWith("motion", "| dur.instant | 0 |");
  for (const value of ["8px", "1.5"])
    throwsNamed(() => validateDirections(withEntry("motion", "dur.instant", value), instant), "token-kind-mismatch");
  for (const value of ["100ms", "0ms", "0"])
    assert.doesNotThrow(() => validateDirections(withEntry("motion", "dur.instant", value), instant), value);
  const zero = curWith("spacing", "| space.0 | 0 |");
  for (const value of ["8px", "0"])
    assert.doesNotThrow(() => validateDirections(withEntry("base", "space.0", value), zero), value);
  throwsNamed(() => validateDirections(withEntry("base", "space.0", "150ms"), zero), "token-kind-mismatch");
  throwsNamed(() => validateDirections(withEntry("motion", "dur.fast", "0"), cur), "token-kind-mismatch");
  assert.doesNotThrow(() => validateDirections(withEntry("shape", "radius.md", "0"), cur));
});

test("a known Spacing row whose name holds a motion word goes by its name, not its table", () => {
  const offset = curWith("spacing", "| motion.offset | 8px |");
  assert.doesNotThrow(() => validateDirections(withEntry("motion", "motion.offset", "12px"), offset), "motion");
  assert.doesNotThrow(() => validateDirections(withEntry("base", "motion.offset", "12px"), offset), "base");
  for (const axis of ["type", "shape"])
    throwsNamed(() => validateDirections(withEntry(axis, "motion.offset", "12px"), offset), "axis-kind-mismatch");
});

// ---- a gap token is a spacing token, so it goes on base (ARCH-DIRECTIONS-05) ----

test("a proposed token with a gap word validates on base and on no other axis", () => {
  for (const name of ["paragraph.gap", "row-gap", "--btn-gap", "rowGap"])
    assert.doesNotThrow(() => validateDirections(withEntry("base", name, proposed("1rem")), cur), `base.${name}`);
  for (const axis of ["type", "shape", "motion", "palette"])
    for (const name of ["paragraph.gap", "row-gap"])
      throwsNamed(() => validateDirections(withEntry(axis, name, proposed("1rem")), cur), "axis-kind-mismatch");
  throwsNamed(() => validateDirections(json("invalid", "base-non-token.json"), cur), "base-not-token");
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
  assert.equal(added["font.family.body"], `${body}, sans-serif`, JSON.stringify(added));
  assert.equal(added["font.family.heading"], `${heading}, monospace`, JSON.stringify(added));
  assert.ok(p.impact.items.some((i) => i.token === "font.family.body" && i.axis === "type"));
});

// ---- an explicit font.family token beats the school's pair (ARCH-DIRECTIONS-12) ----

test("an explicit font.family.body is copied and labelled; without one the school's default is", () => {
  const before = renderDirections({ directions: validateDirections(valid(), cur), current: cur });
  assert.ok(!before.copies.some((c) => c.rel.startsWith("fonts/orbitron/")), "no fixture direction is retro-futurist");
  assert.ok(
    specimenOf(before.html, "bold-block").includes("<small>font.family.body: space-grotesk, sans-serif</small>"),
    "bold-block shows its school's default",
  );
  const d = valid();
  const swiss = d.directions.find((x) => x.id === "swiss-grid");
  assert.equal(swiss.school, "swiss");
  swiss.type["font.family.body"] = proposed("orbitron, sans-serif");
  const after = renderDirections({ directions: validateDirections(d, cur), current: cur });
  assert.ok(after.copies.some((c) => c.rel.startsWith("fonts/orbitron/")), "the explicit family is copied");
  assert.ok(
    specimenOf(after.html, "swiss-grid").includes("<small>font.family.body: orbitron, sans-serif</small>"),
    "the swiss-grid cell is labelled",
  );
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

// ---- the rule sentences in directions.md state what the code does ----

test("directions.md states the axis, kind and gap rules the code enforces", () => {
  const doc = readFileSync(join(here, "..", "skills", "create", "references", "directions.md"), "utf8");
  for (const phrase of [
    // the table binds Type and Motion rows; a Spacing row goes through the name rules first
    "a Type scale row goes on `type` and a Motion row on `motion`, whatever it is called",
    "a Spacing row still goes through the name rules first, because that table also holds the radius rows",
    "a Spacing row whose name holds a motion word (a known `motion.offset`, say) goes by its name, not its table",
    "Border, stroke and outline tokens go on `shape`",
    "Component tokens, proposed `--*` variables and names that fit no group may sit on any axis",
    "`base` may hold any Spacing row",
    "when `base` and `shape` both set a token, the pick takes `shape`'s value",
    "a proposed token whose name has a `gap` word goes on `base`",
    "a bare `0` matches a length or a number",
    "a Motion row holding `0` takes only a `0` or a duration",
    "A zero duration is written `0ms`",
    "A unitless number is not a length or a percentage",
  ])
    assert.ok(doc.toLowerCase().includes(phrase.toLowerCase()), `directions.md lacks: ${phrase}`);
  assert.ok(!doc.includes("decides its axis before its name does"), "the old table-before-name sentence is gone");
  assert.ok(!doc.includes("a Motion row holding `0` may take a duration"), "the old Motion 0 sentence is gone");
});
