---
slug: create-craft-ceiling
status: architected
verdict: pursue-with-changes
confidence: medium
depth: standard
isolation: isolated
created: 2026-11-04
updated: 2026-12-09
related: [docs/ideas/artist-ui-plugin.md, docs/ideas/design-directions.md, docs/ideas/design-doc-uniformity.md, docs/ideas/ui-robustness-security-bar.md, docs/plans/investigate-not-isolated-criti.md, docs/architecture/plugin.rules.md, docs/architecture/verify.rules.md, docs/architecture/directions.rules.md]
touches: [skills/create/SKILL.md, skills/create/references/craft.md (new), skills/create/references/concepts.md (new), skills/create/references/rubric.md, skills/create/references/web.md, skills/create/references/mobile.md, agents/design-critic.md, scripts/verify.mjs, scripts/verify.test.mjs, scripts/review-html.mjs, scripts/review-html.test.mjs, scripts/motion-scan.mjs (new), scripts/motion-scan.test.mjs (new), scripts/reuse-check.mjs, evals/create/**, docs/evals/create-quality/** (new), README.md, CHANGELOG.md, docs/architecture/plugin.rules.md, docs/architecture/plugin.md, docs/architecture/verify.rules.md, docs/architecture/verify.md]
---

# Idea: Make `create` output distinctive, with purposeful motion and interaction, without loosening its gates

Re-evaluated 2026-12-09 (first evaluation 2026-11-04). See "What changed" for
the differences; the 2026-11-04 run data is kept below because nothing newer
exists.

## Proposal (neutral restatement)
**Problem.** `create` output is competent but generic. In 9 recorded rounds
across two consumer projects, Distinctiveness never scored 5 (max 4 on web, 3 on
mobile); the owner reports a generic or templated look and thin motion.
Mechanisms in the repo:
1. The platform references are technical only (`skills/create/references/web.md`,
   34 lines; `mobile.md`, 22 lines); nothing covers composition, a product idea,
   type pairing or interaction.
2. Directions vary tokens only; `base` holds "never markup or layout"
   (`skills/create/references/directions.md:39`, ARCH-DIRECTIONS-05), so layout
   and interaction ideas are never explored or chosen.
3. The critic cannot see motion or interaction. It gets screenshots,
   `report.json`, DESIGN.md and the rubric only (ARCH-PLUGIN-43,
   `docs/architecture/plugin.rules.md:53`), yet ARCH-PLUGIN-28 (`:38`) says it
   judges Motion "from code and DESIGN.md" and the rubric's Motion anchor says the
   same (`skills/create/references/rubric.md:43`).
4. `reuse-check.mjs:75-111` checks motion values and reduced-motion fallbacks by
   pattern; nothing records which animations or interactions a page has.
5. Evals test process only (`evals/create/graders/criteria.md`).

**Proposal.** Change `create`, its references and the critic's inputs so output
is more distinctive, includes purposeful motion and interaction, and starts from
a chosen concept, while every existing gate still passes and component
construction still follows the reuse ladder (ARCH-PLUGIN-44).
**Who benefits.** Users of `create` on web and mobile projects.
**Done (falsifiable).** On a fixed prompt set, a blinded, order-swapped pairwise
comparison, validated against the owner's own blind choices, prefers the new
output over the pre-change output in a stated majority, with axe, CWV,
reuse-check and rubric gates still passing.

## What changed since 2026-11-04
- **Recommendation 0 is delivered.** The NOT ISOLATED cause was investigated and
  fixed (`docs/plans/investigate-not-isolated-criti.md`, all units COMPLETE;
  `scripts/critic-prep.mjs`; ARCH-PLUGIN-42/43). No round has been recorded since,
  so whether rounds are isolated in practice is unmeasured.
- **Recommendations 1 to 4 are not built**: `scripts/verify.mjs:261-271` still
  takes one light full-page screenshot per width; no quality eval; no `craft.md`.
- **The reuse ladder is decided** (ARCH-PLUGIN-44, `plugin.rules.md:54`): it
  governs component construction only and leaves page and layout composition,
  type, colour and motion free. Creative work was handed to this idea.
- **Owner intent (2026-12-09):** unique, creative, dynamic designs with
  interesting ideas; "dynamic" includes motion and interaction.
- **Owner decisions (2026-12-09):** build the creative changes now and measure
  after; a concept step on by default; Motion judged from a code-derived
  inventory. These change the sequencing of the earlier verdict; see Verdict.

## Verdict
**PURSUE-WITH-CHANGES** (medium). The problem is owner-confirmed and the levers
sit almost entirely in unpinned files, so the gates and both sha256 pins can stay
byte-identical. Confidence is medium, not high, because the evidence is weak (see
the table) and the owner has chosen to build before measuring, against the
critic's and root's recommendation of a baseline and eval first. That choice is
recorded, not overridden; the eval moves to straight after the build and keeps
its kill criteria.

Scope, in order:
1. A concept step, on by default (new `references/concepts.md`).
2. A creative reference (`references/craft.md`) written as positive steps.
3. A code-derived motion and interaction inventory for the critic, and the
   Motion-rule contradiction fixed with it.
4. The pairwise quality eval, run after 1 to 3, with a frozen pre-change arm.

Out of scope: dark and focus captures (split out; they serve Colour and
Accessibility, not distinctiveness), motion video or frame capture, best-of-N
builds, a layout axis for directions, a drive-to-5 stop criterion, component
specimens.

**Fact most likely to flip it:** fresh isolated rounds on unchanged `create`
scoring Distinctiveness 5 regularly. That would mean the plateau was a
self-grading artefact and the idea should be deferred. Capture these rounds as
the frozen arm before the change lands; it costs nothing extra.

| criterion | score 1–5 | evidence |
|---|---|---|
| value (problem is real and frequent) | 4 | owner-reported twice (2026-11-04, 2026-12-09); Distinctiveness never 5 in 9 rounds |
| system fit (aligns with architecture + direction) | 3 | Setup, Reuse first and Finish of `skills/create/SKILL.md` are unpinned; a motion inventory in `report.json` needs ARCH-VERIFY-02 and ARCH-PLUGIN-28 amended; a default concept step changes every `create` run |
| cost (build + maintain) — 5 = cheap | 3 | two reference files, one script change with a schema bump, one eval; owner time per blind pair |
| risk (blast radius, failure modes) — 5 = low | 2 | built before measured; a default human pick blocks unattended runs; house style; cap exhaustion |
| reversibility — 5 = trivially undone | 4 | reference files and the concept step revert trivially; a `report.json` schema bump less so |
| evidence strength (research + repo proof) | 2 | n = 9 rounds, 6 self-graded, none after the isolation fix; the main sources report no quantitative effect for any guidance |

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

- Distinctiveness never reaches 5 (mean 3.4): 4 on web in 5 of 6 rounds, 3 in
  every mobile round.
- 6 of 9 rounds were NOT ISOLATED, so most scores are the builder grading itself;
  an "all 4s" plateau is what a self-grader produces.
- Mobile ran in manual-screenshot mode and never met the stop condition.
- Motion scored 3 to 4 in every round with no motion evidence in the brief.

## Overlap & prior work
- **Re-evaluation of this doc**; extends `docs/ideas/design-directions.md`
  (shipped) and `docs/ideas/artist-ui-plugin.md` (shipped).
- **Bounded by** `docs/ideas/ui-robustness-security-bar.md` (architected):
  ARCH-PLUGIN-44 to -46 govern component construction; this idea must not add a
  component-building route around the ladder.
- **Conflicts to resolve in `/architect`:** ARCH-PLUGIN-28 (Motion evidence),
  ARCH-VERIFY-02 (`report.json` shape), ARCH-PLUGIN-43 (brief contents, only if
  the inventory is a separate file), ARCH-PLUGIN-12 if the Motion anchor text
  changes (the staged rubric must stay byte-identical to the source).
  ARCH-DIRECTIONS-05/06 stay untouched: concepts are separate from directions.
- Searched: `docs/ideas/*.md` (5), `docs/plans/TRACKER.md` (all rows COMPLETE),
  `CHANGELOG.md [Unreleased]`, README, `docs/architecture/*.rules.md`.

## System fit (whole project)
- **Contract ripple:** `report.json` gains a motion and interaction list
  (ARCH-VERIFY-02 amendment, schema bump); readers are `review-html.mjs`, the
  `create` skill and the critic. `rubric.md` Motion anchor wording, and with it
  the staged copy from `critic-prep.mjs`.
- **Data layer:** N/A(no database).
- **Config & flags:** a way to skip or pre-answer the concept step (a flag, or a
  concept given in the request), needed because the step is on by default.
- **Security:** concept text and the pasted pick are untrusted data, as with
  directions; the inventory is derived by script from project code, never from
  builder prose.
- **Tests:** `verify.test.mjs`, `review-html.test.mjs`; `evals/create/**` (the
  process eval changes because a default step is added; a new quality eval).
- **Observability:** `review.html` should show the chosen concept and the
  inventory beside the Motion score.
- **UI:** `review.html` only.
- **Docs:** README, CHANGELOG, `plugin.md`, `verify.md`, rule amendments.
- **Second order:** every `create` run now waits for a human pick, so unattended
  and loop-driven runs stall unless a skip path exists; more ambition raises
  3-round cap hits (Loost regressed from round 2 to 3); more motion raises
  `raw_motion` and `missing_reduced_motion` findings; the pinned Loop and Stop
  condition sections must not change (ARCH-DIRECTIONS-16), so the concept step
  belongs in Setup.
- **Stack fit:** Node ESM scripts, Playwright already a dependency; no new
  dependency (ARCH-VERIFY-05). The reference must be stack-neutral (React, Vue and
  Nuxt, React Native).

## Research
- Anthropic on its `frontend-design` skill
  (https://claude.com/resources/articles/improving-frontend-design-through-skills):
  models converge on generic output; guidance on type, colour, motion and
  backgrounds helps; explicit avoid-lists leak (the model moves to another
  default such as Space Grotesk). The article shows before and after screenshots
  and reports no quantitative evaluation. A third-party review
  (https://tessl.io/registry/skills/github/anthropics/skills/frontend-design/review)
  asks for concrete generic-versus-distinctive examples.
- Impeccable (https://www.mintlify.com/pbakaus/impeccable/usage/commands-overview):
  one skill with steering commands (animate, delight, polish, distill) and
  reference files for motion and interaction, plus deterministic anti-pattern
  rules. Command count differs across sources, UNPROVEN.
- Design Creativity Bench (https://arxiv.org/pdf/2610.11539): frontier models
  meet briefs but score low on diversity; a human baseline shows high diversity
  is compatible with appropriateness. No technique is shown to raise diversity
  (snippet only; full text unread).
- Design Theater (https://arxiv.org/pdf/2607.22928): across 120 interfaces from
  five tools, the stated design rationale often does not match the
  implementation. Bears directly on any builder-written motion description.
- Homogenisation in web vibe coding (https://arxiv.org/abs/2603.13036): proposes
  "productive friction", a human choosing against defaults. This is the
  strongest support for a concept step with a human pick.
- AniMINT (https://arxiv.org/pdf/2604.26148): vision-language models given
  frames at 10 fps detect primitive motion but read animation purpose poorly
  (best 0.64) and fixate on the final frame (digest only). Argues against frame
  capture for the critic.
- Platform status: scroll-driven animations Baseline Newly available with
  Firefox 159, 27 Oct 2026 (https://web.dev/blog/web-platform-10-2026);
  same-document view transitions since Oct 2025
  (https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available);
  `@starting-style` since 2024 (https://web.dev/blog/baseline-entry-animations).
- Motion accessibility (https://web.dev/learn/accessibility/motion): animate
  transform and opacity; `prefers-reduced-motion` covers WCAG 2.3.3 but looping
  or autoplaying motion still needs a pause control under 2.2.2, which axe does
  not catch. The installed `modern-web-guidance` dependency ships a motion guide
  (https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/motion).
- Earlier digest (pairwise judging, critic-in-the-loop, VLM critics trailing
  designers): see git history of this file at 2026-11-04.

**Approaches:** (A) creative reference; (B) better evidence for the critic;
(C) concept step with a human pick; (D) best-of-N; (E) eval first; (F) do
nothing, or run `frontend-design` or Impeccable beside Artist. **Fits:** C and A
(unpinned prose), B as a code-derived inventory only, E moved after the build by
owner decision. D deferred. F kept as an eval arm.

## Critique
- **Steelman** — The rubric already describes the target ("authored, not
  assembled", `rubric.md:28`) and nothing in `create` helps reach it. The ladder
  deliberately leaves composition, type, colour and motion free. Most levers are
  unpinned prose, cheap to change and to revert.
- **Strongest case against** — The ceiling may be a self-grading artefact, and no
  measuring stick exists, so a change built now cannot be shown to help.
- **Weaknesses**
  1. Evidence: 6 of 9 rounds self-graded; none since the fix.
  2. No quality eval; building it is most of the real cost and needs owner time.
  3. A fixed creative reference can produce an "Artist look" across every
     consumer project; avoid-lists only move the default.
  4. A default concept step blocks every unattended run and adds a turn to
     trivial requests (a button, a form field).
  5. Mobile, where scores are worst, runs in manual-screenshot mode; script
     changes do less there.
  6. Overlap with `modern-web-guidance`, `frontend-design` and Impeccable;
     copied platform guidance decays as Baselines move.
- **Hidden assumptions** — an isolated critic still caps Distinctiveness at 4;
  the owner's blind choices are self-consistent; guidance changes the code, not
  only the stated rationale; the critic can recognise distinctiveness;
  `frontend-design` beside Artist does not already close the gap.
- **Failure modes** — cap exhaustion; the critic rewarding whatever the reference
  names; a house style; looping motion with no pause control; concept text
  treated as instructions; a regex inventory missing library-driven motion
  (Motion, GSAP, reanimated).
- **Kill criteria** — isolated rounds on unchanged `create` score Distinctiveness
  5 regularly (defer); owner self-agreement or judge agreement under ~70% on
  blind pairs (never gate on the eval); new output wins under 60% of blinded,
  order-swapped pairs over 10+ prompts, or ties the `frontend-design`-beside arm
  (remove the reference); gate pass rate drops or cap hits rise (revert); outputs
  across projects converge on one layout, type or motion signature (rewrite the
  reference).
- **Cheaper alternatives** — F alone; or the reference file alone with no concept
  step.

## Disputed
- **Critic and root: baseline and eval before any creative change.** Not adopted:
  the owner chose to build now and measure after (2026-12-09). Mitigation kept:
  record fresh isolated rounds on unchanged `create` as the frozen arm before the
  change lands, and run the eval straight after.
- **Critic and root: concept step opt-in.** Not adopted: the owner chose on by
  default. Consequence kept as a requirement: a skip path for unattended runs and
  small requests.
- **Critic: fix Motion "by changing the rule, not adding capture".** Adopted in
  its second form (a deterministic code-derived inventory), which the owner also
  chose.
- No critic repo claim was dropped; root verified them at their lines. One stale
  cite in the earlier doc (`directions.md:148`) is corrected to `:39`.

## Recommendations
1. **Concept step in Setup, on by default** (`references/concepts.md`): 2 to 3
   written concepts, each naming one product-specific idea, a layout composition
   and one signature interaction, then a human pick. Written in-session, never
   dispatched, never scored by the critic. Keep it out of the pinned Loop and
   Stop condition sections. Define the skip path: a concept stated in the request
   counts as the pick, and a flag skips the step.
2. **Creative reference** (`references/craft.md`), stack-neutral, as positive
   steps: commit to the picked concept; choose composition, type pairing and one
   purposeful interaction; short generic-versus-distinctive contrasts; link the
   `modern-web-guidance` motion guide instead of copying it; looping motion needs
   a pause control. No avoid-lists. State that component construction still
   follows the ladder.
3. **Motion and interaction inventory, derived from code by script**, added to
   `report.json` (animations, transitions, interaction handlers, with file and
   line), and the Motion anchor and ARCH-PLUGIN-28 reworded to judge from it and
   DESIGN.md. Never from builder-written rationale. No new dependency.
4. **Frozen arm now, eval after.** Before 1 to 3 land, record 3 to 5 isolated
   rounds on unchanged `create`, one with `frontend-design` beside Artist. After
   they land, the blinded pairwise eval with ~10 owner-judged pairs. An eval,
   never a stop gate or blended score (ARCH-PLUGIN-40).
5. **Split out:** dark and focus captures (own small idea); mobile's manual mode
   (own path); component specimens (`design-system` idea).
6. **Still cut:** frame or video capture, best-of-N, a layout axis for
   directions, drive-to-5.

## Open questions
- What should happen before any creative change is built? → **Build now, measure
  after** (owner, 2026-12-09). Applied: eval moved after the build; frozen arm
  kept; confidence lowered to medium; risk scored 2.
- Should `create` gain a concept step with a human pick? → **Yes, on by default**
  (owner, 2026-12-09). Applied: recommendation 1, with a required skip path.
- How should motion and interaction be judged? → **Code-derived inventory**
  (owner, 2026-12-09). Applied: recommendation 3.
- Where does `create` fall short? → generic or templated; thin motion;
  non-reusable components (owner, 2026-11-04). Reuse is now covered by
  `ui-robustness-security-bar`.
- Are rounds isolated in practice since the fix? UNANSWERED (recommendation 4).
- Does a pairwise judge agree with the owner's taste? UNANSWERED (recommendation 4).
- What exactly skips the concept step in an unattended run? For `/architect`.

## Architected (2026-12-09)
Rules: ARCH-PLUGIN-47 to -51 (`docs/architecture/plugin.rules.md`; ARCH-PLUGIN-28
superseded by -47) and ARCH-VERIFY-32 to -34 (`docs/architecture/verify.rules.md`;
ARCH-VERIFY-02 superseded by -32). Isolated analyst; root checked its findings.

Corrections to this doc found against the code:
- **Setup and Finish are not free text.** They are not sha-pinned, but
  `scripts/directions.test.mjs:988-991` requires exactly two `--directions` lines
  in `SKILL.md`, and `scripts/critic-prep-wiring.test.mjs:59-62,98-105` anchors
  Setup step 3 and Finish step 3. The concept step is therefore Setup step 5 and
  its line carries no `--directions` literal.
- **A separate inventory file is not pin-free.** The pinned Loop names "four
  inputs" (`skills/create/SKILL.md:54,56`), so the inventory lives inside
  `report.json`. ARCH-PLUGIN-43 needs no amendment.
- **ARCH-PLUGIN-12 does not block the Motion anchor change**: it fixes the eight
  dimensions and the scale, not the anchor wording; `critic-prep.mjs` restages
  the rubric when its bytes differ, so that script is not touched.
- **More readers of `report.json`**: also `skills/verify/SKILL.md` and
  `skills/optimise/SKILL.md`. No reader checks `schema`.
- **Manual-screenshot mode writes no `report.json`**, so mobile manual runs get
  no inventory; they get the concept step and `craft.md` only.
- **Run-data count is unsettled**: this doc says 9 rounds, 6 not isolated;
  ARCH-PLUGIN-42's cite says 8 of 11. UNPROVEN which is right.

Decisions (owner, 2026-12-09): inventory from both the live page and changed
source, written by `verify.mjs` with patterns in a shared `motion-scan.mjs`; skip
the concept step for `--no-concept`, a concept stated in the request, or a
one-component change, never auto-pick; with `--directions`, directions first then
the concept; no motion block means Motion is judged from DESIGN.md and says so,
with no cap; the quality eval lives in `docs/evals/create-quality/`; the
`ui-robustness-security-bar` work lands first; both rule amendments approved.

## Next step
1. Land `ui-robustness-security-bar` (its loop prompt exists).
2. Record the frozen arm: 3 to 5 isolated rounds on unchanged `create`, one with
   `frontend-design` beside Artist, at a tagged commit.
3. `/craftsman:instruction create-craft-ceiling` for the loop prompt, as three
   separately revertable units: inventory with rubric and rules; `craft.md`; the
   concept step. Then run the quality eval.
