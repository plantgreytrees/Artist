# Changelog

## [Unreleased]

- Plugin dependency on Google Chrome's `modern-web-guidance@googlechrome` (`^1.0`) for current web UI/UX best practices; the marketplace allowlists `googlechrome` via `allowCrossMarketplaceDependenciesOn`. Users add the `GoogleChrome/modern-web-guidance` marketplace before installing Artist. Rollback: revert the merge.
- Design depth and white-label theming: format-2 `DESIGN.md` with a generated component, layout, schema and package inventory, semantic tokens and per-brand light/dark themes; a platform consistency audit (`docs/design/consistency.md`); motion enforcement (motion tokens and reduced-motion fallbacks) in `create` and `optimise`; a variables-first tier (optional `## Component tokens` aliasing semantic tokens, Tailwind v4 CSS-first only); an append-only `## Decisions` table; a deterministic, script-free `docs/design/design-system.html` from `scripts/design-doc.mjs`; and per-category uniformity ratios `{conforming, justified, unjustified, total}` in `reuse.json` schema 3 with no total score. Rollback: revert the merges; Component tokens and Decisions are optional sections, and the schema-3 ratio keys appear only with `reuse-check.mjs --all`.
- Vue and Nuxt support in `inventory.mjs` and `reuse-check.mjs --all`: `.vue` components with their props, variants, tokens, usage and deprecation; Nuxt auto-import names, layouts and their page routes; and capability tags for Vue packages (Pinia, Nuxt UI, Vuetify, PrimeVue, vue-echarts, VeeValidate and others).
- Design directions: opt-in `create --directions [n]` names the project's current design concept with evidence, writes 3–5 contrasting directions from ten fixed schools (at least one ambitious), and renders an offline, CSP-locked `directions.html` (`scripts/directions.mjs`, bundled OFL fonts) with final-result, specimen and pick & mix views, WCAG contrast badges and an impact list; the pasted pick resolves to `pick.json`, whose token diff `design-system` applies once to the current theme. Fonts travel as `font.family.body`/`font.family.heading` tokens, so `pick.json` carries the fonts the page previews, and a direction's value must match its token's kind and axis (a font family never replaces a type size). `create` without the flag is unchanged and no existing artefact schema changed. Rollback: revert the merges.
- Isolated critic wiring in `create`: `scripts/critic-prep.mjs` stages the rubric at `.artist/rubric.md` so the `design-critic` reads it inside the project, a preflight warns when craftsman would block the critic (allowlist missing, no `craftsman.config.json` at the git root, unreadable config), the dispatch is attempted once in every round, and each round that was not isolated records an `isolationReason` that `review.html` shows. The critic replies `UNREADABLE: <path>` for an input it cannot read, and the README says where the allowlist and a unit's `scope.read` entries belong. Rollback: revert the merge; `isolationReason` is optional; older `rounds.json` files that omit `isolated` now show NOT ISOLATED, and files with `isolated: true` render unchanged.

## [0.1.0] - 2026-10-25

First release of artist, a Claude Code plugin that designs, builds, measures and refines UI until it meets a scored quality bar.

### Added
- `design-system` skill (`init | audit`): the only writer of `docs/design/DESIGN.md`, with the colour scheme (light and dark), type scale, spacing, motion, and inventories of components, layouts and every installed package.
- `create` skill: reuses existing components, layouts, colours and installed npm packages first, then refines for up to 3 rounds. Each round runs `verify.mjs` and `reuse-check.mjs`, then an isolated read-only `design-critic` scores 8 rubric dimensions. The loop stops when every score is at least 4, axe serious and critical issues are 0, LCP is at most 2.5 s, CLS is at most 0.1, CWV is stable, and nothing new is unjustified.
- `verify` and `optimise` skills: measure a page, and fix measured performance and accessibility failures plus UI-level security smells.
- `scripts/verify.mjs`: screenshots at 375, 768 and 1280 px, axe-core at every width, median LCP/CLS over 3 loads. Only loopback URLs are measured, and redirects off loopback are blocked. Exit 0/1/2, writing `report.json` under `.artist/runs/`.
- `scripts/reuse-check.mjs`: flags new components, layouts, raw colours and dependencies missing from `DESIGN.md`, including packages that duplicate an installed one's capability.
- `scripts/review-html.mjs`: an offline `review.html` with a before/after slider, rubric per round, axe, CWV, the token diff and reuse findings.
- Bundled, version-pinned MCP servers for diagnosis: Playwright (0.0.83) and Chrome DevTools (1.12.0, usage statistics off).
- Eval cases for each skill (`claude plugin eval .`) and pinned opt-in snippets for Next DevTools, Expo, Flowbite, GSAP, shadcn, 21st and UI/UX Pro.

### Rollback
Uninstall the plugin (`/plugin uninstall artist`), or revert the release merge on `main`. The plugin has no hooks and writes only `.artist/runs/` and, through `design-system`, `docs/design/DESIGN.md` in your project.
