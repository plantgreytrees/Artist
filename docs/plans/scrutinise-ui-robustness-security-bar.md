---
slug: scrutinise-ui-robustness-security-bar
goal: The reuse check no longer hides a raw-HTML sink behind a quote in JSX text, names an index file by its component and not by a leading constant, and the registry reference matches what the check counts
level: feature
parent: ui-robustness-security-bar
children: []
priority: P1
classification: in-scope (fixes to merged units of docs/plans/ui-robustness-security-bar.md; decided ARCH-VERIFY-30, ARCH-PLUGIN-46)
tracker_rows: [scrutinise-ui-robustness-security-bar#scrutinise-fixes, scrutinise-ui-robustness-security-bar#scrutinise-fixes-2, scrutinise-ui-robustness-security-bar#scrutinise-fixes-3, scrutinise-ui-robustness-security-bar#scrutinise-fixes-4, scrutinise-ui-robustness-security-bar#scrutinise-fixes-5, scrutinise-ui-robustness-security-bar#scrutinise-fixes-6, scrutinise-ui-robustness-security-bar#scrutinise-fixes-7, scrutinise-ui-robustness-security-bar#scrutinise-fixes-8, scrutinise-ui-robustness-security-bar#scrutinise-fixes-9]
guards:
  blast_radius: done
  completeness_sweep: done
  blind_rederivation: skipped(config:never)
coverage:
  contract:      N/A(reuse.json keys and schema 4 unchanged; only which items are found)
  data:          N/A(no stored data)
  config:        N/A(no flag, no config key)
  security:      1.1.1, 1.1.4 (the sink scan must not hide a sink)
  tests:         1.1.1-1.1.4 (failing-first), 1.1.5 (full suite)
  observability: N/A(no new output)
  interface:     1.1.3 (registry.md wording the agent follows)
  docs:          1.1.3; CHANGELOG bullet of the parent plan already covers the feature (no new bullet)
  rollback:      revert the merge
units:
  - id: 1
    scope_id: scrutinise-fixes
    project: "."
    depends_on: []
    module: scripts/reuse-check.mjs (masking, index naming), skills/create/references/registry.md
    language: javascript (node ESM)
    security: high
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, skills/create/references/registry.md, scripts/skills-reuse.test.mjs]
      docs: [docs/architecture/verify.rules.md, docs/architecture/plugin.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, skills/create/references/registry.md, scripts/skills-reuse.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-PLUGIN-46, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer, security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 2
    scope_id: scrutinise-fixes-2
    project: "."
    depends_on: [scrutinise-fixes]
    module: scripts/reuse-check.mjs (masking of spans that hold markup, exported-name pattern)
    language: javascript (node ESM)
    security: high
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer, security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 3
    scope_id: scrutinise-fixes-3
    project: "."
    depends_on: [scrutinise-fixes-2]
    module: scripts/reuse-check.mjs (single-line template masking, exported-component pattern)
    language: javascript (node ESM)
    security: high
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer, security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 4
    scope_id: scrutinise-fixes-4
    project: "."
    depends_on: [scrutinise-fixes-3]
    module: scripts/reuse-check.mjs (duplicates fallback, function-value pattern), scripts/inventory.mjs (async exports)
    language: javascript (node ESM)
    security: normal
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, scripts/inventory.mjs, scripts/inventory.test.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, scripts/inventory.mjs, scripts/inventory.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 5
    scope_id: scrutinise-fixes-5
    project: "."
    depends_on: [scrutinise-fixes-4]
    module: scripts/reuse-check.mjs (which inventory entry a new component's props come from)
    language: javascript (node ESM)
    security: normal
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 6
    scope_id: scrutinise-fixes-6
    project: "."
    depends_on: [scrutinise-fixes-5]
    module: scripts/inventory.mjs (whole exported names), scripts/reuse-check.mjs (own-entry choice)
    language: javascript (node ESM)
    security: normal
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, scripts/inventory.mjs, scripts/inventory.test.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, scripts/inventory.mjs, scripts/inventory.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 7
    scope_id: scrutinise-fixes-7
    project: "."
    depends_on: [scrutinise-fixes-6]
    module: scripts/reuse-check.mjs (the name of a component file under components/), CHANGELOG.md
    language: javascript (node ESM)
    security: normal
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, CHANGELOG.md]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, CHANGELOG.md]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 8
    scope_id: scrutinise-fixes-8
    project: "."
    depends_on: [scrutinise-fixes-7]
    module: scripts/reuse-check.mjs (a component file's name comes from its inventory entry)
    language: javascript (node ESM)
    security: normal
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, scripts/inventory.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 9
    scope_id: scrutinise-fixes-9
    project: "."
    depends_on: [scrutinise-fixes-8]
    module: scripts/reuse-check.mjs (package.json as naming context in diff mode)
    language: javascript (node ESM)
    security: normal
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, scripts/inventory.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
---

# Scrutinise fixes: ui-robustness-security-bar

## Summary

Round 1 (isolated scrutineer, range `937281f..4af90b6`): 0 Critical, 4 Warning (1 Security, 1 Correctness, 2 Architecture), 5 Suggestion, 1 criterion re-judged UNMET (`.craftsman/acceptance.md:208`, reopened). Every Warning was reproduced before it was accepted. Nothing disputed.

## Round 1 tasks

### Unit 1: scrutinise-fixes

- [ ] 1.1.1 **Security, Warning (ARCH-VERIFY-30 e).** `scripts/reuse-check.mjs:215`: `maskCode` lets a quote in JSX text open a string, so a sink between two quotes on one line is blanked. `It's here: <span dangerouslySetInnerHTML={{ __html: render(body, 'inline') }} />` in a `.tsx` file gives `html_sinks: []`. Fix: a quote opens a string only in operand position (after an operator, an opening bracket, a comma, a keyword such as `return`, or at the start of a line); `/*` opens a comment only when the character before it is not a word character or `*`. accept: failing-first tests for the three JSX-text inputs of the report and for `src/*.ts` in JSX text; the existing string and comment negatives still pass.
- [ ] 1.1.2 **Correctness, Warning (ARCH-VERIFY-30 b; reopens `.craftsman/acceptance.md:208`).** `scripts/reuse-check.mjs:261`: `EXPORTED_NAME` accepts SCREAMING_CASE and stops at `_`, so `Card/index.tsx` with `export const CARD_SIZES …; export function Card` is named `CARD`. Fix: match a whole PascalCase identifier (it has a lowercase letter and is not followed by a word character). accept: failing-first test with a leading constant export; the item is named `Card` and a `Card` justification clears it.
- [ ] 1.1.3 **Architecture, Warning (ARCH-PLUGIN-46).** `skills/create/references/registry.md:55` says a registry file counts as a component for reuse-check, but `src/panels/registry.ts` gives `new_components: []` while `src/components/registry.ts` is counted. Fix: registry.md tells the builder to keep the registry under the project's components path, where reuse-check counts it. accept: the sentence is pinned in `scripts/skills-reuse.test.mjs`; a reuse-check test shows a registry file under `components/` in `new_components`.
- [ ] 1.1.4 **Suggestions taken.** `<component :is />` (shorthand without `=`) is listed in `dynamic_render`; the review-list scan runs before the token-file skip, so a declared token file is scanned for sinks too (report-only, counts unchanged). accept: a test for each; clean fixture counts unchanged.
- [ ] 1.1.5 Full suite. accept: `node --test scripts/*.test.mjs` exit 0; no new dependency; nothing added under `scripts/fixtures/reuse/`; both sha256 pins in `scripts/directions.test.mjs` unchanged.

## Round 2 tasks

Round 2 (isolated scrutineer, range `937281f..7662ada`): 0 Critical, 4 Warning (2 Security, 1 Correctness, 1 Test-coverage), 2 Suggestion, 0 Architecture, 2 criteria re-judged UNMET (`.craftsman/acceptance.md:215` and `:238`, reopened). Round 1's tasks 1.1.1 to 1.1.5 are merged (7662ada). Every Warning was reproduced. Nothing disputed.

### Unit 2: scrutinise-fixes-2

- [ ] 2.1.1 **Security, Warning (ARCH-VERIFY-30 e, f).** `scripts/reuse-check.mjs:204-213,235`: a quote in JSX text after `:`, `-`, `(`, a line start or a keyword that is also an English word still opens a string. `return <p>Status: "<span dangerouslySetInnerHTML={{ __html: s }} />"</p>;` gives `html_sinks: []`. `:217-227,239`: a lone backtick in JSX text opens a template literal that runs to the next backtick in the file and blanks every sink between. Fix: a quoted span or a template chunk that holds markup (`<tag`, `</`, `/>`) is never blanked. accept: failing-first tests for the four quote inputs and the two backtick inputs of the report; string negatives without markup still pass.
- [ ] 2.1.2 **Correctness, Warning (ARCH-VERIFY-30 a).** `scripts/reuse-check.mjs:394`: outside `components/`, `export const SIZES` and `export const API` are reported as new components (`unjustified: 2`). Fix: the `const` alternative uses the whole-PascalCase pattern; `function` and `class` keep the boundary-only pattern so `export function FAQ()` is still caught. accept: failing-first test.
- [ ] 2.1.3 **Test-coverage, Warning.** `scripts/reuse-check.test.mjs:1239`: the JSX-text test covers only quotes after a word. Covered by the tests of 2.1.1.
- [ ] 2.1.4 Full suite. accept: `node --test scripts/*.test.mjs` exit 0; no new dependency; nothing added under `scripts/fixtures/reuse/`; both sha256 pins and the clean fixture counts unchanged.

## Round 3 tasks

Round 3 (isolated scrutineer, range `937281f..b704b39`): 0 Critical, 2 Warning (both Correctness), 4 Suggestion, 0 Architecture, 1 criterion re-judged UNMET (`.craftsman/acceptance.md:243`, reopened). Round 2's tasks are merged (b704b39). Both Warnings were introduced by round 2 and were reproduced.

**Design decision for the masker (round 3).** Rounds 1 and 2 patched one input at a time and each patch left a neighbour. The cause is state carried across lines: one stray backtick changes how every later template literal is paired. From round 3, template text is blanked only within one line (from a backtick to the next backtick or `${` on the same line). Nothing on an earlier line can change what a later line reports. The cost is accepted: a sink named in the later lines of a multi-line template literal is listed. That is the direction the scan is meant to err, and such text is most often a real template (Vue, Lit) whose sink a person should read.

### Unit 3: scrutinise-fixes-3

- [ ] 3.1.1 **Correctness, Warning (ARCH-VERIFY-30 e, f; reopens `.craftsman/acceptance.md:243`).** `scripts/reuse-check.mjs:221-235,246`: after a lone backtick in JSX text, later template literals are paired inside-out and the code between two of them is blanked (`el.innerHTML = h;` or `import(path)` on a line between two template literals gives an empty list). Fix: template text is blanked only within one line. accept: failing-first tests for both reported inputs and for a markup string that holds a backtick; single-line template negatives still pass.
- [ ] 3.1.2 **Correctness, Warning (ARCH-VERIFY-30 a; a regression of round 2).** `scripts/reuse-check.mjs:291-294`: `export const FAQ = () => null` outside `components/` is no longer a new component. Fix: an all-capitals constant counts when its initialiser is a function or a component wrapper (`memo`, `forwardRef`, `lazy`); `export async function` is matched too. accept: failing-first test; `SIZES = [1, 2]` and `API = 3` stay uncounted.
- [ ] 3.1.3 Full suite. accept: `node --test scripts/*.test.mjs` exit 0; no new dependency; nothing added under `scripts/fixtures/reuse/`; both sha256 pins and the clean fixture counts unchanged.

## Round 4 tasks

Round 4 (isolated scrutineer, range `937281f..d7ea233`): 0 Critical, 1 Warning (Cross-unit), 3 Suggestion, 0 Architecture, 0 UNMET. Round 3's tasks are merged (d7ea233). The Warning was introduced by round 3.

### Unit 4: scrutinise-fixes-4

- [ ] 4.1.1 **Cross-unit, Warning (ARCH-VERIFY-30 a, d).** `scripts/reuse-check.mjs:304` counts `export async function Name` but `scripts/inventory.mjs:117-122` `exportedNames` does not match `async`, so the component is never inventoried and is reported as new on every diff. `scripts/reuse-check.mjs:483` falls back to another component of the same file (`found[0]`), so it also inherits that component's `duplicates`. Fix: `exportedNames` matches `async`; with no inventory entry of its own name a new component gets same-name matches only. accept: failing-first tests in `scripts/inventory.test.mjs` and `scripts/reuse-check.test.mjs`.
- [ ] 4.1.2 **Suggestion taken.** `scripts/reuse-check.mjs:302`: a parenthesised initialiser counts as a function only when `=>` follows it, so `export const SIZES = (cond ? 1 : 2)` is not a component. accept: negative test.
- [ ] 4.1.3 Full suite. accept: `node --test scripts/*.test.mjs` exit 0; no new dependency; nothing added under `scripts/fixtures/reuse/`; both sha256 pins and the clean fixture counts unchanged.

## Round 5 tasks

Round 5 (isolated scrutineer, range `937281f..4f33ab4`): 0 Critical, 2 Warning (1 Architecture, 1 Test-coverage), 1 Suggestion, 1 criterion re-judged UNMET (`.craftsman/acceptance.md:212`, reopened). Round 4's tasks are merged (4f33ab4). The Warning was introduced by round 4.

### Unit 5: scrutinise-fixes-5

- [ ] 5.1.1 **Architecture, Warning (ARCH-VERIFY-30 d; reopens `.craftsman/acceptance.md:212`).** `scripts/reuse-check.mjs:483-486`: round 4 takes a new component's props only from an inventory entry with exactly its name, so a file whose stem is not the component name loses props-based `duplicates` (`src/components/ui/pricing-card.tsx` exporting `PricingCard`; Nuxt `components/pricing/Card.vue`, inventoried as `PricingCard`). Fix: the entry is the one with the same name; else the same name ignoring case and `-`/`_`; else, in a `.vue` file, the one whose name ends with the stem. Another component of the same file is still never used. accept: failing-first tests for both inputs; the async `Stats` beside `Plan` test still passes.
- [ ] 5.1.2 Full suite. accept: `node --test scripts/*.test.mjs` exit 0; no new dependency; nothing added under `scripts/fixtures/reuse/`; both sha256 pins and the clean fixture counts unchanged.

## Round 6 tasks

Round 6 (isolated scrutineer, range `937281f..dc898fc`): 0 Critical, 1 Warning (Correctness), 1 Suggestion, 1 criterion re-judged UNMET (`.craftsman/acceptance.md:252`, reopened). Round 5's task is merged (dc898fc). The Warning was introduced by round 5 and is fixed at its cause, which was a listed follow-up until now.

### Unit 6: scrutinise-fixes-6

- [ ] 6.1.1 **Correctness, Warning (ARCH-VERIFY-30 d; reopens `.craftsman/acceptance.md:252`).** `scripts/inventory.mjs:119` `exportedNames` cuts `PLAN_VARIANTS` down to `PLAN`; `scripts/reuse-check.mjs:489-493` then takes that entry (no props) as the own entry of `plan.tsx`, so the component loses its props-based `duplicates`. Fix: `exportedNames` matches a whole identifier only; the case-insensitive own-entry match prefers a name with a lowercase letter. accept: failing-first tests in `scripts/inventory.test.mjs` and `scripts/reuse-check.test.mjs` (`PLAN_VARIANTS`, an all-capitals `PLAN` constant, and `Button` beside `IconButton`).
- [ ] 6.1.2 Full suite. accept: `node --test scripts/*.test.mjs` exit 0; no new dependency; nothing added under `scripts/fixtures/reuse/`; both sha256 pins and the clean fixture counts unchanged.

## Round 7 tasks

Round 7 (isolated scrutineer, range `937281f..03f0f0e`): 0 Critical, 1 Warning (Correctness), 2 Suggestion, 2 criteria re-judged UNMET (`.craftsman/acceptance.md:210` and `:212`, reopened). Round 6's task is merged (03f0f0e). The Warning is older than the fix rounds: a component file under `components/` has always been named by its raw file stem.

### Unit 7: scrutinise-fixes-7

- [ ] 7.1.1 **Correctness, Warning (ARCH-VERIFY-30 a, d; reopens `.craftsman/acceptance.md:210` and `:212`).** `scripts/reuse-check.mjs:417` names a file under `components/` by its stem, and `:356-361` and `:498` compare that stem exactly with the Components table. `src/components/ui/button.tsx` exporting `Button` is therefore reported as new when it is a move, gets no same-name `duplicates`, and is not cleared by a `Button` justification. Fix: such a file takes the name of its own inventory entry (the round 5 and 6 rule); with no entry it keeps its stem. That name is used for the move check, the justification and `duplicates`. accept: failing-first tests for the move, the clone with no props column, and the justification.
- [ ] 7.1.2 **Suggestions taken.** `CHANGELOG.md`: the one bullet also says the inventory now lists async components and no longer lists truncated constant names. `scripts/reuse-check.test.mjs:1519-1525`: the `Button` beside `IconButton` case is replaced by one that fails on the old code. accept: one bullet still; test fails without the preference.
- [ ] 7.1.3 Full suite. accept: `node --test scripts/*.test.mjs` exit 0; no new dependency; nothing added under `scripts/fixtures/reuse/`; both sha256 pins and the clean fixture counts unchanged.

## Round 8 tasks

Round 8 (isolated scrutineer, range `937281f..3cf7e38`): 0 Critical, 1 Warning (Architecture), 2 Suggestion, 2 criteria re-judged UNMET (`.craftsman/acceptance.md:210` and `:212`, reopened). Round 7's tasks are merged (3cf7e38). Round 7 fixed the naming for JS and TS files by reading their exports; a `.vue` file has no named export, so it kept its stem.

**Design decision for naming (round 8).** A component file under `components/` takes its name from one place: its own entry in the inventory that `checkReuse` already builds for `duplicates`. The export reading of round 7 stays only as the fallback for a file the inventory has no entry for. Rounds 5 to 7 each fixed one file shape because the reuse check and the inventory named files by different rules.

### Unit 8: scrutinise-fixes-8

- [ ] 8.1.1 **Architecture, Warning (ARCH-VERIFY-30 a, d; reopens `.craftsman/acceptance.md:210` and `:212`).** `scripts/reuse-check.mjs:326-333,431`: a lowercase, kebab-case or Nuxt path-prefixed `.vue` file is named by its stem while the inventory names it in PascalCase, so its move is reported as new, its clone gets no same-name `duplicates`, and a justification under the inventoried name does not clear it. Fix: the name is the file's own inventory entry (same name; else the same name ignoring case and separators, preferring one with a lowercase letter; else, in a `.vue` file, the entry whose name ends with the stem); the round 7 export reading is the fallback. accept: failing-first move, clone and justification tests for `src/components/pricing-card.vue` and Nuxt `components/pricing/Card.vue`; the `card.vue` pin now expects `Card`.
- [ ] 8.1.2 Full suite. accept: `node --test scripts/*.test.mjs` exit 0; no new dependency; nothing added under `scripts/fixtures/reuse/`; both sha256 pins and the clean fixture counts unchanged.

## Round 9 tasks

Round 9 (isolated scrutineer, range `937281f..2289cab`): 0 Critical, 1 Warning (Correctness), 2 Suggestion, 0 Architecture, 1 criterion re-judged UNMET (`.craftsman/acceptance.md:256`, reopened). Round 8's task is merged (2289cab).

### Unit 9: scrutinise-fixes-9

- [ ] 9.1.1 **Correctness, Warning (ARCH-VERIFY-30 a, d; reopens `.craftsman/acceptance.md:256`).** `scripts/reuse-check.mjs:680-691`: diff mode scans only changed and untracked files, so an unchanged `package.json` is not among them, the inventory does not see a Nuxt app, and `components/pricing/Card.vue` is named `Card`. Fix: `checkReuse` takes a `context` list of files that only the inventory reads; the CLI fills it with the project's `package.json` files that are not already scanned. Context files are never scanned for findings. accept: failing-first `checkReuse` test with the `.vue` file and context only; a CLI test in a git repository whose `package.json` is committed and unchanged.
- [ ] 9.1.2 Full suite. accept: `node --test scripts/*.test.mjs` exit 0; no new dependency; nothing added under `scripts/fixtures/reuse/`; both sha256 pins and the clean fixture counts unchanged.

## Round 10 result

Round 10 (isolated scrutineer, range `937281f..2fdff7f`): 0 Critical, 0 Warning, 0 Architecture, 0 UNMET, 3 Suggestion. Round 9's task is merged (2fdff7f). All eight bound rules were judged to hold. The three Suggestions are listed as follow-ups below; no code changed after this round.

## Follow-ups (not driven by this plan)

- `skills/create/references/registry.md:55` says a registry file outside the components path is not counted. A `.tsx` registry outside it is counted by its exported components (the check over-reports, the safe way). The sentence should say that outside the path only a `.jsx` or `.tsx` file's exported components are counted.
- `scripts/reuse-check.mjs:726-743`: the package.json context walk has one CLI test (a root `package.json`). A nested workspace (`apps/web/package.json`) and a `package.json` that is itself in the diff have no CLI test.
- `scripts/reuse-check.test.mjs:1631` creates a directory with `spawnSync("mkdir", …)`, as older tests in the file do; `mkdirSync` would also work on Windows.
- A component file whose stem differs from its export by more than case or separators (`ui/sonner.tsx` exporting `Toaster`) is named by its stem.

- An `index.vue` file is named by its export or its parent directory (ARCH-VERIFY-30 b), not by its inventory entry, so `components/pricing/index.vue` is `pricing` here and `Pricing` in a Nuxt inventory. Aligning the two needs rule (b) reworded, which is `/architect`'s to decide.

- `.svelte` components are not inventoried, so a `.svelte` file under `components/` is named by its stem.
- Component names are read from unmasked text, so an `export function Button` inside a comment can name a file.

- A regex literal that ends in `\/*` (`s.replace(/\/*$/, "")`) opens a block comment that runs to the next `*/`. The same class as the regex-literal follow-up.
- A string returned straight after `=>` (`() => 'a, '`) is not in operand position, so a later quote on the same line can pair with it.

- `FUNCTION_VALUE` allows one level of nested parentheses in arrow parameters, so `export const NAV = ({ a = f(g(1)) }) => null` is not counted. All-capitals component names with such parameters are rare.

- The closing backtick of a multi-line template literal is read as an opener on its own line, so code between it and another backtick on that line is blanked (`` `; el.innerHTML = h; const b = `x`; ``). Rare in formatted code, where the closing backtick ends its line. A `/*` in the body of a multi-line template literal can open a comment that runs to a later `*/`.

- The markup rule covers `.jsx`, `.tsx` and `.js` only, so a single-line Vue inline template string in a `.ts` file is masked. An existing test pins that a markup template string in `.ts` is not listed.

- `//` in JSX text that does not follow `:` blanks the rest of its line (`Path: //server/share <b dangerouslySetInnerHTML… />`). Not changed: a `//` line that holds markup is most often commented-out JSX, which must stay unreported.
- `<component v-bind="{ is: kind }" />` is not listed in `dynamic_render`. Outside the literal scope of ARCH-VERIFY-30 (f).

- Regex-literal-aware masking: `const re = /'/; el.innerHTML = x; const s = 'a';` hides the sink. Rare in ordinary code.
- `scripts/inventory.mjs:119` `exportedNames` has the same SCREAMING_CASE truncation (it yields both `CARD` and `Card`). Driven in round 6 (task 6.1.1). A whole all-capitals constant (`export const SIZES = [1, 2]`) is still inventoried as a component.
- `design-system audit` writes `html_sinks` and `dynamic_render` but `consistency.md` has no heading for them. No rule requires it (ARCH-PLUGIN-45 binds create and optimise only).

## Verification background

CONSUMERS: no contract changes. `reuse.json` keeps schema 4 and its keys; consumers are `scripts/review-html.mjs` (reuseSection), `scripts/design-doc.mjs` (ratios only), `scripts/directions.mjs` (REUSE_KEYS only).

Residual risk named by the scrutineer: file types outside the scanned extensions (`.mdx`, `.astro`), computed spellings (`el["innerHTML"]`), and name-based lookups into an object are not reported; the skills already tell the user the scan can miss a sink.
