---
slug: ui-robustness-security-bar
status: architected
verdict: pursue-with-changes
confidence: medium
depth: deep
isolation: isolated
created: 2026-12-09
updated: 2026-12-09
related: [docs/ideas/create-craft-ceiling.md, docs/ideas/design-doc-uniformity.md, docs/ideas/artist-ui-plugin.md, docs/architecture/plugin.rules.md, docs/architecture/verify.rules.md]
touches: [scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, scripts/fixtures/reuse/**, scripts/review-html.mjs, scripts/review-html.test.mjs, skills/create/SKILL.md, skills/optimise/SKILL.md, evals/create/**, README.md, CHANGELOG.md, docs/architecture/plugin.rules.md, docs/architecture/plugin.md, docs/architecture/verify.rules.md, docs/architecture/verify.md]
---

# Idea: Reuse-first, simple, composable components with component-level security

## Re-evaluation (2026-12-09, same day)
The owner re-scoped the idea after the first verdict: security is to be judged
at the component only; components, layouts and pages must be as simple as
possible while highly reusable; existing components are searched before any new
one; "dynamic" components should cover many cases with minimal duplication.

What changed from the first evaluation:
- **Dropped as out of scope:** runtime keyboard, focus and target-size checks in
  `verify.mjs` (they belong to `create-craft-ceiling` recommendation 2), the
  guidance pack on states and forms, and the plugin's own dependency hygiene.
- **Still true but split out:** `modern-web-guidance` is declared at `^1.0`
  (`.claude-plugin/plugin.json:10`) with no rule covering plugin dependencies
  and no telemetry opt-out in the README. It is a separate small fix, not part
  of this idea.
- **Corrected:** the first version said `create` already measures
  near-duplicates. It does not; they are computed in audit mode only
  (`scripts/reuse-check.mjs:175-178`).
- **New:** two reproduced holes in the per-round reuse check (see Verdict).

## Proposal (neutral restatement)
**Problem.**
1. Artist's reuse rule is advisory at the moment that matters. When `create`
   adds a component, nothing names the closest existing one or asks for it to
   be extended first, and the per-round check misses some clones outright.
2. Nothing guides or checks how a component is made reusable (variants, slots,
   composition) as opposed to cloned or over-configured. Pages can carry
   hand-rolled markup that repeats a component.
3. Security checks are three prose bullets in one skill
   (`skills/optimise/SKILL.md:42-46`) and are not tied to components.

Who hits it: every `create` and `optimise` run that adds UI. Frequency of
clones in real Artist output: **UNPROVEN**.

**Proposal.**
- (a) Security is scoped to the component: it must be safe by construction, so
  that securing it once secures every use. App-level security (CSP, auth,
  dependencies) stays out of scope.
- (b) Components, layouts and pages are as simple as possible while reusable.
- (c) Existing components are searched and extended before a new one is made.
- (d) One component covers many cases through variants, slots and composition.

**Who benefits.** Users of `create` and `optimise`; the maintainer.

**Done (falsifiable).** On seeded fixtures, the per-round check flags a new
component that clones or near-duplicates an inventoried one and names the
match; a component with a raw-HTML sink is listed as "needs human review" and
cannot be cleared by a justification; clean fixtures pass unchanged.

## Verdict
**PURSUE-WITH-CHANGES** (medium). Part (c) is backed by evidence: the check
behind the decided reuse rule can pass while a clone ships. Root reproduced
both holes in diff mode against `scripts/fixtures/reuse/DESIGN.md`:
- a same-name clone (`src/components/marketing/Button.tsx` beside the
  inventoried `Button`) returns `new_components: []`, `unjustified: 0`
  (`scripts/reuse-check.mjs:230`);
- two folder-index components (`components/Fancy/index.tsx`,
  `components/Other/index.tsx`) collapse into one finding named `index`, so one
  justification clears both (`scripts/reuse-check.mjs:199,230-232`).

Fix those, name the nearest existing component for each new one, add a short
"extend before new" ladder, and report raw-HTML sinks per component without
letting a justification clear them. Cut a prop-surface limit, a DOM-spread
check, a URL-prop check, inventory schema changes, page-duplication detection
and schema-driven components.

**The tension to accept.** "Highly dynamic" reached through many props, boolean
flags, rest-spread or render-anything props is exactly what the simplicity and
component-security goals rule out. The form that satisfies all three is
composition (children and slots) plus a small closed set of variants.

**Fact most likely to flip it:** a baseline over existing run data showing no
duplicate or near-duplicate components. That reduces this to the two bug fixes
and DEFER for the rest.

Scores are for the recommended slice (the proposal as pitched in brackets).

| criterion | score 1–5 | evidence |
|---|---|---|
| value (problem is real and frequent) | 4 (3) | Two reproduced holes in the check behind ARCH-PLUGIN-26 (`plugin.rules.md:36`); owner named "components are not reusable" (`create-craft-ceiling.md:258`); frequency unmeasured |
| system fit (aligns with architecture + direction) | 4 (2) | Slice stays in `reuse-check.mjs` and its fixtures. As pitched it strains ARCH-VERIFY-22, -23, ARCH-PLUGIN-18, -24, -40 and the shadcn guidance in `skills/create/references/web.md:22-25` |
| cost (build + maintain) — 5 = cheap | 4 (2) | Slice: one script, tests, one rule amendment, about 10 lines of prose. As pitched: two parsers, two schemas, about 15 files |
| risk (blast radius, failure modes) — 5 = low | 4 (2) | Avoids spread false positives and extra stop criteria |
| reversibility — 5 = trivially undone | 4 (3) | A `reuse.json` field is stickier than prose |
| evidence strength (research + repo proof) | 3 (2) | Holes proven by execution; frequency and behavioural effect unproven |

## Overlap & prior work
- **Re-evaluation of this doc.** No other duplicate. Searched `docs/ideas/*.md`
  (5 docs), `docs/plans/TRACKER.md` (every row COMPLETE or CANCELLED, lines
  10-59), `CHANGELOG.md` `[Unreleased]`, README, plan memory (1 record, this
  idea's first verdict), `arch-check.mjs governs` → `plugin.rules.md`,
  `verify.rules.md`.
- **Extends shipped work** from `docs/ideas/design-doc-uniformity.md`: the
  `component_api` ratio and advisory `prop_synonyms`
  (`scripts/reuse-check.mjs:354-400`), near-duplicate detection, and the
  inventory with props, variants, usage and status.
- **Adjacent:** `docs/ideas/create-craft-ceiling.md` deferred "component
  specimens" to a follow-on `design-system` idea. Not taken up here.
- **Decided rules in play:** ARCH-PLUGIN-26 (reuse; anything new carries a
  justification), ARCH-PLUGIN-24 (enumerated stop condition), ARCH-PLUGIN-18
  (`optimise`'s three smells), ARCH-PLUGIN-12 (eight fixed dimensions),
  ARCH-PLUGIN-40 (advisory lists never counted), ARCH-VERIFY-22 (`reuse.json`
  schema 3; near-duplicate rule fixed), ARCH-VERIFY-23 (`inventory.json`
  schema 1), ARCH-VERIFY-25 (Node builtins only).

## System fit (whole project)
- **Contract ripple:** `reuse.json` gains a `nearest` field on `new_components`
  and a sink list (ARCH-VERIFY-22); consumers are `scripts/review-html.mjs:67-78`
  and `consistency.md`. Inventory schema untouched in the slice;
  `scripts/design-doc.mjs:122` rejects any schema other than 1.
- **Data layer:** N/A(no database).
- **Config & flags:** N/A(no new flag in the slice).
- **Security:** raw-HTML sinks (`dangerouslySetInnerHTML`, `v-html`,
  `innerHTML`) reported per component file. Today no script scans for any sink
  and `create` has no security step (`skills/create/SKILL.md:59-68`).
- **Tests:** `scripts/reuse-check.test.mjs`; seeded clones and sinks under
  `scripts/fixtures/reuse/`.
- **Observability:** `review.html` shows the nearest match and any sink.
- **UI:** `review.html` only.
- **Docs:** README reuse rule, `plugin.md`, `verify.md`, CHANGELOG.
- **Second order:** diff mode knows only the DESIGN.md Components table
  (`scripts/reuse-check.mjs:158-160`), which only `design-system` writes, so a
  component committed but not yet inventoried is invisible to later clone
  checks. A wrong nearest match can push the builder to bolt variants onto the
  wrong component. Any new gating finding raises 3-round cap hits, and mobile
  runs already fail to converge (`create-craft-ceiling.md:96-99`).
- **Stack fit:** Node ESM, regex parsing, no AST dependency (ARCH-VERIFY-25).
  That limits what can be checked reliably: a regex cannot tell a typed
  pass-through spread from an untrusted object.

## Research
**Simplicity versus reuse**
- "Duplication is far cheaper than the wrong abstraction"; a wrong abstraction
  gets patched with more parameters
  (https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction). Dissent: judge
  case by case (https://www.codewithjason.com/?p=2480). So "always extend" is
  not safe as an absolute rule.
- Boolean-prop proliferation is the common failure; the remedy is compound
  components and explicit variants: Vercel `composition-patterns` skill
  (https://tessl.io/registry/skills/github/vercel-labs/agent-skills/vercel-composition-patterns;
  registry mirror, primary text not read). Nathan Curtis, "Configuration
  Collapse" (https://medium.com/@nathanacurtis/configuration-collapse-5a1d68b4c672;
  title and snippet only, UNPROVEN in detail).
- No source gives a defensible number for a prop-surface limit.

**Duplication by agents**
- GitClear 2026: copy/paste 9.4% of changed lines in 2022 to 15.7%; moved code
  21% to 3.8% (https://gitclear.com/the_ai_code_quality_maintainability_gap;
  vendor source).
- An agent without component context wrote a self-contained component instead
  of reusing Button and TextInput
  (https://blog.logrocket.com/storybook-mcp-component-libraries/).
- jscpd detects repeated JSX and Vue blocks
  (https://unpkg.com/jscpd@5.4.3/README.md); it would be a new dependency.

**Component-level security**
- React and Vue escape by default; the residue is the escape hatch
  (https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html).
- React 19 errors on `javascript:` URLs in `src` and `href`
  (https://react.dev/blog/2024/04/25/react-19-upgrade-guide), so a URL-prop
  check matters only for Vue, older React and React Native.
- Vue: a bound `href` can carry `javascript:`; never render user-provided
  templates (https://vuejs.org/guide/best-practices/security).
- Spreading an untrusted object into props can inject
  `dangerouslySetInnerHTML` (https://medium.com/dailyjs/883fb1fe36c1; secondary).
  But typed pass-through spread is the idiom of the libraries Artist tells
  builders to compose: shadcn's Button spreads `{...props}`
  (https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/button.tsx).
- AST-accurate rules already exist: `react/no-danger`, `react/jsx-no-script-url`
  (https://oxc.rs/docs/guide/usage/linter/rules/react/no-danger), `vue/no-v-html`
  (https://eslint.vuejs.org/rules/no-v-html).

**Schema- or registry-driven components**
- Keep the set finite and allowlisted; an allowlist of names does not constrain
  props; adopt only when the benefit pays for the upkeep
  (https://www.assistant-ui.com/docs/guides/generative-ui,
  https://nativeblocks.io/blog/best-practices-and-common-pitfalls/).

**Approaches**
| | approach | fit here |
|---|---|---|
| A | Prose ladder only | Cheap, unmeasured |
| B | Nearest match named in the per-round check, clone holes fixed | Fits; the holes are bugs in an existing decided check |
| C | Per-component facts in the inventory (slots, prop counts, spread, sinks) | Two parsers and a schema bump; defer |
| D | Page-level duplication detection | Own regex is weak; jscpd is a new dependency; defer |
| E | Schema-driven dynamic components as an Artist pattern | No evidence of need; reject |
| F | Do nothing | Not defensible for the two holes |
| G | Smallest slice: B plus a short ladder plus sink reporting | Recommended |
| H | Advisory list of raw `<button>`/`<input>` in changed pages when the inventory has a matching component | Targets the documented failure; false-positive rate UNPROVEN; test in the baseline |

## Critique
- **Steelman** — The reuse rule's own check is weaker than the rule claims, and
  that is proven by execution, not argued. The owner has named non-reusable
  components as a gap. The machinery and the seeded-fixture pattern exist.
- **Strongest case against** — The nearest-match hint arrives after the
  component is built (reuse-check is Loop step 3, `skills/create/SKILL.md:43-53`)
  and "A reason is enough" (`:36`), so writing a line is the cheapest response.
  Prop-name overlap is a weak similarity signal: a `PricingCard` that clones
  `Card` under different prop names is invisible. And there is no count of
  clones in real Artist output.
- **Hidden assumptions** (each with a cheap test)
  1. Artist runs produce clones → count `new_components` in existing
     `.artist/runs/*/reuse.json` and run `reuse-check --all` once per project.
  2. A nearest-match hint changes behaviour → A/B five `evals/create` prompts
     seeded with an inventoried near-fit.
  3. The inventory is fresh at create time → compare the Components table with
     `buildInventory` output.
  4. A regex finds a prop-fed sink → seed 10 React and Vue variants and count
     misses.
- **Failure modes** — stale inventory hiding clones; variants bolted onto the
  wrong component, growing its surface; cap pressure if anything new gates;
  "component-secure" claimed from a regex scan.
- **Kill criteria** — baseline finds no clones or near-duplicates (keep the bug
  fixes only); the nearest match is wrong in more than about 30% of eval cases;
  sink findings are over 20% false positives or miss over 20% of seeded
  variants; cap-hit rate rises after any new gating finding.
- **Cheaper alternatives** — F is defensible for C, D and E but not for the two
  holes. The smallest useful slice is recommendations 1–4.

## Disputed
- **Critic: "Drop the URL check in favour of recommending linter rules."**
  Accepted for React 19 and softened for the rest: the ladder prose still tells
  builders to scheme-check URL props on Vue, older React and React Native,
  because the React 19 guard does not cover them
  (https://vuejs.org/guide/best-practices/security). No script check.
- **Critic: "Drop the spread check."** Accepted as a check. Kept as one line of
  guidance (spread typed pass-through props only, never a data object), since
  the component is the owner's chosen security boundary.
- **Critic: H's and the spread check's false-positive rates are predictions.**
  Left as UNPROVEN; H goes into the baseline, not the slice.
- Otherwise none. Root reproduced both holes, and confirmed
  `scripts/design-doc.mjs:122` (schema guard) and
  `scripts/review-html.mjs:67-78` (the `reuse.json` consumer).

## Recommendations
1. **Fix the two diff-mode holes first, as a correctness fix.** Flag a changed
   component file whose name is inventoried at a different path. Name
   folder-index components by export or parent directory. Independent of
   everything below.
2. **Name the nearest existing component.** Each `new_components` item carries
   `nearest`, computed with the existing fixed near-duplicate rule against the
   Components table; nothing is shown when no match clears it. One amendment to
   ARCH-VERIFY-22.
3. **Add an "extend before new" ladder to `skills/create/SKILL.md`,** at most
   10 lines and platform-neutral: reuse as is; add a variant; add a slot or
   children; compose existing components; only then create. Prefer children
   and slots over boolean flags. Read the inventory before building, not after.
4. **Component security: report raw-HTML sinks, never self-clear.** A component
   file containing `dangerouslySetInnerHTML`, `v-html` or `innerHTML` is listed
   as "needs human review" in `reuse.json` and `review.html`; a justification
   never turns it into conforming. Put the step in `create`. Recommend the
   target's own linter rule as the durable fix. Amend ARCH-PLUGIN-18 and -24
   together, and drop the obsolete `target=_blank` smell.
5. **Baseline before anything further.** Count clones in existing run data and
   try alternative H report-only.
6. **No prop-surface limit and no gate on "dynamism".** At most an advisory
   list under ARCH-PLUGIN-40, and only if the baseline shows a problem.
7. **Defer:** per-component inventory facts (C), page-duplication detection
   (D). **Reject:** schema-driven components (E), a component kit, a new rubric
   dimension.

## Open questions
- May existing run data in Gleam be read? → **Yes, the owner pointed at Gleam**
  (2026-12-09, during `/architect --deep`). Read: 16 `reuse.json` files, all
  schema 3; `ui_nuxt` and root runs report 0 new components; `ui_marketing`
  runs report up to 4 new components, all justified. No audit (`--all`) has
  been run there, so near-duplicate frequency is still UNPROVEN. Loost-Gallery
  was not read.
- Does "highly dynamic" mean composition and variants, or data- or
  schema-driven rendering? → **Both, plus motion and interaction** (owner,
  2026-12-09). Applied: variants and composition are the ladder
  (ARCH-PLUGIN-44); schema-driven rendering is first-class (ARCH-PLUGIN-46),
  overriding this doc's rejection of alternative E; motion goes to
  `create-craft-ceiling`.
- Should a raw-HTML sink block `create`? → **Report only** (owner, 2026-12-09;
  ARCH-PLUGIN-45, ARCH-VERIFY-30).
- Where does unique and creative design live? → **Separately, next**: re-run
  `/idea` on `create-craft-ceiling` (owner, 2026-12-09).

## Architected (2026-12-09)
Decisions are in `docs/architecture/verify.rules.md` (ARCH-VERIFY-30, -31;
-22 superseded) and `docs/architecture/plugin.rules.md` (ARCH-PLUGIN-44, -45,
-46). Corrections found while validating this doc against the code:
- `reuse.json` has two more readers, `scripts/design-doc.mjs:140-151` and
  `scripts/directions.mjs:636-650`; both read audit-only keys and are unaffected.
- The schema guard is at `scripts/design-doc.mjs:123`, not `:122`.
- "Node builtins only" (ARCH-VERIFY-25) binds `design-md.mjs` and
  `token-refs.mjs`; for `reuse-check.mjs` the constraint is ARCH-VERIFY-05.
- Reading the inventory before building is already instructed
  (`skills/create/SKILL.md:27-31`); what was missing is the order.
- ARCH-PLUGIN-24 needs no amendment, because sinks are report-only.
- `rel="noreferrer"` still has a use, so the `target=_blank` smell is kept.
- Three further gaps in the same check: an inventoried name exported outside
  `components/` is dropped (`scripts/reuse-check.mjs:237`); any two new files
  with the same stem collapse, not only `index`; a moved component would be
  flagged against its own stale row unless exempted.
- Seeded files must not go under `scripts/fixtures/reuse/**`: a CLI test copies
  that tree and runs the audit (`scripts/reuse-check.test.mjs:191-193`).

## Next step
`/craftsman:instruction ui-robustness-security-bar`. Then `/craftsman:idea` on
`create-craft-ceiling` for unique and creative design. The split-out dependency
hygiene fix still needs its own small `/architect --update`.
