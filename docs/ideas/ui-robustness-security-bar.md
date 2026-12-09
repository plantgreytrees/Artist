---
slug: ui-robustness-security-bar
status: pursue-with-changes
verdict: pursue-with-changes
confidence: medium
depth: deep
isolation: isolated
created: 2026-12-09
updated: 2026-12-09
related: [docs/ideas/create-craft-ceiling.md, docs/ideas/artist-ui-plugin.md, docs/architecture/plugin.rules.md, docs/architecture/verify.rules.md]
touches: [.claude-plugin/plugin.json, README.md, CHANGELOG.md, skills/create/SKILL.md, skills/optimise/SKILL.md, skills/create/references/web.md, skills/create/references/mobile.md, scripts/reuse-check.mjs, scripts/reuse-check.test.mjs, scripts/verify.mjs, scripts/verify.test.mjs, scripts/review-html.mjs, scripts/review-html.test.mjs, scripts/fixtures/**, evals/create/**, docs/architecture/plugin.rules.md, docs/architecture/plugin.md, docs/architecture/verify.rules.md, docs/architecture/verify.md]
---

# Idea: Hold generated UI to a robustness, security and simplicity bar checked against current practice and peer tools

## Proposal (neutral restatement)
**Problem.** The bar Artist holds generated UI to covers visual quality (eight
rubric dimensions), axe serious and critical, LCP/CLS and token and component
reuse. It does not cover:
1. interaction robustness: loading, empty, error and disabled states, long
   content, keyboard operability, forms;
2. UI security at build time;
3. simplicity;
and its guidance has never been compared with current UI/UX practice or with
peer UI plugins and tools.

Who hits it: every `create` and `optimise` run. Frequency of actual defects in
Artist output: **UNPROVEN** (see Critique).

**Proposal.** Audit Artist against established practice and peer tools, then
tighten it so the components and layouts it produces in target projects are
robust, reusable and secure, with strict simplicity and security rules.

**Who benefits.** Users of `create` and `optimise`; the maintainer.

**Done (falsifiable).** On fixture pages seeded with known defects, Artist's
deterministic checks flag each seeded class (unsafe HTML sink, `javascript:`
URL, unreachable or invisible focus, undersized target), a flagged security
sink is never reported as conforming, and the existing gates still pass on the
clean fixtures.

**Reading not taken.** "Artist should ship its own component and layout kit"
is treated as alternative D, not the proposal: Artist ships no UI and is
reuse-first by design (`README.md:30-32`).

## Verdict
**PURSUE-WITH-CHANGES** (medium). The audit found one defect that is present
today and several gaps that are real but whose cost in practice is unmeasured.
Do the smallest slice: fix the plugin's own dependency hygiene now, measure a
baseline before adding any gate, fold keyboard and focus observability into the
capture change `create-craft-ceiling` already proposes, and report security
sinks as "needs human review" instead of adding a self-clearable gate. Drop a
component kit, a simplicity score and a large guidance pack.

**Fact most likely to flip it:** a baseline run of the candidate checks over
existing Artist-built diffs finding none of the seeded defect classes. That
reduces this idea to recommendation 1 only and DEFER for the rest.

Scores are for the recommended slice (the proposal as pitched in brackets).

| criterion | score 1–5 | evidence |
|---|---|---|
| value (problem is real and frequent) | 3 (3) | Real: rubric anchor asks for visible focus and sound labels (`skills/create/references/rubric.md:37`) but verify takes one default-state screenshot and default-tag axe (`scripts/verify.mjs:270-272`); security is prose in `optimise` only (`skills/optimise/SKILL.md:16,42-46`). Frequency of defects in Artist output unevidenced |
| system fit (aligns with architecture + direction) | 4 (2) | Slice reuses `reuse-check.mjs` and the seeded-fixture pattern and keeps "numbers come from scripts" (ARCH-VERIFY-18). As pitched it strains ARCH-PLUGIN-12, -18, -24 |
| cost (build + maintain) — 5 = cheap | 4 (2) | Slice: README, one rule, a report-only category, one merged capture change. As pitched: ~15 files and 4 rule amendments |
| risk (blast radius, failure modes) — 5 = low | 4 (2) | Advisory-first avoids cap exhaustion and a self-justified security gate |
| reversibility — 5 = trivially undone | 5 (4) | Prose and report-only findings revert cleanly; schema bumps and decided rules are stickier |
| evidence strength (research + repo proof) | 3 (2) | Repo evidence is absence of checks, verified twice; world evidence is general, not Artist-specific |

## Overlap & prior work
- **Not a duplicate; no rejected idea resurrected.** Searched `docs/ideas/*.md`
  (4 docs), `docs/plans/TRACKER.md` (every row COMPLETE or CANCELLED, lines
  10-59), `CHANGELOG.md` `[Unreleased]`, the README skills table, plan memory
  (0 records), `arch-check.mjs governs` → `plugin.rules.md`, `verify.rules.md`.
- **Extends `docs/ideas/create-craft-ceiling.md`** (pursue-with-changes, not yet
  architected, no tracker row). Its recommendation 2 already proposes dark and
  focused-element captures with a `report.json` schema bump; recommendation 4 a
  gated craft pack; it defers component specimens. Its recommendation 0 (NOT
  ISOLATED diagnosis) has shipped (`TRACKER.md:29-31`).
- **Revisits a deliberate narrowing.** `docs/ideas/artist-ui-plugin.md:201-203`
  limited security to UI-level smells and deferred the rest to craftsman's
  `security-auditor`; ARCH-PLUGIN-18 (`plugin.rules.md:28`) records it. This idea
  keeps that boundary and only makes the smells checked instead of remembered.
- **Conflicts if done as pitched:** ARCH-PLUGIN-12 (fixed eight dimensions, so
  no "simplicity" or "security" dimension), ARCH-PLUGIN-24 (enumerated stop
  condition), ARCH-PLUGIN-07 (four skills; platform knowledge only in
  `web.md`/`mobile.md`), ARCH-PLUGIN-40 (no blended score), ARCH-VERIFY-02
  (`report.json` schema 1), ARCH-VERIFY-22 (`reuse.json` schema 3).

## System fit (whole project)
- **Contract ripple:** `report.json` (ARCH-VERIFY-02) and `reuse.json`
  (ARCH-VERIFY-22) gain fields; consumers are `scripts/review-html.mjs`,
  `skills/create/SKILL.md` and the critic brief.
- **Data layer:** N/A(no database).
- **Config & flags:** `.claude-plugin/plugin.json:9-11` dependency range; a
  possible verify option for the keyboard pass.
- **Security:** the subject. Today: three prose bullets in `optimise`
  (`skills/optimise/SKILL.md:42-46`); `create` has no security step and its stop
  condition names none (`skills/create/SKILL.md:59-68`); no script scans for any
  sink. Own supply chain: `modern-web-guidance` at `^1.0`
  (`plugin.json:10`) while bundled MCP servers must be exact-pinned with
  telemetry off (ARCH-PLUGIN-04, -05, `plugin.rules.md:14-15`); the only
  `dependencies` rule is ARCH-PLUGIN-03 (`plugin.rules.md:13`), which covers
  craftsman alone.
- **Tests:** `scripts/reuse-check.test.mjs`, `scripts/verify.test.mjs`, new
  seeded fixtures beside `scripts/fixtures/axe-violation.html`.
- **Observability:** `review.html` must show new findings and any
  "needs human review" sink.
- **UI:** `review.html` only.
- **Docs:** `README.md`, `docs/architecture/plugin.md`, `verify.md`, CHANGELOG.
- **Second order:** every added stop criterion raises 3-round cap hits, and
  mobile runs already fail to converge (`create-craft-ceiling.md:96-99`).
  Regex scanning of JSX and Vue gives false positives. Each verify round already
  loads the page at three widths plus three CWV runs; a keyboard pass adds to
  that. Reference prose is a token cost on every `create` run. Mobile gains
  little: native runs are manual-screenshot mode with axe and CWV not measured
  (`skills/create/SKILL.md:70`), and the sinks are web-only.
- **Stack fit:** Node ESM scripts, regex and builtin parsing only (ARCH-VERIFY-11,
  -25); no linter dependency exists and adding one would be new.

## Research
**Peer tools (what they cover and what they leave open)**
- Vercel Web Interface Guidelines, rule file read in full
  (https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md):
  about 100 terse rules on accessibility, focus, forms (autocomplete, never block
  paste, inline errors), content handling (long content, empty states),
  navigation and state, touch, i18n, plus an anti-pattern list. **No security
  rules.** It is a review prompt, not a deterministic check.
- Anthropic `frontend-design`, read in full
  (https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md):
  aesthetics and copy; the quality floor is one sentence (responsive, visible
  focus, reduced motion). Nothing on security, forms or state coverage.
- Google Chrome `modern-web-guidance`, README read
  (https://raw.githubusercontent.com/GoogleChrome/modern-web-guidance/main/README.md):
  280 web-platform guides including native form components, accessibility and
  Trusted Types
  (https://developer.chrome.com/docs/modern-web-guidance/guides/security/trusted-types),
  with published guided-versus-unguided evals. Already an Artist dependency, so
  duplicating its content in Artist prose is waste. Its Telemetry & Privacy
  section says usage data including agent-generated search queries is collected
  by default, with opt-outs (`--telemetry=false`, `"telemetry": false` in
  `.mwgrc`, `DISABLE_TELEMETRY=1`). Whether the Claude plugin form sends it is
  **UNPROVEN**.
- impeccable: `audit`, `harden` (error and empty states, validation, overflow),
  `distill` (simplify), `polish`
  (https://www.mintlify.com/pbakaus/impeccable/usage/commands-overview;
  secondary source, UNPROVEN in detail).
- Storybook MCP: a component manifest so agents reuse components
  (https://storybook.js.org/docs/ai/mcp/overview). Artist's inventory already
  fills this role without requiring Storybook.
- shadcn registries, an Artist README opt-in: vendor says items are JSON data
  (https://ui.shadcn.com/docs/registry/namespace); third-party write-ups flag
  injection through untrusted registries
  (https://dev.to/ademkouki/the-risk-of-registry-injection-attacks-with-shadcn-4cjl;
  UNPROVEN proof of concept).

**Practice and evidence**
- axe finds a minority to a bare majority of issues: Deque, self-reported,
  57.38% by volume and 16 of 50 WCAG 2.1 AA criteria
  (https://www.deque.com/automated-accessibility-coverage-report/). Tab order and
  focus traps are outside it.
- axe `target-size` (WCAG 2.2 SC 2.5.8) is `impact: serious`, `enabled: false`
  (https://raw.githubusercontent.com/dequelabs/axe-core/develop/lib/rules/target-size.json),
  so enabling it feeds straight into verify's exit 1 (`scripts/verify.mjs:95-97`).
- Agent-built sites: 0 of 90 violation-free; accessibility skills helped but did
  not fix it and functional correctness regressed
  (https://arxiv.org/pdf/2611.29822; conclusion only read, UNPROVEN in detail).
- LLM code and XSS: Veracode Fall 2026, mean CWE-80 pass rate 18%
  (https://www.veracode.com/blog/fall-2026-genai-code-security/); benchmark
  tasks in four languages, not UI-specific. React and Vue escape by default, so
  the UI residue is the escape hatch
  (https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html).
- AST-accurate rules already exist: `react/no-danger`, `react/jsx-no-script-url`
  (https://oxc.rs/docs/guide/usage/linter/rules/react/no-danger), `vue/no-v-html`
  in the recommended preset (https://eslint.vuejs.org/rules/no-v-html).
- `target="_blank"` implies `noopener` in current browsers
  (https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/noopener),
  so one of the three smells ARCH-PLUGIN-18 names is largely obsolete.

**Approaches**
| | approach | fit here |
|---|---|---|
| A | Prose pack (states, forms, keyboard, secure defaults) | Cheap, unmeasured; overlaps the dependency Artist already has. Only small and behind an A/B |
| B | Deterministic static smells in `reuse-check.mjs` | Fits "scripts measure"; regex is a worse copy of linter rules; self-clearable by justification |
| C | Runtime checks in `verify.mjs` (target size, keyboard pass) | Fits; must merge with `create-craft-ceiling` rec 2; flake and cap risk |
| D | Ship a component and layout kit | Contradicts reuse-first and stack-neutrality. Reject |
| E | Delegate to the target's linter | Right layer for sinks; depends on the target's setup |
| F | Do nothing | Leaves a verified inconsistency in the plugin's own supply chain |
| G | Dependency hygiene only | Smallest change that fixes the one proven defect |

**Fits this repo:** G now, then a baseline, then C merged into the existing
capture idea, then B as report-only with E as the recommended fix.

## Critique
- **Steelman** — The gate partly passes on evidence nobody sees: the rubric
  awards Accessibility 4 for visible focus and sound labels (`rubric.md:37`)
  from default-state screenshots. Security has no enforcement: `create`, which
  writes the code, has no security step. The machinery to add a check exists
  (`scripts/reuse-check.mjs:53-58`, seeded fixtures). Peers leave security open.
  And one inconsistency exists today: a range-pinned dependency with default-on
  telemetry in a plugin whose rules demand exact pins and telemetry off.
- **Strongest case against** — There is no evidence Artist output contains these
  defects: the only run data is rubric scores from 9 rounds in 2 projects
  (`create-craft-ceiling.md:77-110`). A security gate the builder can clear
  itself is theatre: "A reason is enough" (`skills/create/SKILL.md:36`), so the
  agent that wrote the sink writes the justification. And it adds stop criteria
  to a loop that already fails to converge on mobile.
- **Hidden assumptions** (each with a cheap test)
  1. Artist output contains these defects → run the candidate patterns
     report-only over existing Artist-built diffs.
  2. Prose changes behaviour → a 5-prompt A/B through `evals/create`.
  3. Enabling WCAG 2.2 checks is free → it is not; run `target-size` once on
     `scripts/fixtures/clean.html` and one real project and count.
  4. Switching axe to a tag set is neutral → it drops the best-practice rules
     that run today; enable `target-size` per rule instead and diff the ids.
  5. A keyboard pass is deterministic → run it 20 times on a fixture with a
     dialog and measure flake.
- **Failure modes** — cap exhaustion, so users learn to ignore "unmet" lists;
  regex false positives leading to reflexive justifications; longer verify
  rounds; false assurance ("Artist security-checked this" for a four-pattern
  scan) blurring the hand-off to `security-auditor`; the smell list ageing as
  `rel=noopener` already has; with `^1.0`, a dependency update changing guidance
  and telemetry with no Artist release.
- **Kill criteria** — baseline finds none of the defect classes (keep
  recommendation 1 only); cap-hit rate rises materially or verify runtime more
  than doubles; keyboard-pass flake over about 2% on fixtures; more than about
  20% of sink findings are false positives; the prose pack shows no blind A/B
  improvement.
- **Cheaper alternatives** — F (do nothing) is defensible for B and C but not
  for G. G alone is a very small change. The smallest useful slice is
  recommendations 1–3 below.

## Disputed
- **Critic: "Drop simplicity as a rule or gate."** Softened, not dropped. Agreed
  it cannot be a ninth rubric dimension (ARCH-PLUGIN-12) or a blended score
  (ARCH-PLUGIN-40) and has no measurable definition of its own. Counter-evidence
  that it need not vanish: Artist already measures its concrete proxies (new
  components, new packages, near-duplicates; `skills/create/SKILL.md:68`,
  `scripts/reuse-check.mjs:168-177`). Recommendation 6 names those as the
  simplicity bar instead of inventing a new one.
- **Critic: tracker "nothing in flight" UNPROVEN.** Resolved by root: every
  ledger row read (`docs/plans/TRACKER.md:10-59`), all COMPLETE or CANCELLED.
- **Critic: `CHANGELOG.md:6` Vue support unchecked.** Resolved by root: the line
  was read and says Vue and Nuxt support in `inventory.mjs` and `reuse-check.mjs`.
- Otherwise none. Root re-verified the critic's novel claims: `target-size`
  metadata at the axe-core URL above; the justification path at
  `scripts/reuse-check.mjs:53-58`; no plugin-dependency rule
  (`plugin.rules.md:13` is the only `dependencies` rule).

## Recommendations
1. **Fix the plugin's own supply chain first (independent, small).** Add an ARCH
   rule for plugin dependencies. Document the `modern-web-guidance` telemetry
   opt-out in the README beside the install steps. Decide exact pin versus
   range. Confirm whether the plugin form calls the telemetry-sending CLI.
2. **Baseline before any gate.** Seed fixtures with each defect class, run the
   candidate checks report-only, and run them over existing Artist-built diffs.
   The result decides whether recommendations 3–5 happen at all.
3. **Merge observability into `create-craft-ceiling` recommendation 2.** One
   `report.json` schema bump (ARCH-VERIFY-02) covering dark and focus captures,
   `target-size` enabled per rule, and a keyboard pass (reachable, focus
   visible, no trap). Report the new measurements as advisory for one release
   before they can fail a run.
4. **Security sinks: report, never self-clear.** Unsafe HTML sinks
   (`dangerouslySetInnerHTML`, `v-html`, `innerHTML`) and `javascript:` URLs in
   the diff are listed in `reuse.json` and `review.html` as "needs human
   review". A justification never turns one into conforming. Put the step in
   `create`, which writes the code, and recommend the target's own linter rule
   as the durable fix. Amend ARCH-PLUGIN-18 and -24 together.
5. **Trim the smell list.** Drop `target=_blank` rel from ARCH-PLUGIN-18 and
   `optimise`.
6. **Simplicity: name the existing proxies, add nothing.** State in `create`
   that new components, new packages and near-duplicates are the simplicity
   bar; no score, no dimension.
7. **Guidance: point, do not copy.** At most about 40 lines on states, forms,
   keyboard and long content, on demand, with the missing Vue/Nuxt section, and
   only if the A/B shows an effect. Refer to `modern-web-guidance` for platform
   detail instead of restating it.
8. **Cut:** a component or layout kit (D), a security or simplicity rubric
   dimension, switching axe to a tag set, and any new agent, skill or hook.

## Open questions
- Which reading is meant: tighten what Artist generates in target projects, or
  ship a kit inside the plugin? UNANSWERED. Assumed the first; the second is
  alternative D and is not recommended.
- May the candidate checks be run over the Gleam and Loost-Gallery diffs for
  the baseline (recommendation 2)? UNANSWERED. Earlier permission covered run
  scores only (`create-craft-ceiling.md:167-168`), so they were not read here.
- `modern-web-guidance`: exact pin or keep `^1.0`? UNANSWERED. Recommended: keep
  the range only if the telemetry opt-out is documented and a rule records the
  exception.
- Does the plugin form of `modern-web-guidance` send telemetry? UNPROVEN.

## Next step
`/craftsman:architect ui-robustness-security-bar --deep` (cross-cutting: four
decided rules and two schemas), scoped to recommendations 1–2 first.
Recommendation 3 should be architected together with `create-craft-ceiling`, not
separately.
