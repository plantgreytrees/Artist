---
slug: investigate-directions-token-kind
goal: a design direction can only change a token to a value of the same kind on its own axis, and fonts travel as font.family tokens, so pick.json carries exactly the fonts the page previews and never writes a font name into a type size
level: feature
parent: docs/plans/design-directions.md
children: []
priority: P1
classification: in-scope (defect in merged design-directions code; ARCH-DIRECTIONS-05/09/12/15 decided, docs/architecture/directions.rules.md:15,19,22,25; no decided rule is broken, the fix narrows what 05 already allows)
tracker_rows: [investigate-directions-token-kind#investigate-directions-token-kind]
guards:
  blast_radius: done
  completeness_sweep: done
  blind_rederivation: Explore (raw request only; diff recorded in Verification background)
coverage:
  contract:      1.2, 1.4, 1.6 (directions.json gains exit reasons token-kind-mismatch and axis-kind-mismatch; pick.json tokenDiff gains font.family.* entries; page live diff follows via resolvePick :1185)
  data:          N/A(no database; DESIGN.md is changed only by design-system apply, which gains font.family.* Type scale rows — template already has them, design-template.md:48)
  config:        N/A(no flags)
  security:      1.2, 1.4 (stricter validation of untrusted directions.json values; CSS-value grammar ARCH-DIRECTIONS-15 unchanged and still applied)
  tests:         1.1, 1.3, 1.5, 1.8 (failing-first tests in scripts/directions-kind.test.mjs; pinning test at directions.test.mjs:368 corrected)
  observability: N/A(offline CLI; exit codes 0/2 with named reasons)
  interface:     1.6 (cards and specimen show the font the pick carries; heading size no longer lost on the specimen)
  docs:          1.9 (skills/create/references/directions.md), 1.11 (CHANGELOG); rules via /sync-docs --all → /architect --update (1.12)
  rollback:      revert the merge; directions.json files that put a family on a size token start exiting 2 (intended)
units:
  - id: 1
    scope_id: investigate-directions-token-kind
    project: "."
    depends_on: []
    module: scripts/directions.mjs (checkEntry, resolvePick, axisDecls, specimen)
    language: javascript (node ESM)
    security: high
    scope:
      read: [scripts/directions.mjs]
      docs: [docs/architecture/directions.rules.md, docs/architecture/verify.rules.md, docs/architecture/plugin.rules.md]
      write: [scripts/directions.mjs, scripts/directions-kind.test.mjs, scripts/directions.test.mjs, scripts/fixtures/directions/directions.json, scripts/fixtures/directions/low-contrast.json, scripts/fixtures/directions/invalid/*.json, scripts/fixtures/directions/DESIGN-fonts.md, skills/create/references/directions.md, CHANGELOG.md]
    arch: [ARCH-DIRECTIONS-05, ARCH-DIRECTIONS-06, ARCH-DIRECTIONS-09, ARCH-DIRECTIONS-12, ARCH-DIRECTIONS-13, ARCH-DIRECTIONS-15, ARCH-PLUGIN-35, ARCH-VERIFY-11]
    tooling: { implementer: implementer, gates: [security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
---

# Plan: investigate — directions token kind and font tokens

## Outcome
A design direction can only change a token to a value of the same kind on its own axis, and fonts travel as `font.family.*` tokens, so `pick.json` carries exactly the fonts the page previews and never writes a font name into a type size.

## Decisions
- **D1 — fonts are `font.family.body` / `font.family.heading` tokens on the type axis.** The name follows the DESIGN.md template's Type scale row `font.family.body` (`skills/design-system/references/design-template.md:48`), a convention the repo already settles. A direction may set either explicitly; otherwise its school's fonts are the default (`SCHOOLS` fonts[0] body, fonts[1] heading, as `axisDecls` previews today, `scripts/directions.mjs:690-694`). Whenever `type≠current`, `resolvePick` records the effective font tokens in `tokenDiff` so the page preview and `pick.json` agree. Taken as recommended: the question was lost to a session restart and the user then said "Please proceed".
- **D2 — each axis accepts only its own kind.** palette → colour; type → Type scale and `font.family.*`; motion → Motion; shape → radius and elevation; base → spacing and component (unchanged). Anything else exits 2 `axis-kind-mismatch`. Same provenance as D1.

## Scope Steps (executable core)

### Step 1 — investigate-directions-token-kind (., javascript, high)
Tooling: implementer · gates security-auditor · skills test-driven-development · guards secrets-scan
Depends on: none
- [ ] 1.1 [R1 · regression test first] In new `scripts/directions-kind.test.mjs`, validate the fixture with one entry changed and assert exit 2 reason `token-kind-mismatch` for each of: `type.heading="fraunces, serif"`, `type.body="150ms"`, `base.space.4="150ms"`, `base.space.4="cubic-bezier(0.2, 0, 0, 1)"`, `motion.dur.fast="20px"`, `motion.dur.fast="inter"`; and assert these same-kind changes still validate: `body` 1rem→1.125rem, `dur.fast` 150ms→300ms, `ease.out` cubic-bezier→`ease-out`, `radius.md` 8px→`0` → accept: the six rejections fail on 4dec829 (all accepted there) and pass after 1.2
- [ ] 1.2 [R1 · ROOT CAUSE · ARCH-DIRECTIONS-05, -15] `scripts/directions.mjs:256-259` `checkEntry` passes a non-colour value only to `checkCssValue`. Add a `shapeOf(value)` → `length` (px/rem/em/%) · `number` (a bare `0` matches both length and number, so `radius.md` 8px → `0` stays valid) · `duration` (ms/s) · `easing` (`cubic-bezier()` and the easing keywords) · `family` · `composite` (multi-term, e.g. a shadow), and for a known non-component token require `shapeOf(new) === shapeOf(current DESIGN.md value)`, else `fail("token-kind-mismatch", …)`. A `family` value is accepted only on a `font.family.*` name (known, or `proposed: true`). Keep the component semantic-reference path at `:258`. A known token whose current value has no shape (empty cell) falls back to the name rule only. `checkCssValue` runs first, so a malformed value still exits `css-value` (the `invalid/css-*` fixtures put theirs on `shape.radius.md`) → accept: 1.1 green; `checkCssValue` still runs on every value (grammar unchanged); `css-*` fixtures keep reason `css-value`
- [ ] 1.3 [C1 · regression test first] In `scripts/directions-kind.test.mjs` assert exit 2 reason `axis-kind-mismatch` for `motion.heading="2rem"`, `shape.dur.fast="4px"`, `palette.space.4="4px"`, `type.radius.md="4px"`, and a proposed `motion."font.family.heading"`; assert a proposed `shape."border.width": {value:"3px", proposed:true}` still validates; assert a colour on a non-palette axis still exits `colour-off-palette` (existing reason) → accept: fails on 4dec829, passes after 1.4
- [ ] 1.4 [C1 · CONTRIBUTING · D2] In `checkEntry` (`:236-249`), bind axis to kind using the specimen classifier `groupOf` (`:831-841`) for known and proposed names: palette → `colour`; type → `type`; motion → `motion`; shape → `radius` or `elevation`, or a name matching `/border|stroke|outline/i` (groupOf files these under `other`; brutalist's thick borders need them); base keeps its existing spacing/component rule (`:236-244`). Check after the unknown/proposed checks and before value checks; the colour branch keeps `colour-off-palette` → accept: 1.3 green; `resolvePick` (`:622-634`) can no longer attribute a token to a foreign axis
- [ ] 1.5 [C2 · regression test first] In `scripts/directions-kind.test.mjs`: (a) `resolvePick` with `type=bold-block` (no font tokens) puts `font.family.body` = the brutalist school's fonts[0] stack and `font.family.heading` = its fonts[1] stack in `tokenDiff.added` (read from exported `SCHOOLS`, not hard-coded); (b) a direction with `type."font.family.heading": {value:"fraunces, serif", proposed:true}` renders `--ff-heading:fraunces, serif` in that direction's CSS block and its specimen cell uses `font-family:var(--ff-heading…)`; (c) `type=current` adds no font tokens → accept: (a) and (b) fail on 4dec829, all pass after 1.6
- [ ] 1.6 [C2 · CONTRIBUTING · D1 · ARCH-DIRECTIONS-06, -09, -12] One `fontTokensOf(d)` returns the direction's effective `font.family.body`/`font.family.heading` (explicit entry, else the school default `stack()`); `axisDecls` (`:690-694`) emits `--ff-body`/`--ff-heading` from it; `ffName` (`:687`) maps `font.family.body` → `--ff-body`, `font.family.heading` → `--ff-heading` (other `font.family.<role>` → `--ff-<role>`); `resolvePick` (`:605-643`), when `pick.type≠current`, merges `fontTokensOf` into the type axis entries, recorded as added (not in DESIGN.md) or changed (known, different). The page's live diff follows because it calls `resolvePick` (`:1185`). Also: `effectiveOf` (`:847`) applies `fontTokensOf` so the specimen Type ramp and its differ count show the fonts; explicit `font.family.*` values join the `used` font set (`:1126-1135`) so their files are copied; `SLOTS.body`/`SLOTS.head` (`:785-786`) accept only length-valued tokens so a `font.family.*` row is never picked as the `--s-fs-body`/`--s-fs-head` size → accept: 1.5 green; with a DESIGN.md that has `font.family.body` and `font.family.heading` rows (new fixture `scripts/fixtures/directions/DESIGN-fonts.md`, via `currentFrom`), a direction's family shows as `changed` not `added` and the size slots still resolve to `body`/`heading`; only the font files a run uses are still copied (existing test `directions.test.mjs:747`)
- [ ] 1.7 [L1 · fixtures] In all 16 fixtures holding `"heading": "fraunces, serif"` (`scripts/fixtures/directions/directions.json:74`, `low-contrast.json:78`, 14 under `invalid/`), replace it with `"font.family.heading": { "value": "fraunces, serif", "proposed": true }` → accept: `grep -rl '"heading": "fraunces' scripts/fixtures/directions` is empty; every invalid fixture still exits with its own named reason (`directions.test.mjs:119`, `:157` green)
- [ ] 1.8 [L1 · pinning test] `scripts/directions.test.mjs:368` asserts the defect; replace it with: no `heading` entry in `tokenDiff.changed`, and `tokenDiff.added` holds `font.family.heading` = `fraunces, serif` and `font.family.body` = the editorial school's fonts[0] stack; update the `tokenDiff.added` deep-equal (`:372-375`); retarget the unknown-family test at `:831` (`type.body = "Comic Sans, serif"`) to a proposed `font.family.body` so it still exits for the font manifest, not for shape → accept: tests green
- [ ] 1.9 [L2 · docs · ARCH-DIRECTIONS-05, -12] `skills/create/references/directions.md`: ## Fonts says families go on `font.family.body`/`font.family.heading` (Type scale rows, as the DESIGN.md template), that the school's fonts are the default and `pick.json` carries them; ## directions.json lists the axis → kind binding and the exit reasons `token-kind-mismatch` and `axis-kind-mismatch`; the example's `"type"` uses a size only; keep the schools table and Procedure wording the doc-pinning tests read (`directions.test.mjs:68-84`, `:964-1011`) → accept: `grep -c "font.family" skills/create/references/directions.md` ≥ 2, both reasons named, doc-pinning tests green
- [ ] 1.10 Run `node --test scripts/*.test.mjs` and re-render the fixture project, then `--resolve "artist-pick v1 base=swiss-grid palette=bold-block type=paper shape=northern-lights motion=current"` → accept: suite exit 0; `pick.json` has no `heading` change and carries `font.family.*` in `added`
- [ ] 1.11 [CHANGELOG, last] Edit the existing `## [Unreleased]` Design directions bullet (`CHANGELOG.md:7`) to say fonts travel as `font.family.*` tokens and a direction's values must match the token's kind and axis; no new bullet → accept: one Design directions bullet, mentions `font.family`

### Not a unit — routed to /sync-docs --all investigate-directions-token-kind (via /architect --update)
- [ ] 1.12 Record D1 and D2 as decided rules in `docs/architecture/directions.rules.md` (new ids; the axis → kind binding and shape rule beside 05, the `font.family.*` tokens and the school default carried in `tokenDiff` beside 12), cite the shipped lines; update `directions.md` decisions table → accept: `arch-check lint` PASS

## Sequencing
Tests first per fix (1.1 → 1.2, 1.3 → 1.4, 1.5 → 1.6), validation before rendering: R1 and C1 change what `validateDirections` accepts, so the fixtures (1.7) and the pinning test (1.8) are migrated before the full run (1.10); docs (1.9) and CHANGELOG (1.11) last; rules recorded after merge (1.12).

## Follow-ups (PENDING, not driven)
- Current's own `font.family.*` DESIGN.md rows are not shown on the Current card: `currentDecls` skips families (`:732`) and the card uses the project font file found through Platform notes (`:1153`).
- A known token with an empty DESIGN.md value skips the shape check (name rule only).

## Verification background
- Observable reproduced on main 4dec829: `--resolve "artist-pick v1 base=swiss-grid palette=bold-block type=paper shape=northern-lights motion=current"` exits 0, `pick.json` `tokenDiff.changed` holds `{name:"heading", from:"1.5rem", to:"fraunces, serif"}`; specimen shows paper's heading sample at body size (headless Chromium screenshot).
- node repro on 4dec829: the six R1 values and `motion.heading="2rem"`, `shape.dur.fast="4px"`, `palette.space.4="4px"` all ACCEPTED by `validateDirections`.
- `type=bold-block` previews space-grotesk/space-mono but `tokenDiff` is only `body 1rem→1.125rem` — `axisDecls` `:690-694` vs `resolvePick` `:605-643`.
- A proposed `font.family.heading` would render to `--ff-font-family-heading` (`ffName` `:687`), which the card CSS (`:971`, `:975`, `:984`) never reads.
- Families already live in Type scale: `skills/design-system/references/design-template.md:48`; ARCH-PLUGIN-35 (`docs/architecture/plugin.rules.md:45`) does not fix the Type scale columns beyond the optional `variable`.
- Strategist skipped: decomposition taken from the in-conversation /investigate hand-off (one unit).
- Blind re-derivation (Explore, raw request only) added to the plan: `checkCssValue` before the shape check (1.2); `effectiveOf`, the `used` font set and the `SLOTS` size-slot filter (1.6); a DESIGN.md fixture with `font.family.*` rows (1.6); the `:831` unknown-family test and the `:372-375` deep-equal (1.8); the doc-pinning tests (1.9). Recorded out of scope: `scripts/token-refs.mjs:15` binds `--font-*` classes once a `font.family.*` row exists, but that row shape is already the DESIGN.md template's (`design-template.md:48`), so no new behaviour; `README.md:17` and `evals/create/directions/**` describe directions at a level the fix does not change.

CONSUMERS:
- `checkEntry` / `validateDirections` → `scripts/directions.mjs` `main` (`--directions`, `--resolve`, :1343); `scripts/directions.test.mjs` (:87-157, :251, :312, :358, :384, :393, :498); `scripts/directions-walk.test.mjs:53`; all fixtures under `scripts/fixtures/directions/`
- `resolvePick` → `renderDirections` page live diff (`:1185`), `main` (`:1343`), `scripts/directions.test.mjs:357-400`, `scripts/directions-walk.test.mjs:58`; `pick.json` → `skills/design-system/SKILL.md:35` (init step 8 applies `tokenDiff`, model-applied)
- `axisDecls` / `ffName` → `renderDirections` (`:1160-1174`), `specimen` (`:869`); card CSS `--ff-body`/`--ff-heading` (`:971`, `:975`, `:984`)
- DESIGN.md Type scale readers a new `font.family.*` row reaches: `scripts/design-md.mjs:120,162` (bindTokens), `scripts/design-doc.mjs:188` (rendered generically), `scripts/reuse-check.mjs:333` (names only)
