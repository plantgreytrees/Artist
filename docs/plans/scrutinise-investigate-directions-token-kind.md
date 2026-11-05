---
slug: scrutinise-investigate-directions-token-kind
goal: a direction's token is placed on an axis by its DESIGN.md table before its name, a Motion row holding 0 can take a real duration, and the font and kind tests pin exactly what the fix promised
level: feature
parent: docs/plans/investigate-directions-token-kind.md
children: []
priority: P1
classification: in-scope (fixes to merged investigate-directions-token-kind code, range 4dec829..f46a9d6; ARCH-DIRECTIONS-05/12/13/15 decided, docs/architecture/directions.rules.md:15,22,23,25; no decided rule is broken: base keeps spacing/component only, the CSS grammar is unchanged)
tracker_rows: [scrutinise-investigate-directions-token-kind#scrutinise-directions-token-kind]
guards:
  blast_radius: done
  completeness_sweep: done
  blind_rederivation: Explore (raw request only; diff recorded in Verification background)
coverage:
  contract:      1.2, 1.4 (directions.json acceptance: known Type/Motion rows bind by table, border/stroke/outline names bind to shape, proposed `--*` names bind to no axis, a Motion row's bare 0 may become a duration; exit reasons unchanged)
  data:          N/A(no database; directions.mjs reads DESIGN.md and never writes it)
  config:        N/A(no flags)
  security:      1.2, 1.4 (validation of untrusted directions.json stays strict: every value still passes checkCssValue, ARCH-DIRECTIONS-15; colours stay palette-only; no new value is admitted that is not valid CSS)
  tests:         1.1, 1.3, 1.5, 1.6, 1.7, 1.9 (failing-first tests in scripts/directions-kind.test.mjs; directions.test.mjs:835 retargeted)
  observability: N/A(offline CLI; exit codes 0/2 with named reasons)
  interface:     1.2 (specimen: a known Type row such as paragraph.gap moves from Spacing to Type ramp; border/stroke/outline tokens and `--*` variables show under Other)
  docs:          1.8 (skills/create/references/directions.md); CHANGELOG N/A(the Unreleased Design directions bullet, CHANGELOG.md:7, already says a value must match its token's kind and axis); rules via /sync-docs --all → /architect --update (1.10)
  rollback:      revert the merge; known border/paragraph-gap rows and Motion rows holding 0 start exiting 2 again
units:
  - id: 1
    scope_id: scrutinise-directions-token-kind
    project: "."
    depends_on: []
    module: scripts/directions.mjs (groupOf, checkKind)
    language: javascript (node ESM)
    security: high
    scope:
      read: [scripts/directions.mjs]
      docs: [docs/architecture/directions.rules.md, docs/architecture/verify.rules.md, docs/architecture/plugin.rules.md]
      write: [scripts/directions.mjs, scripts/directions-kind.test.mjs, scripts/directions.test.mjs, skills/create/references/directions.md]
    arch: [ARCH-DIRECTIONS-05, ARCH-DIRECTIONS-12, ARCH-DIRECTIONS-13, ARCH-DIRECTIONS-15, ARCH-PLUGIN-35, ARCH-VERIFY-11]
    tooling: { implementer: implementer, gates: [security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
---

# Plan: scrutinise investigate-directions-token-kind — round 1 fixes

## Rolling summary
- Round 1 (4dec829..f46a9d6, isolated scrutineer): 0 Critical, 2 Warning (Correctness), 9 Suggestion, 1 UNMET (parent criterion 15). Both Warnings and the UNMET reproduced by root on main f46a9d6. Disputed: none. The fix for Warning 2 is narrowed in planning: a bare `0` is not a valid CSS time, so only a Motion row that already holds `0` may take a duration (Verification background). No ARCH rule broken; security clear; byte-identical output unchanged. → unit scrutinise-directions-token-kind (this plan).

## Scope Steps (executable core)

### Step 1 — scrutinise-directions-token-kind (., javascript, high)
Tooling: implementer · gates security-auditor · skills test-driven-development · guards secrets-scan
Depends on: none
Setup: the unit worktree needs `scripts/node_modules` copied from the main checkout before tests run.
- [ ] 1.1 [Warning 1 + Suggestion · regression test first] In `scripts/directions-kind.test.mjs` add a helper that builds `currentFrom` over the fixture DESIGN.md with extra rows inserted into a named table (a string edit of `fixtures/directions/DESIGN.md`; no new fixture file). Assert these validate: a known Spacing row `border.width | 1px` set on `shape` to `"2px"`, and the same row on `base`; a known Type scale row `paragraph.gap | 1rem | 1.5 | paragraph spacing` set on `type` to `"1.25rem"`; a known Type scale row `text.release | 0.875rem | 1.4 | release notes` set on `type` to `"1rem"`; a proposed `type."text.release": {value:"1rem", proposed:true}` on the plain fixture; a proposed `type."--btn-radius": {value:"4px", proposed:true}`; proposed `motion."motion.duration.slow": {value:"400ms", proposed:true}` and `motion."easing.in-out": {value:"ease-in-out", proposed:true}`. Assert these still exit 2: a proposed `type."border.width": {value:"3px", proposed:true}` → `axis-kind-mismatch`; a proposed `type."--btn-bg"` with `light`/`dark` colours → `colour-off-palette` → accept: the known `border.width` on shape, `paragraph.gap`, `text.release` (known and proposed) and `--btn-radius` cases fail on f46a9d6 (`axis-kind-mismatch`), and every case passes after 1.2
- [ ] 1.2 [Warning 1 · ROOT CAUSE · ARCH-DIRECTIONS-05] `groupOf` (`scripts/directions.mjs:890-900`) tests name patterns before the DESIGN.md table kind, and `checkEntry`'s axis check (`:286-288`) uses it. Reorder `groupOf`: colour (modal entry or colour token); `other` for a component token or any `--*` name; a known Motion row → `motion`; a known Type scale row → `type`; then name patterns, with the motion words (`dur`, `duration`, `delay`, `ease`, `easing`, `motion`) matched only as a whole dot/dash segment; `radius|round` → `radius` (unanchored, so `rounded.lg` keeps working); `shadow|elev` → `elevation`; `border|stroke|outline` → new group `border`; a known Spacing row, or `^space`/`^spacing`, or `gap` as a whole segment → `spacing`; the type name words → `type`; else `other`. A Spacing row still runs the radius/elevation/border name rules first, because Spacing holds radius rows (fixture `radius.md`, DESIGN.md:51). Add `border: "shape"` to `AXIS_OF` (`:270`) and update its comment. `specimen` (`:917-946`) needs no new branch: an unknown group already lands under Other (`:945`) → accept: 1.1 green; the axis-kind-mismatch table (`directions-kind.test.mjs:83-92`: `motion.heading`, `shape.dur.fast`, `palette.space.4`, `type.radius.md`, proposed `motion."font.family.heading"`) still exits 2; a proposed `shape."border.width"` still validates (`:94-97`); the renamed-token test (`directions.test.mjs:641-666`: `rounded.lg`, `duration.quick`, `easing.standard`) stays green; `invalid/base-non-token.json` still exits `base-not-token`; the fixture specimen still groups `body`/`heading`/`font.family.*` under Type ramp, `space.*` under Spacing, `radius.md` under Radius and `dur.fast`/`ease.out` under Motion
- [ ] 1.3 [Warning 2 · regression test first] In `scripts/directions-kind.test.mjs`, with a known Motion row `dur.instant | 0` (helper from 1.1), assert `motion."dur.instant": "100ms"` validates; assert `motion."dur.fast": "0ms"` validates and `motion."dur.fast": "0"` still exits `token-kind-mismatch` (a bare 0 is not a CSS time); with a known Spacing row `space.0 | 0`, assert `base."space.0": "150ms"` still exits `token-kind-mismatch` → accept: the `dur.instant` case fails on f46a9d6 with `token-kind-mismatch` and passes after 1.4; the other three hold before and after
- [ ] 1.4 [Warning 2 · ROOT CAUSE · ARCH-DIRECTIONS-05] `checkKind` (`scripts/directions.mjs:251-264`) refuses `zero → duration` because `sameShape` (`:246-249`) pairs `zero` with `length` and `number` only. Accept a `duration` value when the known token is a Motion row (`known.kind === "motion"`) whose current value is `zero`; keep `sameShape` symmetric for length/number, and keep refusing a bare `0` that replaces a duration → accept: 1.3 green; the R1 rejections in the first test of `directions-kind.test.mjs` still exit `token-kind-mismatch`; `shape."radius.md": "0"` still validates (`directions-kind.test.mjs:46`)
- [x] 1.5 [DELIVERED ahead of the unit on branch `worktree-plan-scrutinise-directions-token-kind`; the unit skips it, and the identical edit merges cleanly if it is redone; mutation-checked: a known family makes it fail] [UNMET → Warning (parent criterion 15)] `scripts/directions.test.mjs:835` sets `font.family.heading` (which paper already has). Set `d.directions[2].type["font.family.body"] = { value: "Comic Sans, serif", proposed: true }` instead, and assert both status 2 and that the run's stderr contains `font family not in the manifest`. That is the `css-value` detail from `checkCssValue` (`scripts/directions.mjs:158`), raised only when `fonts` is passed, as the CLI does (`:1391`). Then tick the parent line `[unit:investigate-directions-token-kind] the unknown-family test …` in `.craftsman/acceptance.md` → accept: test green and asserts the reason; that parent line ticked
- [ ] 1.6 [Suggestion · test coverage] `scripts/directions-kind.test.mjs:115-116` checks only a prefix. Assert exact equality: `added["font.family.body"]` equals `"space-grotesk, sans-serif"` and `added["font.family.heading"]` equals `"space-mono, monospace"`. Read each family name from `SCHOOLS` (brutalist `fonts[0]`, `fonts[1]`) and write only the generic out; `GENERIC_FOR` is not exported, so don't export it → accept: the test uses `assert.equal` on the full stack
- [ ] 1.7 [Suggestion · test coverage · ARCH-DIRECTIONS-12] In `scripts/directions-kind.test.mjs`, on an in-memory copy of the fixture (never edit `fixtures/directions/directions.json`, whose font listing `directions.test.mjs:755-766` pins), give `swiss-grid` (school swiss, `inter-tight`) a proposed `type."font.family.body": {value:"orbitron, sans-serif", proposed:true}`. Then `renderDirections` `copies` include `fonts/orbitron` files, which they lack without the entry (no fixture direction is retro-futurist), and the swiss-grid specimen shows a cell labelled `font.family.body: orbitron, sans-serif`. Also, on the unmodified fixture, the bold-block specimen shows `font.family.body: space-grotesk, sans-serif` (the school default label) → accept: tests green
- [ ] 1.8 [Suggestion · docs · ARCH-DIRECTIONS-05] `skills/create/references/directions.md:39-41`:
  - (a) A token's DESIGN.md table decides its axis before its name: a Type scale row goes on `type` and a Motion row on `motion`, whatever it is called. Border, stroke and outline tokens go on `shape` beside radius and shadow. Component tokens and proposed `--*` variables may sit on any axis.
  - (b) `base` may hold any Spacing row, a Spacing `radius.md` included. When `base` and `shape` both set a token, the pick takes `shape`'s value (`resolvePick` merges base first, `scripts/directions.mjs:654`).
  - (c) A bare `0` matches a length or a number. A Motion row holding `0` may take a duration. A zero duration is written `0ms`, because a bare `0` is not a CSS time. A unitless number is not a length or a percentage, so a Type `leading` of `1.5` cannot become `150%`.
  - Keep the schools table and Procedure wording the doc-pinning tests read (`scripts/directions.test.mjs:68`, `:968`, `:984`, `:1003`).
  → accept: all three statements present; doc-pinning tests green
- [ ] 1.9 Run `node --test scripts/*.test.mjs` → accept: exit 0

### Not a unit — routed to /sync-docs --all investigate-directions-token-kind (via /architect --update)
- [ ] 1.10 When the parent's 1.12 records D2 (the axis → kind binding) as a decided rule, word it as shipped after this unit:
  - the DESIGN.md table decides before the name;
  - border, stroke and outline bind to shape;
  - component tokens and `--*` names bind to no axis;
  - a Motion row's bare 0 may take a duration;
  - a bare 0 never replaces a duration.
  → accept: `arch-check lint` PASS

## Sequencing
Tests come first for each fix (1.1 → 1.2, 1.3 → 1.4). After those, the parent's open criterion (1.5) and the test-only tasks (1.6, 1.7) can run in any order. The docs (1.8) wait until 1.2 and 1.4 settle the behaviour they describe. The suite runs last (1.9), and the rule wording (1.10) comes after merge.

## Follow-ups (PENDING, not driven; extend the parent plan's list)
- Current's own `font.family.*` DESIGN.md rows are ignored by the Current preview:
  - `currentDecls` (`scripts/directions.mjs:770`) drops families;
  - the Current scope sets only `--ff-body`, from the project font file (`:1215`);
  - Current's families never join `used` (`:1191`).

  So Current's specimen labels name the DESIGN.md font while the cards render system-ui.
- When DESIGN.md names its fonts otherwise (`font.sans`), a type pick adds `font.family.body`/`font.family.heading` as new rows beside them, and design-system init step 8 (`skills/design-system/SKILL.md:35`) can duplicate font tokens.
- A percentage counts as a length (`LEN`, `scripts/directions.mjs:81`), so `space.4` `16px → 80%` validates. A unitless number and a percentage stay different kinds (line-height `1.5` vs `150%`). Separate or pair them only if a real project needs it.
- `groupOf`'s other name words still match inside words: `round` in `background`, `text` in `context`. The sample-screen classifier `NOT_SPACE`/`SLOTS` (`:832-847`) uses the same unanchored patterns.

## Verification background
- Reproduced by root on main f46a9d6, running `validateDirections` over the fixture DESIGN.md with rows added:
  - a known Spacing `border.width` on `shape` exits `axis-kind-mismatch` ("a spacing token belongs on base");
  - a known Type `paragraph.gap` exits `axis-kind-mismatch` on `type` and `base-not-token` on `base`;
  - a known Motion `dur.instant | 0` → `100ms` exits `token-kind-mismatch`;
  - `directions.test.mjs:835` sets `font.family.heading` and asserts only status 2.
- Cause, Warning 1: `groupOf` (`scripts/directions.mjs:894`) matches `/dur|delay|ease|motion/i` anywhere in the name, before the table kind. Line `:897` matches `gap` anywhere, and the `kind === "spacing"` test there runs before any border rule. `AXIS_OF` (`:270`) has no border entry, so a known Spacing border row binds to `base`.
- Cause, Warning 2: `sameShape` (`:246-249`) omits `zero ↔ duration`.
- Warning 2 fix narrowed from the scrutineer's "zero also matches duration": MDN `<time>` says "the unit may not be omitted … 0 is invalid and does not represent 0s, 0ms" (https://developer.mozilla.org/en-US/docs/Web/CSS/time). Accepting `150ms → 0` would put an invalid time into `--dur-*` (`axisDecls`, `:765`) and into `pick.json`. A Motion row that already holds `0` replaced by a real duration is safe. `0ms` is already a valid duration (`shapeOf`, `:238`).
- `bindTokens` kinds (`scripts/design-md.mjs:155-172`) are `semantic`, `type` (Type scale), `spacing` (Spacing, which also holds radius rows) and `motion`. So a Type or Motion row binds by table, while a Spacing row still goes through the radius/elevation/border name rules. Making Spacing kind decide would fail every fixture direction, which puts `radius.md` on `shape`.
- No fixture or eval uses a border/stroke/outline, gap or `--*` token name (grep over `scripts/fixtures/directions` and `evals`), so binding border names to `shape` breaks no existing input.
- Strategist skipped: the decomposition comes from the in-conversation /scrutinise hand-off (one unit, cited lines).
- Plan review (root-only mode, using the plan-reviewer brief) gave VERDICT revise. Applied:
  1. the specimen grouping change is stated and pinned (1.2 accept);
  2. a proposed `--*` colour still exits `colour-off-palette` (1.1);
  3. the orbitron test shows the font is copied only because of the explicit entry (1.7).
- Blind re-derivation (Explore, raw request only) added to the plan:
  - `duration`/`easing`/`ease-in-out` must survive the segment anchoring (1.1, 1.2);
  - `round` stays unanchored for `rounded.lg`, and `directions.test.mjs:641-666` is pinned (1.2);
  - `invalid/base-non-token.json` is pinned (1.2);
  - a bare `0` time is invalid CSS (1.3, 1.4);
  - the font check fires only with `fonts`, i.e. the CLI (1.5);
  - `GENERIC_FOR` is not exported (1.6);
  - the fonts listing pinned at `directions.test.mjs:755-766` means 1.7 uses an in-memory copy;
  - a percentage counts as a length, so the doc wording is fixed (1.8);
  - the unanchored `round`/`text` and `SLOTS` patterns are recorded as follow-ups.

  Recorded as no change needed: `docs/architecture/directions.md` (owned by /architect, via 1.10), `README.md:17` and `evals/create/directions/**` (they do not state these rules), and CHANGELOG (the wording still holds).

CONSUMERS:
- `groupOf` → `checkEntry` axis check (`scripts/directions.mjs:286`) and `specimen` row grouping (`:922`). Through `checkEntry` → `validateDirections` → `main` `--directions`/`--resolve` (`:1391`), `scripts/directions.test.mjs`, `scripts/directions-kind.test.mjs`, `scripts/directions-walk.test.mjs:53`, and every fixture under `scripts/fixtures/directions/`.
- `sameShape` / `checkKind` → `checkEntry` (`scripts/directions.mjs:302`) only; skipped for known component tokens.
- `AXIS_OF` → `checkEntry` (`:287`) only.
- `resolvePick`, `impactOf` and `wontCarryOf` key off the axis a token sits on, not `groupOf`, so this unit doesn't change them.
- `skills/create/references/directions.md` → read by the create skill's optional step 0 and by the doc-pinning tests (`scripts/directions.test.mjs:68`, `:968`, `:984`, `:1003`).
