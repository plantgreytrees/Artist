---
slug: create-craft-ceiling
status: pursue-with-changes
verdict: pursue-with-changes
confidence: medium
depth: standard
isolation: isolated
created: 2026-11-04
updated: 2026-11-04
related: [docs/ideas/artist-ui-plugin.md, docs/ideas/design-directions.md, docs/ideas/design-doc-uniformity.md, docs/architecture/plugin.rules.md, docs/architecture/verify.rules.md, docs/architecture/directions.rules.md]
touches: [evals/create/**, skills/create/SKILL.md, skills/create/references/rubric.md, skills/create/references/craft.md (new), skills/create/references/web.md, skills/create/references/mobile.md, agents/design-critic.md, scripts/verify.mjs, scripts/verify.test.mjs, scripts/review-html.mjs, scripts/review-html.test.mjs, README.md, CHANGELOG.md, docs/architecture/plugin.rules.md, docs/architecture/plugin.md, docs/architecture/verify.rules.md, docs/architecture/verify.md]
---

# Idea: Raise the ceiling of `create` output (distinctive, polished, reusable) without loosening its gates

## Proposal (neutral restatement)
**Problem.** `create` reliably yields UI that is competent within the design
system, but not demonstrably exceptional, and the components it writes are not
packaged as reusable units. Observed mechanisms:
1. The loop stops once every rubric score is ≥4 (`skills/create/SKILL.md:61-69`,
   ARCH-PLUGIN-24 `docs/architecture/plugin.rules.md:34`); a 5 ("memorable,
   authored", `skills/create/references/rubric.md:25-28`) is never pursued.
2. Directions vary tokens only; `base` is "only Spacing and Component tokens,
   never markup or layout" (`skills/create/references/directions.md:148`,
   ARCH-DIRECTIONS-05 `docs/architecture/directions.rules.md:15`), so composition
   is never explored.
3. The critic sees one light-mode full-page screenshot per width
   (`scripts/verify.mjs:263-270`; no `emulateMedia`, hover or focus capture), yet
   the rubric awards Colour 5 for "strong in light and dark" (`rubric.md:23`) and
   Accessibility 4 for "focus is visible" (`rubric.md:37`).
4. Platform guidance is technical only (`skills/create/references/web.md`, 34
   lines); there is no composition, layout-primitive, type-pairing or
   interaction craft guidance.
5. Evals test process only (`evals/create/graders/criteria.md`); nothing measures
   output quality.
6. Created components land only as inventory proposals (`SKILL.md:37`,
   ARCH-PLUGIN-14 `plugin.rules.md:24`); no variants × states × themes specimen.

Who hits it: the maintainer, every `create` run. Frequency: UNPROVEN beyond one
pre-Artist spike ("decent results", wants "great", `docs/ideas/artist-ui-plugin.md:219-223`).
**Claimed benefit.** UI that is distinctive and polished yet still system-conforming
and gate-passing; components reusable across pages.
**Who benefits.** Users of `create` on web and mobile projects.
**Done (falsifiable).** On a fixed set of create prompts, a blinded, order-swapped
pairwise judge, validated against the owner's blind choices, prefers the new
output over current `create` output in a stated majority, while every existing
gate (axe, CWV, reuse-check, rubric ≥4) still passes.

## Verdict
**PURSUE-WITH-CHANGES** (medium), as a **smallest slice only**: baseline and
quality eval first, then make the unobservable rubric anchors observable (dark and
focus captures), fix the Motion-evidence rule contradiction, then a measured,
stack-neutral craft pack. Defer best-of-N layouts, a layout axis for directions,
and component specimens (a separate `design-system` idea). As pitched (one bundle
that raises the bar, adds a layout axis and specimens) it strains ARCH-PLUGIN-11,
12, 14, 37 and ARCH-DIRECTIONS-05/06 and rests on a weak judge. **Most likely to
flip it:** existing `.artist` runs in the owner's projects (Gleam, Loost-Gallery)
already show Distinctiveness at 5, or the owner is satisfied with current output;
then DEFER, keeping only the capture and Motion-rule fix.

| criterion | score 1–5 | evidence |
|---|---|---|
| value (problem is real and frequent) | 3 | real evidence gap (`rubric.md:23,37` vs `verify.mjs:270`); "exceptional" demand rests on one pre-Artist spike (`artist-ui-plugin.md:219-223`) |
| system fit (aligns with architecture + direction) | 3 | bundle scores 2 (strains ARCH-PLUGIN-11/12/14/37, DIRECTIONS-05/06); the slice scores 4 |
| cost (build + maintain) — 5 = cheap | 3 | slice: one new reference file, capture change with a schema bump, one eval; bundle touches 15+ files |
| risk (blast radius, failure modes) — 5 = low | 3 | cap exhaustion, critic Goodhart drift, `[data-theme]` sites ignoring `emulateMedia` |
| reversibility — 5 = trivially undone | 4 | prompt pack and eval trivially reversible; report.json schema bump less so |
| evidence strength (research + repo proof) | 2 | repo claims verified; no measurement of current `create` quality; research is preprint-heavy and partly non-web-UI |

## Overlap & prior work
- **Extends** `docs/ideas/design-directions.md` (shipped, token-delta directions,
  one ambitious school) and `docs/ideas/artist-ui-plugin.md` (shipped loop).
- **Not a duplicate; no rejected idea resurrected.** Searched: `docs/ideas/*.md`
  (3 docs, all `architected`), `docs/plans/TRACKER.md` (all rows COMPLETE, nothing
  in flight), plan memory for `artist-ui-plugin`, `design-doc-uniformity`,
  `design-directions` (only decision records restating the loop stop rule and
  ratio policy), `CHANGELOG.md [Unreleased]`, README skills table,
  `arch-check.mjs governs` → `plugin.rules.md`, `verify.rules.md`.
- **Conflicts if bundled:** ARCH-PLUGIN-11 (critic brief contents), -12 (fixed
  8-dimension rubric), -14 (only `design-system` writes DESIGN.md), -37 (only
  `design-doc.mjs` writes `design-system.html`), ARCH-DIRECTIONS-05/06,
  ARCH-PLUGIN-40 (no blended or gating scores).

## System fit (whole project)
- **Contract ripple:** report.json `screenshots{<width>: <file>}` (ARCH-VERIFY-02,
  `verify.rules.md:12`) has no slot for a theme or state → schema bump; consumers
  `review-html.mjs`, `create` SKILL, critic brief.
- **Data layer:** N/A(no database).
- **Config & flags:** new verify flag(s) for scheme and state captures.
- **Security:** unchanged while captures stay loopback-only (ARCH-VERIFY-04);
  page text stays untrusted (ARCH-PLUGIN-17).
- **Tests:** `verify.test.mjs`, `review-html.test.mjs`; new pairwise quality eval
  under `evals/create/`.
- **Observability:** `rounds.json` / `review.html` must show the new captures.
- **UI:** `review.html` slider and per-round view.
- **Docs:** README, `plugin.md`, `verify.md`, CHANGELOG, rule amendments.
- **Second order:** each extra capture multiplies images in the critic brief (3 →
  6+ per round, up to 3 rounds) and axe runs; CWV already runs 3× (ARCH-VERIFY-14).
  Stricter criteria raise 3-round cap hits. Dark capture via `emulateMedia` misses
  sites that switch theme with `[data-theme]` (the plugin's own `web.md:89`
  pattern), so an attribute toggle is also required. Focus capture is flaky with
  portals or modals. A Vue/Nuxt gap already exists in `web.md` (`CHANGELOG.md:6`
  supports Vue); a React-worded craft pack would repeat it.

## Research
- Anthropic `frontend-design` skill: anti-default guidance (avoid Inter and purple
  gradients, commit to a direction); official text unverified, third-party only.
  Generic without a brief, can conflict with an existing design system.
  https://wmedia.es/en/tips/claude-code-frontend-design-skill ·
  https://findskill.ai/blog/claude-frontend-design-skill/
- Homogenisation: https://arxiv.org/abs/2603.13036 · https://arxiv.org/pdf/2607.22928 ·
  prompting and parameters shift concept diversity only to a limited extent:
  https://codesign.berkeley.edu/papers/ma-llmdiverse-JCISE (general design, not UI).
- VLM critics trail human designers: https://arxiv.org/abs/2407.08850 (UICrit) ·
  https://arxiv.org/pdf/2412.16829 · https://arxiv.org/pdf/2606.05697 (PerceptUI;
  metric definition UNPROVEN).
- Critic-in-the-loop beats a single pass for frontend code but costs rounds:
  https://arxiv.org/pdf/2604.05839. Best-of-N matching self-refine is shown on
  icon design only, not web UI (UNPROVEN transfer).
- Judging: pairwise helps when scales are coarse (3–5 points) or calibration is
  unknown, ~3× cost; both modes have position bias, so swap order:
  https://arxiv.org/pdf/2604.11581 · https://arxiv.org/abs/2602.02219.
- State capture: Playwright `hover()`/`focus()` element screenshots and
  `emulateMedia({colorScheme})` (community guides, e.g.
  https://smithery.ai/skills/the-answerai/playwright-visual-testing).
- Layout primitives without breakpoints: https://every-layout.dev/layouts.
- Modern CSS (scroll-driven animation, view transitions): baseline status
  disputed across sources, UNPROVEN; use `@supports` progressive enhancement.

**Approaches:** (A) craft reference pack; (B) stronger evaluation signal
(dark/focus captures, pairwise quality eval); (C) best-of-N layouts; (D) component
specimens; (E) baseline first. **Fits this repo:** E, then B (captures only), then
A. C needs a validated judge; D belongs to `design-system`.

## Critique
- **Steelman** — The rubric already asks for evidence the critic cannot see (dark
  contrast, visible focus; `rubric.md:23,37`), so today's ≥4 gate partly passes on
  inferred scores. ARCH-PLUGIN-28 (`plugin.rules.md:38`) says the critic judges
  Motion "from code and DESIGN.md", but ARCH-PLUGIN-11 (`:21`) and
  `agents/design-critic.md:9-12` give it no code: a real contradiction. `web.md`
  has no craft guidance. Each of these is cheap to fix and fits existing patterns.
- **Strongest case against** — Nobody has measured the quality of Artist's own
  output. The only datum predates the loop. Raising the bar on a VLM judge that
  trails human designers invites Goodhart drift and cap exhaustion.
- **Hidden assumptions** — (1) Distinctiveness scores cluster at 4: read existing
  `rounds.json`. (2) A craft pack changes output: 5-prompt A/B, blinded, pairwise.
  (3) A pairwise judge agrees with the owner: owner blind-ranks ~10 pairs.
  (4) Dark/focus captures fit the schema: they do not; needs a bump. (5) Ambitious
  output still passes contrast and LCP: compare gate pass rate before and after.
- **Failure modes** — cap exhaustion; novelty rewarded over quality; `[data-theme]`
  false negatives on `emulateMedia`; flaky focus capture; craft prose decaying into
  the same "anti-default" sameness.
- **Kill criteria** — existing runs show Distinctiveness regularly 5 or the owner
  accepts current output (abandon "drive to 5"); craft pack wins <60% of blinded,
  order-swapped pairs over 10+ prompts (drop it); judge–owner agreement <~70%
  (never gate on pairwise); cap-hit rate or verify runtime more than doubles
  (revert captures).
- **Cheaper alternatives** — do nothing beyond the baseline (E); smallest slice
  below.

## Disputed
None. Every critic claim was checked: repo claims verified by the critic at their
lines, and root re-verified the two novel ones (ARCH-PLUGIN-28 vs -11
contradiction at `plugin.rules.md:38,21`; single light capture per width at
`verify.mjs:263-270`). The critic's claim that real `.artist` run folders exist in
Gleam and Loost-Gallery is unverified (outside this repo; a search was not
completed).

## Recommendations
1. **Prove the problem (days, no code).** Tabulate rubric scores from existing
   `rounds.json` in Gleam and Loost-Gallery; get the owner's blind judgement on 5
   outputs. This is the flip fact.
2. **Quality eval before any behaviour change.** Blinded, order-swapped pairwise
   eval against frozen current outputs, validated against the owner's blind picks.
   An eval, never a stop gate or blended score (ARCH-PLUGIN-40).
3. **Make anchors observable.** One dark-scheme capture per width (`emulateMedia`
   plus a `[data-theme]` toggle) and a focused-element crop of the primary
   action; report.json schema bump, tests, `review-html.mjs` update. Watch the
   critic image budget.
4. **Fix the Motion contradiction.** Amend ARCH-PLUGIN-28 or give the critic a
   bounded motion excerpt without the builder's reasoning.
5. **Craft pack (`skills/create/references/craft.md`).** Stack-neutral (web,
   Vue/Nuxt, mobile): layout primitives, type pairing, composition, interaction
   details. A/B against the baseline; keep only if it clears 60%.
6. **Cut for now:** the layout axis for directions, best-of-N, the "Distinctiveness
   stretch" criterion (duplicates `rubric.md:25-28`), and component specimens
   (own idea under `design-system`).

## Open questions
- Is the owner's current `create` output satisfying, or is "great" still unmet
  after the loop and directions? (UNANSWERED; decides DEFER vs proceed.)
- Should component specimens be proposed as a separate `design-system` idea?
  (Assumed yes.)
- Are the Gleam and Loost-Gallery `.artist/runs` folders available to read?
  (UNANSWERED.)

## Next step
`/architect create-craft-ceiling` — scope to recommendations 2–5, with recommendation
1 as a precondition spike. Reopen the deferred parts (best-of-N, layout axis,
specimens) only after the eval shows the judge agrees with the owner at ≥~70%.
