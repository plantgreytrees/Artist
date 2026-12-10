---
slug: ui-robustness-security-bar
goal: Artist's reuse check catches cloned components and lists raw-HTML sinks and dynamic-render sites for human review, and create/optimise follow an extend-before-new ladder with a registry pattern
level: feature
children: []
priority: P1
idea: docs/ideas/ui-robustness-security-bar.md
classification: in-scope (docs/ideas/ui-robustness-security-bar.md:294-312, Architected; decided ARCH-VERIFY-30/-31, ARCH-PLUGIN-44/-45/-46)
tracker_rows: [ui-robustness-security-bar#reuse-detect-fix, ui-robustness-security-bar#reuse-duplicates, ui-robustness-security-bar#reuse-review-lists, ui-robustness-security-bar#review-html-lists, ui-robustness-security-bar#reuse-ladder-registry, ui-robustness-security-bar#component-security-prose, ui-robustness-security-bar#reuse-docs]
guards:
  blast_radius: done
  completeness_sweep: done
  blind_rederivation: skipped(config:never)
coverage:
  contract:      3.4 (reuse.json schema 4), 4.2-4.4 (review-html.mjs, its one schema-4 consumer), 7.1 (prose that names the schema); design-doc.mjs:140-151 and directions.mjs:636-650 read audit-only keys and no `schema` — unaffected
  data:          N/A(no database; reuse.json is a per-run artefact, older files still render — 4.5)
  config:        N/A(no flag, no config key)
  security:      3.1-3.3 (sink and dynamic-render lists that no justification can alter), 4.2 (every rendered field escaped), 5.3 and 6.1-6.3 (component security guidance)
  tests:         1.1, 1.3, 2.1, 3.1, 3.3, 4.1, 5.1, 6.1 (failing-first), 7.3 (full suite)
  observability: 4.2-4.4 (review.html "Needs human review" block and PASS warning)
  interface:     4.2-4.4 (review.html), 5.2-5.4 and 6.2-6.4 (skill text the agent follows); no CLI flag changes
  docs:          7.1 (README, design-system SKILL.md and grader wording), 7.2 (CHANGELOG); human architecture docs via /architect --update
  rollback:      revert the merge; a schema-4 reuse.json already written still renders (absent keys render nothing)
units:
  - id: 1
    scope_id: reuse-detect-fix
    project: "."
    depends_on: []
    module: scripts/reuse-check.mjs (new_components detection)
    language: javascript (node ESM)
    security: normal
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 2
    scope_id: reuse-duplicates
    project: "."
    depends_on: [reuse-detect-fix]
    module: scripts/reuse-check.mjs (duplicates on new_components)
    language: javascript (node ESM)
    security: normal
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, scripts/inventory.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 3
    scope_id: reuse-review-lists
    project: "."
    depends_on: [reuse-duplicates]
    module: scripts/reuse-check.mjs (html_sinks, dynamic_render, schema 4)
    language: javascript (node ESM)
    security: high
    scope:
      read: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs]
    arch: [ARCH-VERIFY-30, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer, security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 4
    scope_id: review-html-lists
    project: "."
    depends_on: [reuse-review-lists]
    module: scripts/review-html.mjs (reuseSection, verdict line)
    language: javascript (node ESM)
    security: high
    scope:
      read: [scripts/review-html.mjs, scripts/review-html.test.mjs]
      docs: [docs/architecture/verify.rules.md, docs/architecture/plugin.rules.md]
      write: [scripts/review-html.mjs, scripts/review-html.test.mjs]
    arch: [ARCH-VERIFY-31, ARCH-PLUGIN-24, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer, security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 5
    scope_id: reuse-ladder-registry
    project: "."
    depends_on: [reuse-review-lists]
    module: skills/create (Reuse first ladder, references/registry.md), skills/optimise
    language: markdown + javascript test (node ESM)
    security: normal
    scope:
      read: [skills/create/SKILL.md, skills/optimise/SKILL.md, skills/create/references/web.md, scripts/directions.test.mjs]
      docs: [docs/architecture/plugin.rules.md, docs/architecture/directions.rules.md, docs/architecture/verify.rules.md]
      write: [skills/create/SKILL.md, skills/optimise/SKILL.md, skills/create/references/registry.md, scripts/skills-reuse.test.mjs]
    arch: [ARCH-PLUGIN-44, ARCH-PLUGIN-46, ARCH-PLUGIN-24, ARCH-DIRECTIONS-16, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 6
    scope_id: component-security-prose
    project: "."
    depends_on: [reuse-ladder-registry]
    module: skills/create (Finish, references/web.md, references/mobile.md), skills/optimise (Security smells)
    language: markdown + javascript test (node ESM)
    security: high
    scope:
      read: [skills/create/SKILL.md, skills/optimise/SKILL.md, skills/create/references/web.md, skills/create/references/mobile.md, skills/create/references/registry.md, scripts/skills-reuse.test.mjs]
      docs: [docs/architecture/plugin.rules.md, docs/architecture/directions.rules.md, docs/architecture/verify.rules.md]
      write: [skills/create/SKILL.md, skills/optimise/SKILL.md, skills/create/references/web.md, skills/create/references/mobile.md, scripts/skills-reuse.test.mjs]
    arch: [ARCH-PLUGIN-45, ARCH-PLUGIN-24, ARCH-DIRECTIONS-16, ARCH-VERIFY-05]
    tooling: { implementer: implementer, gates: [code-reviewer, security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 7
    scope_id: reuse-docs
    project: "."
    depends_on: [review-html-lists, component-security-prose]
    module: README.md, CHANGELOG.md, schema wording in skills/design-system and its grader
    language: markdown
    security: normal
    scope:
      read: [README.md, CHANGELOG.md, skills/design-system/SKILL.md, evals/design-system/graders/criteria.md]
      docs: [docs/architecture/plugin.rules.md]
      write: [README.md, CHANGELOG.md, skills/design-system/SKILL.md, evals/design-system/graders/criteria.md]
    arch: [ARCH-PLUGIN-44, ARCH-PLUGIN-45, ARCH-PLUGIN-46]
    tooling: { implementer: implementer, gates: [docs-curator], skills: [], guards: [secrets-scan], mcp: [] }
---

# Plan: reuse-first components with component-level security reporting

## Outcome
Artist's reuse check catches cloned components and lists raw-HTML sinks and dynamic-render sites for human review, and `create`/`optimise` follow an extend-before-new ladder with a registry pattern.

## Decisions (design choices the rules leave open)
- **D1 — `checkReuse` stays pure; "path still exists" is injected.** `checkReuse` gains an optional `exists(path)` predicate. `main()` passes `(p) => existsSync(join(project, p))`. Default when omitted: membership in `files` with `all: true` (exact), otherwise every table row is assumed to exist (fail-closed: a same-name file is reported, never silently treated as a move). Tests inject a set, so nothing is seeded on disk.
- **D2 — a move is exempt by row.** A changed file named like a Components-table row at a different path is a clone only when that row's path exists; when the row's path is gone it is a move and is not reported in `new_components` (ARCH-VERIFY-30 (a)).
- **D3 — one near-duplicate rule.** The overlap test at `scripts/reuse-check.mjs:295-302` moves into one helper used by both `near_duplicates` (`--all`) and `duplicates[]` (every mode).
- **D4 — seeded cases are inline strings.** No file is added under `scripts/fixtures/reuse/`; a CLI test copies that tree and audits it (`scripts/reuse-check.test.mjs:191-193`).
- **D5 — prose rules get a pinning test.** A new `scripts/skills-reuse.test.mjs` asserts the skill text the plugin rules name in their `check:`, so criteria for units 5 and 6 are proven by a test.

## Scope Steps (executable core)

### Step 1 — reuse-detect-fix (., javascript, normal)
Tooling: implementer · gates code-reviewer · skills test-driven-development · guards secrets-scan
Depends on: none
The reuse-check fix alone: no new field, no schema change (`schema` stays 3 in this unit).
- [ ] 1.1 [regression tests first] In `scripts/reuse-check.test.mjs`, with inline files and an injected `exists`, add tests: (i) `src/components/marketing/Button.tsx` beside inventoried `Button` (row path exists) → one `new_components` item `{name:"Button", file:"src/components/marketing/Button.tsx"}`, unjustified; (ii) `src/features/x.tsx` exporting `Button` (exported-name path) → reported the same way; (iii) the same two inputs with `exists` false for the row's path (a move) → `new_components` empty; (iv) the file at the inventoried path itself changed → not reported → accept: (i) and (ii) fail on the current code (`scripts/reuse-check.mjs:230,237`), (iii) and (iv) pass after 1.2
- [ ] 1.2 Implement D1 and D2 in `checkReuse` (`scripts/reuse-check.mjs:154-241`): build a name → row-path map from the Components table; on both detection paths report a name inventoried at a different path that exists; pass `exists` from `main()` → accept: 1.1 green
- [ ] 1.3 [regression tests first] Add tests: (v) `components/Fancy/index.tsx` with `export function FancyCard` → named `FancyCard`; `components/Other/index.tsx` with no PascalCase export → named `Other`; a `components/Tile/index.vue` → named `Tile`; the two index files give two items and one justification clears only its own; (vi) `src/components/a/Card.tsx` and `src/components/b/Card.tsx`, neither inventoried → two items (same name, different file); the same file listed twice → one item → accept: (v) and (vi) fail on the current code (one item named `index`; one `Card`)
- [ ] 1.4 Implement index naming (first exported PascalCase identifier, else parent directory) and de-duplication by name and path, on both detection paths (`scripts/reuse-check.mjs:199,229-240`) → accept: 1.3 green
- [ ] 1.5 Run `node --test scripts/*.test.mjs` → accept: exit 0; the clean-fixture assertions are textually unchanged (`r.unjustified === 6` at `scripts/reuse-check.test.mjs:52`, CLI `j.unjustified === 6`); `git status --short scripts/fixtures/reuse` is empty. If an existing inline test changes outcome because its input contains a real same-name clone, stop and report it; do not edit its assertion without naming the rule clause that requires it

### Step 2 — reuse-duplicates (., javascript, normal)
Tooling: implementer · gates code-reviewer · skills test-driven-development · guards secrets-scan
Depends on: reuse-detect-fix
- [ ] 2.1 [tests first] Add tests with an inline DESIGN.md whose Components table has a `props` column: a new `PricingCard` with props `title, price, features` against row `PriceCard` (`title, price, features, cta?`) → `duplicates: ["PriceCard"]`; a same-name clone → `duplicates` names that row; a new component with <2 meaningful props or below 0.8 overlap → no `duplicates` key at all (`"duplicates" in item === false`); a table without a `props` column → same-name matches only; `children`/`className` ignored; a justification leaves `duplicates` intact → accept: tests fail before 2.2
- [ ] 2.2 Extract the overlap rule into one helper (D3) and set `duplicates[]` on each `new_components` item in every mode: the new component's props come from `buildInventory` over the changed code files (`scripts/inventory.mjs:356`), each row's props from the table's `props` cell (names with a trailing `?` stripped); sort the names; omit the key when empty → accept: 2.1 green; the existing `near_duplicates` tests pass unchanged
- [ ] 2.3 Run `node --test scripts/*.test.mjs` → accept: exit 0; clean-fixture counts unchanged; no file added under `scripts/fixtures/reuse/`

### Step 3 — reuse-review-lists (., javascript, high)
Tooling: implementer · gates code-reviewer, security-auditor · skills test-driven-development · guards secrets-scan
Depends on: reuse-duplicates
- [ ] 3.1 [tests first] Table-driven tests in `scripts/reuse-check.test.mjs`: `html_sinks` lists `{value, file, line}` for each of `dangerouslySetInnerHTML` (tsx), `v-html` (vue), `{@html` (svelte), `.innerHTML =`, `.outerHTML =`, `insertAdjacentHTML(`; `dynamic_render` lists each `<component :is=…>`, `<component v-bind:is=…>`, `<svelte:component`, `resolveDynamicComponent(`, and `import(x)` with a non-literal argument, and does not list `import("./a")` or `import('./a')`; negatives: the sink name inside a string literal and inside a `//`, `/* */` or `<!-- -->` comment is not listed; a token file, `DESIGN.md`, a `*.json` file and `docs/design/**` are not scanned → accept: tests fail before 3.2
- [ ] 3.2 Implement both scans in the per-file loop next to the literal scans (`scripts/reuse-check.mjs:243-259`), comment- and string-aware by regex only; `html_sinks` and `dynamic_render` are present (possibly empty) in every mode → accept: 3.1 green; no new import outside Node builtins and the existing local modules
- [ ] 3.3 [anti-gaming tests first] With a justifications object keyed by the sink's value, by its file and by `name`: both lists are deep-equal to the run without justifications; no item has a `justified` or `reason` key; `unjustified` and the CLI exit code are the same with and without the sinks present (CLI test in a tmp repo: only a sink → exit 0); default mode still has none of the `--all` keys → accept: tests pass with 3.2 in place and fail if either list is added to the counted keys (`scripts/reuse-check.mjs:314-326`)
- [ ] 3.4 Set `schema: 4` (`scripts/reuse-check.mjs:165`) and update the four `schema` assertions in `scripts/reuse-check.test.mjs` (`:54,202,227,573`) to 4; leave `scripts/fixtures/reuse/reuse.sample3.json` and the schema-3 compatibility tests in other files as they are → accept: `node --test scripts/*.test.mjs` exit 0; clean fixture gives `html_sinks: []`, `dynamic_render: []` and the same counts as before

### Step 4 — review-html-lists (., javascript, high)
Tooling: implementer · gates code-reviewer, security-auditor · skills test-driven-development · guards secrets-scan
Depends on: reuse-review-lists
- [ ] 4.1 [tests first] In `scripts/review-html.test.mjs`: a reuse.json with both lists renders one `Needs human review` heading with each item's value and `file:line`; no such item's `<li>` contains `justified`, `unjustified` or `conforming`, even when the JSON item carries `justified: true`; a hostile `value`/`file` (`<script>`, quotes) is escaped; a PASS run with non-empty `html_sinks` shows `PASS` plus a warning line and stays PASS; a PASS run with only `dynamic_render` shows no warning; a `new_components` item's `duplicates` is rendered; a reuse.json with neither key (schema 3, schema 1) renders no such heading and the existing tests pass unchanged → accept: new tests fail before 4.2
- [ ] 4.2 Render the block in `reuseSection` (`scripts/review-html.mjs:62-93`) from `html_sinks` and `dynamic_render`, every field through `esc`, with no state label; render nothing when both keys are absent → accept: review-block, hostile-value and absent-key tests green
- [ ] 4.3 Add the warning line beside the verdict (`scripts/review-html.mjs:131,149`) when `html_sinks` is non-empty; leave `passes()` (`:116-123`) untouched → accept: PASS-with-warning test green; `git diff` shows no change inside `passes`
- [ ] 4.4 Confirm `duplicates` on `new_components` renders (`:86` already prints it) and pin it with the 4.1 test → accept: test green
- [ ] 4.5 Run `node --test scripts/*.test.mjs` → accept: exit 0

### Step 5 — reuse-ladder-registry (., markdown + test, normal)
Tooling: implementer · gates code-reviewer · skills test-driven-development · guards secrets-scan
Depends on: reuse-review-lists
- [ ] 5.1 [test first] New `scripts/skills-reuse.test.mjs` (Node builtins only): create SKILL.md `## Reuse first` names the six steps in order (reuse as is; add a variant; add a slot or children; compose existing components; render from an existing kind list, field schema or column definition through a registry; only then create), the ladder block is at most 12 lines, says composition of pages and layouts, type, colour and motion stay free for design intent, prefers children/slots and a small closed set of variants over boolean flags, and contains no platform name (React, Vue, Svelte, Tailwind, Expo); `registry.md` is linked from SKILL.md exactly once and that line is inside the ladder; optimise SKILL.md has one sentence naming the order and linking or naming registry.md; registry.md states each MUST of ARCH-PLUGIN-46 (render from an existing kind list/field schema/column definition; one closed map from kind to an explicitly imported, inventoried component; typed so a missing kind fails typecheck under TypeScript; unknown kind → defined fallback, never a name-based import or lookup; one shared prop contract passed as explicit props or an object built in code; never spread a caller- or data-supplied object; validate at the boundary with the installed schema library; extend an existing registry before adding a second dispatch; a registry file counts as a component and its `dynamic_render` sites are reported); `ls skills` and `ls agents` unchanged → accept: test fails before 5.2-5.4
- [ ] 5.2 Add the ladder to `skills/create/SKILL.md` `## Reuse first (before writing anything)` (`:27-37`), platform-neutral, at most 12 lines, linking `references/registry.md` from the registry step only; state that the inventory is read before building. Do not touch `## Loop (max 3 rounds)` or `## Stop condition`; add no stop criterion, prop-surface limit or score → accept: ladder assertions green
- [ ] 5.3 Create `skills/create/references/registry.md` with the ARCH-PLUGIN-46 rules, a short closed-map example with a fallback, and the counter-example (spreading a data object) → accept: registry assertions green
- [ ] 5.4 Add one sentence to `skills/optimise/SKILL.md` Loop step 3 naming the order and pointing at registry.md → accept: optimise assertion green
- [ ] 5.5 Run `node --test scripts/*.test.mjs` → accept: exit 0; `git diff scripts/directions.test.mjs` is empty (both sha256 pins untouched and passing)

### Step 6 — component-security-prose (., markdown + test, high)
Tooling: implementer · gates code-reviewer, security-auditor · skills test-driven-development · guards secrets-scan
Depends on: reuse-ladder-registry
- [ ] 6.1 [test first] Extend `scripts/skills-reuse.test.mjs`: create SKILL.md `## Finish` names `html_sinks` and `dynamic_render`, says they need human review, are never cleared by a justification, do not block the loop, that the scan does not make a component secure, and names `react/no-danger` and `vue/no-v-html`; optimise SKILL.md `## Security smells` names both lists with the same four points and keeps the `target="_blank"` and secrets bullets; `web.md` carries the component security lines (no raw-HTML sink fed by a prop; URL-bearing props scheme-checked where the framework does not; spread only typed pass-through props, never a data object); `mobile.md` carries its equivalents (URL props scheme-checked before `Linking.openURL`/WebView `source`; no prop-fed WebView HTML; typed pass-through spread only); SKILL.md bodies carry no platform-specific security line → accept: fails before 6.2-6.4
- [ ] 6.2 Edit `skills/create/SKILL.md` `## Finish` step 3 (`:84`) to report every `html_sinks` and `dynamic_render` item as needing human review, per 6.1. Do not touch Loop or Stop condition → accept: Finish assertions green
- [ ] 6.3 Edit `skills/optimise/SKILL.md` `## Security smells` (`:42-46`) and the Output line to report both lists from `reuse.json`, per 6.1 → accept: optimise assertions green
- [ ] 6.4 Add a `## Component security` section to `skills/create/references/web.md` and `mobile.md` → accept: reference assertions green
- [ ] 6.5 Run `node --test scripts/*.test.mjs` → accept: exit 0; `git diff scripts/directions.test.mjs` is empty

### Step 7 — reuse-docs (., markdown, normal)
Tooling: implementer · gates docs-curator · guards secrets-scan
Depends on: review-html-lists, component-security-prose
- [ ] 7.1 `README.md` Reuse rule (`:30-32`) gains the extend-before-new order, the clone check, and the "needs human review" lists (reported, never blocking, never cleared by a justification, not proof a component is secure); `README.md:44`, `skills/design-system/SKILL.md:56` and `evals/design-system/graders/criteria.md:15` say schema 4 → accept: `grep -rn "schema 3" README.md skills evals` is empty; README names `html_sinks` and `dynamic_render`
- [ ] 7.2 [CHANGELOG, last] One new `## [Unreleased]` bullet for this feature (reuse-check clone fixes, `duplicates`, the two review lists, schema 4, review.html block, the ladder and registry reference) with a rollback note → accept: exactly one bullet mentions `html_sinks`
- [ ] 7.3 Run `node --test scripts/*.test.mjs` → accept: exit 0

### Not a unit — routed to /sync-docs --all ui-robustness-security-bar (then /architect --update)
- [ ] 8.1 Re-verify ARCH-VERIFY-30, -31, -05, ARCH-PLUGIN-44, -45, -46, -24 and ARCH-DIRECTIONS-16 against the shipped lines, refresh cites and `verified_at`, update the human `verify.md`/`plugin.md` → accept: the `--update` report shows the eight ids HOLDS, none VIOLATED

## Sequencing
1 → 2 → 3 edit one file in order (the fix first so `duplicates` and the lists build on correct item identity; the schema bump lands with the new top-level keys). 4 consumes the keys from 3. 5 then 6 edit `skills/create/SKILL.md` in order. 7 last, when the behaviour it describes exists.

## Verification background
- Same-name clone and index collapse: `scripts/reuse-check.mjs:199,230-232`; exported-name path drops inventoried names: `:237`.
- Near-duplicate rule: `scripts/reuse-check.mjs:295-302`; counted keys: `:314-326`; schema: `:165`; CLI file listing and exit code: `:447-484`.
- `review.html` reuse block and verdict: `scripts/review-html.mjs:62-93,116-123,131,149`; `duplicates` already printed at `:86`.
- Pins: `scripts/directions.test.mjs:992-999` hash `## Loop (max 3 rounds)` and `## Stop condition` of `skills/create/SKILL.md` (`:39-70`); `:1000-1001` pin the `skills` and `agents` listings.
- Fixture audit copy: `scripts/reuse-check.test.mjs:191-193`. Clean counts: `:52`, CLI `:223-229`.
- Rules: `docs/architecture/verify.rules.md:15,40,41`; `docs/architecture/plugin.rules.md:34,54-56`; `docs/architecture/directions.rules.md:26`.
- CONSUMERS: `reuse.json` → `scripts/review-html.mjs:29-38,62-93,116-123` (unit 4); `scripts/design-doc.mjs:140-151` (reads `ratios` only, no schema check — no change); `scripts/directions.mjs:636-650` (reads audit list keys, no schema check — no change); prose naming the schema: `README.md:44`, `skills/design-system/SKILL.md:56`, `evals/design-system/graders/criteria.md:15` (unit 7). `checkReuse` export → `scripts/reuse-check.test.mjs` only.

## Risk & rollback
- More `new_components` findings on real projects (clones that used to pass) raise 3-round cap hits; each is cleared by a one-line justification or by reusing the inventoried component. Intended.
- Regex sink scan can miss or over-report; the lists are report-only and the skill text says the scan is not proof of safety.
- Rollback: revert the merge. No persisted data changes.

## Out of scope
Prop-surface limits, DOM-spread and URL-prop script checks, inventory schema changes, page-duplication detection, runtime keyboard/focus checks, `evals/create/**` changes, the `modern-web-guidance` dependency hygiene fix, and anything in `docs/ideas/create-craft-ceiling.md`.
