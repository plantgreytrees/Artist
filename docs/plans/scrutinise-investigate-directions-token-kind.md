---
slug: scrutinise-investigate-directions-token-kind
goal: a direction's token is held to its own axis by a name check that reads whole words in any spelling, a Motion row holding 0 takes only a zero or a duration, a proposed gap token has a valid axis, and the specimen grouping and rule sentences are pinned by tests
level: feature
parent: docs/plans/investigate-directions-token-kind.md
children: []
priority: P1
classification: in-scope (fixes to merged investigate-directions-token-kind code, rounds 1-2, range 4dec829..5f311c7; ARCH-DIRECTIONS-05/13/15 decided, docs/architecture/directions.rules.md; no decided rule is broken: base keeps spacing/component only, the CSS grammar is unchanged)
tracker_rows: [scrutinise-investigate-directions-token-kind#scrutinise-directions-grouping] (round 1 row scrutinise-directions-token-kind COMPLETE, merged 5f311c7)
guards:
  blast_radius: done
  completeness_sweep: done
  blind_rederivation: Explore (raw request only; diff recorded in Verification background)
coverage:
  contract:      2.2, 2.3, 2.4 (directions.json acceptance tightens: names in `_`/camelCase read as motion words, a Motion 0 row takes only a zero or a duration; and loosens one case: a proposed gap token validates on base; exit reasons unchanged)
  data:          N/A(no database; directions.mjs reads DESIGN.md and never writes it)
  config:        N/A(no flags)
  security:      2.2, 2.3 (stricter validation of untrusted directions.json; every value still passes checkCssValue, ARCH-DIRECTIONS-15; colours stay palette-only; nothing reaches HTML or CSS unescaped, the scrutineer's probes)
  tests:         2.1, 2.2, 2.3, 2.4, 2.5 (failing-first tests in scripts/directions-kind.test.mjs)
  observability: N/A(offline CLI; exit codes 0/2 with named reasons)
  interface:     2.1 (the specimen's per-group token lists are pinned), 2.4 (a proposed gap token shows under Spacing)
  docs:          2.5 (skills/create/references/directions.md, pinned by tests); CHANGELOG N/A(the Unreleased Design directions bullet, CHANGELOG.md:7, already says a value must match its token's kind and axis); rules via /sync-docs --all → /architect --update (2.7)
  rollback:      revert the merge; names in `_`/camelCase and Motion 0 rows holding a length go back to validating, and a proposed gap token goes back to base-not-token
units:
  - id: 2
    scope_id: scrutinise-directions-grouping
    project: "."
    depends_on: []
    module: scripts/directions.mjs (groupOf, checkKind, proposed-base rule)
    language: javascript (node ESM)
    security: high
    scope:
      read: [scripts/directions.mjs, scripts/directions-kind.test.mjs, scripts/directions.test.mjs, skills/create/references/directions.md]
      docs: [docs/architecture/directions.rules.md, docs/architecture/verify.rules.md, docs/architecture/plugin.rules.md]
      write: [scripts/directions.mjs, scripts/directions-kind.test.mjs, scripts/directions.test.mjs, skills/create/references/directions.md]
    arch: [ARCH-DIRECTIONS-05, ARCH-DIRECTIONS-13, ARCH-DIRECTIONS-15, ARCH-PLUGIN-35, ARCH-VERIFY-11]
    tooling: { implementer: implementer, gates: [security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
---

# Plan: scrutinise investigate-directions-token-kind — round 2 fixes

## Rolling summary
- Round 1 (4dec829..f46a9d6, isolated scrutineer): 0 Critical, 2 Warning, 9 Suggestion, 1 UNMET → unit scrutinise-directions-token-kind (MERGED 5f311c7, 10 criteria ticked, the unknown-family test of the parent delivered in f8b09dc).
- Round 2 (f46a9d6..5f311c7, isolated scrutineer, lenses code-reviewer + security-auditor): 0 Critical, 1 Warning (Test-coverage), 5 Suggestion, 0 UNMET; all 10 unit criteria MET; no ARCH rule broken; security clear. Disputed: none. The Warning's premise (no test mentions `<h5>` or "Type ramp") and four correctness probes reproduced by root on main 5f311c7. → unit scrutinise-directions-grouping (MERGED 3b71e74 from 08841e4, 6 criteria ticked, 348/348 tests; tasks 2.1-2.6 delivered).
- Round 3 (5f311c7..3b71e74, isolated scrutineer, lenses code-reviewer + security-auditor): 0 Critical, 0 Warning, 0 Architecture, 0 UNMET; all six [unit:scrutinise-directions-grouping] criteria MET and ticked; the reviewer ran four mutations and each turned its test red; security CLEAR (names go through `cssVar`'s regex and `esc()`, values through `checkCssValue`); 4 Suggestions, recorded below as follow-ups and not driven. Disputed: none. Root reproduced findings (a), (b) and (c) by probe on main 3b71e74.

## Scope Steps (executable core)

### Step 2 — scrutinise-directions-grouping (., javascript, high)
Tooling: implementer · gates security-auditor · skills test-driven-development · guards secrets-scan
Depends on: none
Setup: the unit worktree needs `scripts/node_modules` copied from the main checkout before tests run. New tests reuse the helpers at the top of `scripts/directions-kind.test.mjs`: `withEntry`, `curWith(table, ...rows)` (rows go after the table's last row; tables `spacing`, `type`, `motion`), `proposed(value)`, `throwsNamed`.
- [x] 2.1 DELIVERED 08841e4 (merged 3b71e74) [Warning · Test-coverage] `groupOf` (`scripts/directions.mjs:894-912`) drives both the axis check (`:288`) and the specimen grouping (`:934`), but no test names a specimen group: `grep -n '<h5>\|Type ramp' scripts/*.test.mjs` finds nothing, and `directions-kind.test.mjs:177-196` only checks a `<small>` label sits somewhere in the article. Add a test that calls `renderDirections` and, for each `<article class="spec scope" data-v="<id>">`, splits the article on `<h5>` and reads each `<small>name: value</small>` under its heading, then asserts the token names per group on the plain fixture: Type ramp = `body`, `heading`, `font.family.body`, `font.family.heading`; Spacing = `space.2`, `space.4`; Radius = `radius.md`; Motion = `dur.fast`, `ease.out`. With extra rows (a `curWith("type", "| paragraph.gap | 1rem | 1.5 | paragraph spacing |")` Current, and a direction carrying a proposed shape `border.width` and a proposed type `--btn-radius`), assert `paragraph.gap` under Type ramp and `border.width` and `--btn-radius` under Other (the `Other` heading). Traps: `specimen` has no Border group (`border` falls to the final `else`, `:945`), so never assert a "Border" heading; a name whose `cssVar` is null (over 60 characters or outside `[A-Za-z0-9_-]`, `:726-730`) lands under Other without `groupOf` (`:936`), so use short plain names; build the Current and the direction in memory (`curWith`, a copy of the fixture directions), never add rows to the shared fixture, which every render test reads; reuse the `specimenOf` helper at `directions-kind.test.mjs:178`; the Current article is also an `<article class="spec scope">` → accept: test green; mutation: move the `kind === "motion"`/`kind === "type"` lines in `groupOf` below the name rules, the test fails, then restore and it passes (the implementer records both runs)
- [x] 2.2 DELIVERED 08841e4 [Suggestion · Correctness] `groupOf` splits words with `name.toLowerCase().split(/[.-]/)` (`:903`), so `dur_slow`, `motion_slow` and `durSlow` are never read as motion words: a proposed `shape."dur_slow"` validates on main 5f311c7, and exits `axis-kind-mismatch` on f46a9d6. Add one word splitter, `wordsOf(name)`, that splits on `/[._-]|(?<=[a-z])(?=[A-Z])/` before lowercasing, and use it for the motion words and for `gap` in `groupOf` (and for 2.4) → accept: proposed `shape."dur_slow"`, `shape."motion_slow"` and `shape."durSlow"` (value `400ms`) each exit 2 `axis-kind-mismatch`; proposed `motion."motion.duration.slow"` and `motion."easing.in-out"` still validate; `rounded.lg` (renamed-token test, `directions.test.mjs:638-671`) still groups as radius
- [x] 2.3 DELIVERED 08841e4 [Suggestion · Correctness] `checkKind` (`scripts/directions.mjs:251-264`): `sameShape` (`:245-249`) pairs `zero` with `length` and `number` for every table, so a known Motion row `dur.instant | 0` accepts `8px` and `1.5`, neither a CSS time (reproduced). When `known.kind === "motion"` and the row's current shape is `zero`, accept only shape `zero` or `duration` (replacing the additive `zeroTime` test) → accept: with `curWith("motion", "| dur.instant | 0 |")`, `motion."dur.instant"` `8px` and `1.5` each exit 2 `token-kind-mismatch`, while `100ms`, `0ms` and `0` validate; with `curWith("spacing", "| space.0 | 0 |")`, `base."space.0"` still takes `8px` and `0`, and still refuses `150ms`; the round-1 cases (`dur.fast` → `0` refused, `radius.md` → `0` accepted) hold
- [x] 2.4 DELIVERED 08841e4 [Suggestion · Correctness] a proposed `paragraph.gap` (or `row-gap`) fits no axis: `groupOf` (`:909`) files a `gap` word under spacing, so every axis but base answers `axis-kind-mismatch`, while the proposed-base rule `PROPOSED_BASE` (`:227`, `/^(?:space|spacing)[.-]|^--/`, read at `:277` and `:283`) refuses it on base with `base-not-token` (reproduced). Decision, recommended: a spacing-kind name belongs on base (ARCH-DIRECTIONS-05), so the proposed-base rule also accepts a name whose `wordsOf` (2.2) include `gap`; the two checks then share one word splitter → accept: proposed `base."paragraph.gap"` (`1rem`) and `base."row-gap"` validate; the same entries on `type`, `shape`, `motion` and `palette` exit 2 `axis-kind-mismatch`; `invalid/base-non-token.json` (`base.layout`) still exits `base-not-token`; a proposed `base."--btn-gap"` still validates
- [x] 2.5 DELIVERED 08841e4 [Suggestion · Test-coverage + docs] `skills/create/references/directions.md:40-41` carries the rule sentences, and no test pins them. Add the facts 2.3 and 2.4 change and one that was only implicit: a Motion row holding `0` takes only a `0` or a duration; a proposed token whose name has a `gap` word goes on `base`; a Spacing row whose name holds a motion word (a known `motion.offset`, say) goes by its name, not its table, because only Type and Motion rows bind by table. Reword two sentences that now contradict the code: line 40's "A token's DESIGN.md table decides its axis before its name does" becomes "a Type scale row goes on `type` and a Motion row on `motion`, whatever it is called; a Spacing row still goes through the name rules first, because that table also holds the radius rows", and line 41's "a Motion row holding `0` may take a duration" becomes "a Motion row holding `0` takes only a `0` or a duration". Update the `AXIS_OF` comment (`scripts/directions.mjs:267-269`) if the group list changes. Then add one doc test in `scripts/directions-kind.test.mjs` that reads the doc and asserts each key phrase: the table decides the axis before the name; border, stroke and outline on `shape`; component tokens and `--*` on any axis; `base` may hold any Spacing row and `shape` wins on a pick; the `0` / `0ms` rule; a number is not a length or a percentage; the three new facts → accept: test green; the existing doc-pinning tests (`directions.test.mjs:68`, `:970`, `:986`, `:1006`) stay green; changing a pinned phrase fails the new test
- [x] 2.6 DELIVERED (348/348 at 3b71e74) Run `node --test scripts/*.test.mjs` → accept: exit 0 (300 tests at 5f311c7, more after 2.1-2.5)

### Not a unit — routed to /sync-docs --all investigate-directions-token-kind (via /architect --update)
- [ ] 2.7 When the parent's 1.12 records D2 (the axis → kind binding) as a decided rule, word it as shipped after both rounds: the DESIGN.md table decides before the name (Type and Motion rows; a Spacing row still goes by its name first); border, stroke and outline bind to shape; component tokens and `--*` names bind to no axis; a gap-named proposed token (a name with a whole `gap` word) binds to base (a gap name that also holds a motion, radius, shadow or border word is follow-up (a), so word 2.7 as "on base" without "and no other axis" until (a) lands); a name's words split on `.`, `-`, `_` and camelCase, so `dur_slow` and `durSlow` read as motion words; a Motion row's `0` may take a duration (or `0`) and nothing else; a bare `0` never replaces a duration → accept: `arch-check lint` PASS

## Sequencing
Tests first for each fix (2.2 → 2.4 share `wordsOf`, so 2.2 lands before 2.4; 2.3 is independent). 2.1 comes first of all: it pins today's grouping before 2.2 changes `groupOf`, so a regression shows. 2.5 (doc and doc tests) waits until 2.3 and 2.4 settle what it states; the suite runs last (2.6); the rule wording (2.7) comes after merge.

## Follow-ups (PENDING, not driven; extend the parent plan's list)
Round 3 (3b71e74), all Suggestions on contrived names (ARCH-SAFETY-17), none touches CSS or HTML (names pass `cssVar`'s regex and `esc()`):
- (a) [Correctness] `isProposedBase` (`scripts/directions.mjs:230`) and the base branch of `checkEntry` (`:291`, `:297`) with `groupOf` (`:911-917`): a proposed gap-word name that also matches an earlier name rule validates on both `base` and its other axis. Reproduced: `dur.gap` `400ms` is OK on `base` and `motion`; `border.gap` `2px` is OK on `base` and `shape`; `radius-gap` is OK on `shape`. This contradicts `skills/create/references/directions.md:40` ("goes on `base` … and on no other axis"). Fix either by failing `axis-kind-mismatch` on `base` when `groupOf` gives a group other than spacing or other, or by narrowing the doc to "a `gap` word and no motion, radius, shadow or border word"; add a test either way.
- (b) [Correctness] `wordsOf` (`:228`) splits only on `.`, `-`, `_` and a lower-to-upper step, and names have no grammar. Reproduced: proposed `XMLDuration` and `dur2Slow` read as no group and validate on `shape`; `dur slow`, `dur/slow`, `dur:slow` and `row gap` do the same. They never reach CSS (`cssVar` returns null). Fix: a name grammar in `checkEntry` with a named reason (for example `/^(?:--)?[A-Za-z][A-Za-z0-9._-]{0,59}$/`, `cssVar`'s alphabet), optionally also splitting on `(?<=[A-Z])(?=[A-Z][a-z])` and `(?<=\d)(?=[A-Z])`.
- (c) [Correctness] `:230` and `:291`: `base` takes a proposed gap-named token of any value kind. Reproduced: `base.gap` `400ms` validates, as does `cubic-bezier(0,0,1,1)`, because `checkKind` only checks family against name for a proposed token. The same already held for `space.*`. Fix: for a proposed non-`--*` token on `base`, require `shapeOf(value)` to be length, zero or number; add a test.
- (d) [Test-coverage] `scripts/directions-kind.test.mjs:249-255`: the "no other axis" check tries only the `paragraph.gap` and `row-gap` spellings. Add `rowGap` and `row_gap` to the inner name list (`ROW_GAP` on `type` already exits `axis-kind-mismatch`). Minor: the doc test at `:345-365` lowercases the doc and the phrases, so a case-only change would not fail it.
- Residual risk: not checked in a browser whether a gap-named `base` token is overridden in the pick-and-mix preview when another axis carries the same name. `verify.test.mjs:222` (a Playwright screenshot) timed out once under load and passed on rerun; it is outside this range.
Older:
- A proposed `--s-*` or `--ff-*` name (the renderer's own sample-screen and font variables, `directions.mjs:812-828` and `axisDecls`) is now group `other` and validates on any axis: a proposed `palette."--s-radius"` `0px` validates (reproduced; it exited `axis-kind-mismatch` on f46a9d6). Reserve those prefixes (reject in `checkEntry` with a named reason, doc and test) after a browser check of whether the `[data-v="mix"][data-palette=…]` scope overrides the `.screen` slots. Suggestion, an unlikely name (ARCH-SAFETY-17), unproven in a browser.
- `groupOf`'s other name words still match as substrings (`round` in `background`, `text` in `context`, `border` in `borderless`); `NOT_SPACE`/`SLOTS` (`:832-847`) share the pattern.
- `1s` is rejected by `checkCssValue` although `shapeOf` recognises `s` (before this work; out of this range).
- Round 1 follow-ups stay: Current's own `font.family.*` DESIGN.md rows are ignored by the Current preview (`currentDecls`, `:770`; Current scope sets only `--ff-body`, `:1215`; Current's families never join `used`, `:1191`); a type pick adds `font.family.body`/`font.heading` rows beside DESIGN.md fonts named otherwise (`font.sans`), which design-system init step 8 (`skills/design-system/SKILL.md:35`) can duplicate; a percentage counts as a length (`LEN`, `:81`), so `space.4` `16px → 80%` validates.

## Verification background
- Reproduced by root on main 5f311c7, running `validateDirections` over the fixture with DESIGN.md rows added:
  - proposed `shape."dur_slow"`, `shape."motion_slow"` and `shape."durSlow"` (`400ms`) validate;
  - a known Motion row `dur.instant | 0` accepts `8px` and `1.5`;
  - a proposed `paragraph.gap` gives `base-not-token` on base and `axis-kind-mismatch` on type (and on shape, motion, palette);
  - a proposed `palette."--s-radius"` `0px` validates;
  - `grep -n '<h5>\|Type ramp' scripts/*.test.mjs` is empty.
- Cause 2.2: `groupOf` `:903` splits on `.` and `-` only. Cause 2.3: `sameShape` `:245-249` is table-blind, and the round-1 `zeroTime` test (`:254`) only adds the duration case. Cause 2.4: `groupOf` `:909` and `PROPOSED_BASE` `:227` disagree about a gap name.
- The specimen group heading is rendered by `specimen` (`scripts/directions.mjs:917-946`): `<h5>Type ramp</h5>`, `Spacing`, `Radius`, `Elevation`, `Motion`, `Other`, each followed by `<div class="cells">` of `<small>name: value</small>`; a group with no cells prints no heading (`group()`, `:944`).
- No fixture, eval or existing test uses a `_` or camelCase motion word or a gap name (`grep -n 'gap\|dur_\|durSlow\|motion_' scripts/directions*.test.mjs scripts/fixtures/directions`: only the round-1 `paragraph.gap` known-row test, `directions-kind.test.mjs:123-124`), so tightening and the base rule break no existing input.
- Strategist skipped: the decomposition comes from the in-conversation /scrutinise hand-off (one unit, cited lines, all findings in one module).
- Plan review (root-only mode, using the plan-reviewer brief) gave VERDICT revise. Applied: (1) one `wordsOf` splitter serves `groupOf` and the proposed-base rule, so the two checks cannot disagree again (2.2, 2.4); (2) 2.1 runs first and carries a mutation check, so a test that cannot fail is caught; (3) 2.3 states the Spacing `space.0 | 0` case so the table-blind pairing stays for non-motion rows.
- Blind re-derivation (Explore, raw request only) found nothing the plan lacked in scope; it added the following, all folded in:
  - the specimen test needs in-memory fixtures and has the Border-group, `cssVar` and Current-article traps (2.1);
  - `sameShape` has no `known` argument, so the Motion rule lives in `checkKind` and the Spacing `space.0` case stays pinned (2.3, existing test `directions-kind.test.mjs:157-158`);
  - both `PROPOSED_BASE` reads (`:277`, `:283`) follow one change, and its splitter must match `groupOf`'s (2.2, 2.4);
  - doc line 40 ("the table decides before the name") and line 41 ("may take a duration") contradict the new rules and are reworded in 2.5;
  - re-check only: `scripts/directions-walk.test.mjs:53`, `scripts/directions-colour.test.mjs`, `invalid/unknown-token.json`, the byte-identical rerun (`directions.test.mjs:673`), the `AXIS_OF` comment, and `NOT_SPACE`/`SLOTS` (`:832-847`, which do not call `groupOf`);
  - out of scope: `docs/architecture/directions.rules.md:15` and `directions.md:54` (owned by `/architect --update`, via 2.7), `CHANGELOG.md` (the bullet already says kind and axis), README and evals (no axis or gap content).

CONSUMERS:
- `groupOf` → `checkEntry` axis check (`scripts/directions.mjs:288`) and `specimen` row grouping (`:934`); through `checkEntry` → `validateDirections` → `main` `--directions`/`--resolve`, `scripts/directions.test.mjs`, `scripts/directions-kind.test.mjs`, `scripts/directions-walk.test.mjs:53`, every fixture under `scripts/fixtures/directions/`.
- `checkKind` / `sameShape` → `checkEntry` (`:304`) only.
- `PROPOSED_BASE` → `checkEntry` (`:277`, `:283`) only.
- `wordsOf` (new, module-private) → `groupOf`, `checkEntry`.
- `skills/create/references/directions.md` → the create skill's optional step 0, the doc-pinning tests (`scripts/directions.test.mjs:68`, `:970`, `:986`, `:1006`) and the new doc test (2.5).
