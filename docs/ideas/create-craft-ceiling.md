---
slug: create-craft-ceiling
status: pursue-with-changes
verdict: pursue-with-changes
confidence: high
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
**PURSUE-WITH-CHANGES** (high for the direction and sequencing; the craft pack's
effect size stays UNPROVEN and is gated behind a measurement). Do the **smallest
slice only**: first find out why most critic rounds run NOT ISOLATED, then a
quality eval, then make the unobservable rubric anchors observable (dark and
focus captures), fix the Motion-evidence rule contradiction, then a measured,
stack-neutral craft pack. Defer best-of-N layouts, a layout axis for directions,
a "drive to 5" criterion, and component specimens (a separate `design-system`
idea). As pitched (one bundle) it strains ARCH-PLUGIN-11, 12, 14, 37 and
ARCH-DIRECTIONS-05/06 and rests on a weak judge.

The earlier flip condition was tested on 2026-11-04 and did **not** fire: across
9 recorded rounds in Gleam and Loost-Gallery, Distinctiveness never reached 5
(see Run-data evidence), and the owner names the gap as generic/templated output,
thin motion and non-reusable components. **Fact most likely to flip it now:** the
quality eval showing the pairwise judge agrees with the owner on under ~70% of
blind pairs (then no craft or capture change can be validated; stop at the
isolation fix and the capture/Motion-rule fixes).

| criterion | score 1–5 | evidence |
|---|---|---|
| value (problem is real and frequent) | 4 | 9 rounds in 2 projects: Distinctiveness max 4 (web) / 3 (mobile), never 5; Loost never met the stop condition; owner confirms generic output, thin motion, non-reusable components; rubric/capture gap (`rubric.md:23,37` vs `verify.mjs:270`) |
| system fit (aligns with architecture + direction) | 4 | the slice fits: extra dark/focus screenshots are still "screenshots" under ARCH-PLUGIN-11, only ARCH-VERIFY-02 needs a schema amendment; the bundle scores 2 (strains ARCH-PLUGIN-11/12/14/37, DIRECTIONS-05/06) |
| cost (build + maintain) — 5 = cheap | 3 | slice: one new reference file, capture change with a schema bump, one eval; bundle touches 15+ files |
| risk (blast radius, failure modes) — 5 = low | 3 | cap exhaustion, critic Goodhart drift, `[data-theme]` sites ignoring `emulateMedia` |
| reversibility — 5 = trivially undone | 4 | prompt pack and eval trivially reversible; report.json schema bump less so |
| evidence strength (research + repo proof) | 4 | repo claims verified twice (critic and root); real run data read; official `frontend-design` text read; remaining UNPROVEN: judge–owner agreement, craft-pack effect size, why rounds run NOT ISOLATED |

## Run-data evidence (read 2026-11-04, scores only, with the owner's permission)
Rubric scores per round (Hier/Type/Space/Colour/Distinct/Resp/A11y/Motion):

| sequence | round | scores | isolated |
|---|---|---|---|
| Gleam `.artist/overview-home` | 1 | 3/3/3/3/3/3/3/3 | no |
| Gleam `ui_marketing/.artist` | 1 | 3/4/3/4/4/4/4/4 | no |
| | 2 | 4/4/4/4/4/3/4/4 | no |
| | 3 | 4/4/4/4/4/4/4/4 (stop met) | no |
| Gleam `ui_marketing/.artist/polish` | 1 | 4/4/4/4/4/4/4/4 (stop met) | no |
| Loost-Gallery `rounds-review-tags-first-stage` | 1 | 4/3/3/4/3/3/3/3 | yes |
| Loost-Gallery `rounds-tag-surfaces-polish` | 1 | 3/3/2/3/3/3/3/4 | yes |
| | 2 | 4/4/3/4/3/4/3/4 | no |
| | 3 | 3/4/3/4/3/3/3/3 (cap, unmet) | yes |

What it shows (n = 9 rounds, 2 projects; small, treat as indicative):
- **Distinctiveness never reaches 5** (mean 3.4): 4 on web in 5 of 6 rounds, 3 in
  every mobile (Loost) round. The "ceiling at 4" is real on web; on mobile the
  problem is not the ceiling but never reaching 4.
- **The loop does not converge on mobile**: Loost's polish run regressed from
  round 2 to round 3 and hit the 3-round cap with Spacing, Distinctiveness,
  Accessibility, Responsiveness and Motion all at 3. Refinement is not monotonic
  (also Gleam round 2 Responsiveness 4 → 3).
- **6 of 9 rounds were NOT ISOLATED**, so most scores are self-graded by the
  builder, and the web "all 4s" plateaus are exactly what a self-grader produces.
  Both projects' `craftsman.config.json` already list `artist:design-critic` in
  `execution.builtinAgents` (Gleam `:168`, Loost-Gallery `:16`), so the allowlist
  is not the cause; the cause is UNPROVEN.
- **Mobile runs are `manual-screenshots` mode** (`runs/20261101T2040Z/report.json`:
  axe and CWV "not measured"), 4 hand-taken captures including a `focus.png`: the
  owner already works around the missing state capture by hand.
- Motion scored 3–4 on every round while being judged "from code and DESIGN.md",
  the contradiction found at `plugin.rules.md:38` vs `:21`.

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
- Anthropic `frontend-design` skill, **official text read**
  (https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md):
  a two-pass process (a compact token plan checked against the brief for generic
  defaults, then build), self-critique with screenshots, a list of "AI tells"
  (identical rounded cards, eyebrow labels, cream-and-terracotta), "spend boldness
  in one place", motion limited to one deliberate moment, a floor of responsive
  layout, visible focus and reduced motion. It does **not** cover dark mode or
  visual specs for hover/loading/disabled states, and has no design system. So
  a craft pack would partly duplicate it and must not contradict it: its
  "one deliberate moment" motion rule conflicts with the ambitious schools in
  `directions.md:114-129`, and a pack should add only what it lacks (layout
  primitives, state coverage, type pairing, system conformance).
- Homogenisation: https://arxiv.org/abs/2603.13036 (abstract read: the remedy it
  proposes is "productive friction", i.e. a human choosing against defaults, not
  a prompt; whether it tests prompting or exemplars is not stated in the
  abstract, UNPROVEN) · https://arxiv.org/pdf/2607.22928 · prompting and
  parameters shift concept diversity only to a limited extent:
  https://codesign.berkeley.edu/papers/ma-llmdiverse-JCISE (general design, not UI).
  Net: this supports the shipped directions-and-pick flow (human choice) more than
  a craft prompt pack, so the pack is the weakest-evidenced part of the slice.
- VLM critics trail human designers: https://arxiv.org/abs/2407.08850 (UICrit) ·
  https://arxiv.org/pdf/2412.16829 · https://arxiv.org/pdf/2606.05697 (PerceptUI;
  metric definition UNPROVEN).
- Critic-in-the-loop beats a single pass for frontend code (abstract read: up to
  17.8% over three refinement cycles on WebDev Arena requests, metric undefined,
  baseline is a single pass, no best-of-N): https://arxiv.org/abs/2604.05839. This
  matches `create`'s 3-round cap but the Loost regression shows rounds are not
  monotonic in practice. Best-of-N matching self-refine is shown on icon design
  only, not web UI (UNPROVEN transfer).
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
- **Strongest case against** — Artist's own scores are mostly self-graded (6 of 9
  rounds NOT ISOLATED), so the evidence of a ceiling is itself produced by the
  weak judge. Raising the bar on a VLM judge that trails human designers invites
  Goodhart drift and cap exhaustion.
- **Hidden assumptions** — (1) Distinctiveness scores cluster at 4: TESTED, true on
  web, 3 on mobile, never 5 (n = 9; caveat: self-graded). (2) A craft pack changes output: 5-prompt A/B, blinded, pairwise.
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
- **Critic: "the evidence for the problem is thin; nobody has judged Artist's own
  output."** Softened, with counter-evidence: the run data above (9 rounds,
  Distinctiveness never 5, Loost never meets the stop condition) plus the owner's
  stated gaps. The critic could not read those folders; root did, with permission.
  Caveat kept: n = 9 in 2 projects, and 6 rounds are self-graded.
- **Critic: "Distinctiveness regularly reaching 5 would flip it to DEFER."** Tested
  and not met (max 4).
- Otherwise none: the critic's repo claims were verified by it at their lines, and
  root re-verified the two novel ones (ARCH-PLUGIN-28 vs -11 at
  `plugin.rules.md:38,21`; one light capture per width at `verify.mjs:263-270`,
  and no `emulateMedia`/`colorScheme` anywhere in `scripts/*.mjs`).

## Recommendations
0. **Diagnose NOT ISOLATED first** (`/investigate`, no code until understood).
   6 of 9 rounds were self-graded although both projects allowlist the critic.
   Every score in this doc, and every later eval, is only as good as the judge.
1. **Quality eval before any behaviour change.** A blinded, order-swapped pairwise
   eval against frozen current outputs, with ~10 pairs blind-ranked by the owner
   to measure judge agreement (go/no-go at ~70%). An eval, never a stop gate or
   blended score (ARCH-PLUGIN-40). Seed it from the Gleam and Loost-Gallery runs.
2. **Make anchors observable.** One dark-scheme capture per width (`emulateMedia`
   plus a `[data-theme]` toggle) and a focused-element crop of the primary
   action; report.json schema bump (ARCH-VERIFY-02), tests, `review-html.mjs`
   update. Watch the critic image budget (3 → 6+ per round). Mobile's manual mode
   must be able to supply the same captures (Loost already hand-takes `focus.png`).
3. **Fix the Motion contradiction.** Amend ARCH-PLUGIN-28 or give the critic a
   bounded motion excerpt without the builder's reasoning.
4. **Craft pack (`skills/create/references/craft.md`), gated.** Stack-neutral (web,
   Vue/Nuxt, mobile): layout primitives, type pairing, composition, state
   coverage, interaction detail. Add only what the official `frontend-design`
   text lacks, and reconcile its one-motion-moment rule with the ambitious
   schools. Keep only if it clears 60% of blinded pairs over 10+ prompts.
5. **Cut for now:** the layout axis for directions, best-of-N, a drive-to-5
   criterion (duplicates `rubric.md:25-28`, and mobile has not reached 4), and
   component specimens (own `design-system` idea; the owner named non-reusable
   components as a gap, so propose it next rather than dropping it).

## Open questions
- Where does `create` fall short? → **Looks generic or templated; motion or polish
  is thin; components are not reusable** (owner, 2026-11-04). Applied: confirms the
  problem, keeps the craft pack and Motion fix, promotes component specimens to a
  follow-on idea.
- May the run data in Gleam and Loost be read? → **Yes, those two** (owner,
  2026-11-04). Applied: Run-data evidence above; Podling and Anthracite unread.
- Why do rounds run NOT ISOLATED when the critic is allowlisted? UNANSWERED
  (recommendation 0).
- Does a pairwise judge agree with the owner's taste? UNANSWERED (recommendation 1).

## Next step
`/architect create-craft-ceiling` — scope to recommendations 0–4 in that order,
recommendation 0 being a precondition (`/investigate` NOT ISOLATED rounds). Then a
follow-on `/idea` for component specimens under `design-system`. Reopen the
deferred parts (best-of-N, layout axis, drive-to-5) only after the eval shows the
judge agrees with the owner at ≥~70%.
