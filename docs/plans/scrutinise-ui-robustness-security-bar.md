---
slug: scrutinise-ui-robustness-security-bar
goal: The reuse check no longer hides a raw-HTML sink behind a quote in JSX text, names an index file by its component and not by a leading constant, and the registry reference matches what the check counts
level: feature
parent: ui-robustness-security-bar
children: []
priority: P1
classification: in-scope (fixes to merged units of docs/plans/ui-robustness-security-bar.md; decided ARCH-VERIFY-30, ARCH-PLUGIN-46)
tracker_rows: [scrutinise-ui-robustness-security-bar#scrutinise-fixes]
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

## Follow-ups (not driven by this plan)

- Regex-literal-aware masking: `const re = /'/; el.innerHTML = x; const s = 'a';` hides the sink. Rare in ordinary code.
- `scripts/inventory.mjs:119` `exportedNames` has the same SCREAMING_CASE truncation (it yields both `CARD` and `Card`). Outside this plan's write scope.
- `design-system audit` writes `html_sinks` and `dynamic_render` but `consistency.md` has no heading for them. No rule requires it (ARCH-PLUGIN-45 binds create and optimise only).

## Verification background

CONSUMERS: no contract changes. `reuse.json` keeps schema 4 and its keys; consumers are `scripts/review-html.mjs` (reuseSection), `scripts/design-doc.mjs` (ratios only), `scripts/directions.mjs` (REUSE_KEYS only).

Residual risk named by the scrutineer: file types outside the scanned extensions (`.mdx`, `.astro`), computed spellings (`el["innerHTML"]`), and name-based lookups into an object are not reported; the skills already tell the user the scan can miss a sink.
