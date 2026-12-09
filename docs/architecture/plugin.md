> **Human reference.** The loop never reads this file. What it enforces lives in
> [`plugin.rules.md`](./plugin.rules.md); if the two disagree, the rules file wins
> and `/architect --update plugin` should be run.

# Plugin architecture
_Last verified: 2026-12-09 at `9bfc71d` · Source ideas: [artist-ui-plugin](../ideas/artist-ui-plugin.md), [design-doc-uniformity](../ideas/design-doc-uniformity.md), [ui-robustness-security-bar](../ideas/ui-robustness-security-bar.md), [create-craft-ceiling](../ideas/create-craft-ceiling.md)_

## In plain English
Artist is a Claude Code plugin that designs, builds and polishes UI for web
(React/Next.js/Tailwind) and mobile (Expo/React Native) projects. It differs from
using Anthropic's `frontend-design` skill plus Playwright on their own in three
ways:
- **A project design system.** It records one in `docs/design/DESIGN.md`.
- **It refines.** It renders what it built, has an isolated critic score the
  screenshots against a fixed eight-point rubric, and refines until every score
  is at least 4/5 (at most 3 rounds).
- **It measures.** Accessibility and Core Web Vitals come from a deterministic
  script, not from the model's impression.

It is made only of skills and one read-only agent, with no hooks. It runs on its
own and inside craftsman projects without tripping craftsman's guards.

## How it fits
```mermaid
flowchart LR
  U[user] -->|/artist:design-system| DS[skills/design-system]
  U -->|/artist:create| CR[skills/create]
  U -->|/artist:verify| VE[skills/verify]
  U -->|/artist:optimise| OP[skills/optimise]
  DS -->|sole writer| DM[(docs/design/DESIGN.md)]
  CR -->|reads| DM
  OP -->|reads| DM
  CR -->|refs on demand| REF[references/web.md · mobile.md · rubric.md]
  CR --> VS[scripts/verify.mjs]
  VE --> VS
  OP --> VS
  VS --> RUN[(.artist/runs/ts/ report.json · png · review.html)]
  CR -->|1 dispatch per round| CRIT[agents/design-critic · Read, Glob]
  CRIT -->|reads| RUN
  VS -. diagnose failures .-> MCP1[playwright MCP 0.0.83]
  VS -. diagnose failures .-> MCP2[chrome-devtools MCP 1.12.0]
  DM -. read by .-> UIR[craftsman ui-ux-reviewer]
```

## Decisions
| id | decision | why | rejected alternatives |
|---|---|---|---|
| ARCH-PLUGIN-01 | Skills only, no `commands/` | official guidance prefers skills for new plugins | flat commands |
| ARCH-PLUGIN-02 | No hooks in v1 | cannot collide with craftsman's PreToolUse/PostToolUse guards | format/lint hooks |
| ARCH-PLUGIN-03 | No dependency on craftsman | owner requirement: independent | declare `dependencies` |
| ARCH-PLUGIN-04/05 | Two pinned MCPs, headless, isolated, telemetry off | owner chose thin core; supply-chain and token cost | bundling all 16 |
| ARCH-PLUGIN-06 | Keys only via sensitive `userConfig` | keeps secrets out of files | env vars in `.mcp.json` |
| ARCH-PLUGIN-07/08 | Four workflow skills plus web/mobile reference packs | owner chose web and mobile from day one; packs load only when needed | one giant skill; separate mobile plugin |
| ARCH-PLUGIN-09/42/43 (42 supersedes 10, 43 supersedes 11) | Isolated read-only critic attempted once in every round; its rubric is a staged in-project copy; a NOT ISOLATED round records why (`isolationReason`) | reduces self-grading bias; passes craftsman's guard via a `builtinAgents` line at the session's git root; craftsman's unit-scope guard denies reads outside the project; 8 of 11 recorded rounds were self-graded for these two reasons | in-session self-critique; a rubric read from the plugin cache; skipping the attempt after one block |
| ARCH-PLUGIN-12/24 | Fixed 8-dimension rubric; stop at all ≥4 + axe 0 serious + LCP ≤2.5 s + CLS ≤0.1 + stable CWV + 0 unjustified reuse-check findings (components, layouts, colours, packages, spacing, motion, reduced-motion), max 3 rounds (24 supersedes 13) | owner chose this bar; turns "great" into something checkable | avg ≥4.5 with 5 rounds; avg ≥3.5 with 2 rounds |
| ARCH-PLUGIN-14/22 | `design-system` is sole writer of DESIGN.md, which now inventories Components and Layouts (name, path, use) beside the colour tokens (22 supersedes 15) | one source of truth shared with craftsman's reviewer; reuse needs a list to check against | every skill edits tokens |
| ARCH-PLUGIN-23 | Reuse existing components, layouts, colours and installed npm packages (e.g. chart.js) wherever they fit; anything new, including a new dependency, needs a one-line justification (23 supersedes 16) | owner asked that the AI use what exists, within reason; the justification is the "within reason" | prose instructions plus critic only; advisory-only check |
| ARCH-PLUGIN-17 | Page content is untrusted data | prompt-injection via rendered pages | — |
| ARCH-PLUGIN-18 | `optimise` limited to measured perf/a11y plus UI-level security smells | craftsman already has security/dependency auditors | a second security auditor |
| ARCH-PLUGIN-19 | Own marketplace in this repo | independence from craftsman releases | add to craftsman-marketplace |
| ARCH-PLUGIN-20 | `validate --strict` plus evals per skill | catches manifest drift; regression net | manual testing |
| ARCH-PLUGIN-21 | Other 7 integrations as README snippets | opt-in per project, nothing runs by default | bundling |

## Data & flows
```mermaid
sequenceDiagram
  participant U as user
  participant C as create skill
  participant V as verify.mjs
  participant K as design-critic
  U->>C: /artist:create "pricing page"
  C->>C: read DESIGN.md + web/mobile pack
  loop round 1..3
    C->>C: write/refine UI code
    C->>V: run against localhost URL
    V-->>C: report.json + screenshots
    C->>K: screenshots + report + DESIGN.md + rubric
    K-->>C: 8 scores with reasons
    alt all ≥4 and measured thresholds met
      C-->>U: done + review.html
    end
  end
  C-->>U: cap reached: unmet criteria + review.html
```

**Cross-repo work (craftsman, planned as a separate project step):**
`agents/ui-ux-reviewer.md` and `skills/design-review/SKILL.md` load
`docs/design/DESIGN.md` when present. `EXTENDING.md` documents adding
`"artist:design-critic"` to `execution.builtinAgents`. No guard code changes.

## Trade-offs & known limits
- **Mobile verification.** The browser only sees mobile screens through Expo web.
  Native-only screens get guidance and critique of manual screenshots, not
  measurements.
- **Cost per page.** Three rounds roughly triples the cost of a single pass.
  Revisit the cap if pages routinely need all three.
- **Pinned MCPs drift stale.** Bump them deliberately, with an eval run.
- **Critic in craftsman projects.** It needs the `builtinAgents` line in the
  `craftsman.config.json` at the session's own git root (craftsman reads no parent
  repo's config, so a submodule needs its own). `scripts/critic-prep.mjs` warns
  before round 1 when it is missing and stages the rubric inside the project.
  Without the line, rounds run NOT ISOLATED and say why.

## Glossary
- **Round**: one build → measure → critique pass.
- **NOT ISOLATED**: the critique ran in the building session, not a fresh agent; the round records `isolationReason` (`allowlist-missing`, `no-config-at-root`, `config-unreadable`, `scope-blocked`, `unreadable-input`, `malformed-reply`, `dispatch-failed`).
- **CWV**: Core Web Vitals (LCP, CLS).
- **Token**: a named design value (colour, size, spacing) in DESIGN.md.

## Amendment 2026-10-25: design depth, white-labelling, consistency, motion
Asked for after the first build: artist should know and maintain every component, layout and schema, use colours as variables so a product can be re-branded, keep one consistent design across the platform, and treat animation as part of the design.

```mermaid
flowchart LR
  DS[skills/design-system] -->|init / audit| INV[scripts/inventory.mjs]
  INV --> IJ[(docs/design/inventory.json)]
  INV -->|marked sections| DM[(docs/design/DESIGN.md format 2)]
  DS -->|audit| RC[scripts/reuse-check.mjs --all]
  RC --> CR[(docs/design/consistency.md)]
  CRE[skills/create] --> RC2[reuse-check changed files]
  OPT[skills/optimise] --> RC2
  DM -->|semantic tokens, themes, motion| CRE
```

| id | decision | why | rejected alternatives |
|---|---|---|---|
| ARCH-PLUGIN-25 (supersedes 22) | DESIGN.md format 2: primitives, semantic tokens mapped to CSS variables, one or more brand themes (light and dark), motion tokens, and generated Components / Layouts / Schemas / Packages sections | white-labelling is a theme swap; the inventory is generated so it cannot drift | literal tokens only; one brand only; hand-maintained inventory |
| ARCH-PLUGIN-26 (supersedes 23) | Reuse components, layouts, schemas, semantic tokens and installed packages; colours, spacing and motion only through tokens outside the definition files | a hard-coded value that equals today's brand colour breaks the next re-brand | allowing literals that match a token |
| ARCH-PLUGIN-27 | design-system runs inventory.mjs on init and audit; audit runs reuse-check --all and writes docs/design/consistency.md | keeps the whole platform consistent, not just the files a run touched | changed files only |
| ARCH-PLUGIN-28 | Animated components use motion tokens and a reduced-motion fallback | animation is a design decision and an accessibility requirement | guidance only; video capture of motion |

**Trade-off:** strict literal checks will flag existing code on the first `audit`. That is the point of the consistency report, and each item can be fixed or justified.

## Amendment 2026-10-25: design doc, decisions, variables-first, uniformity ratios
Source: [design-doc-uniformity](../ideas/design-doc-uniformity.md). The owner asked for a browsable design doc of every UI decision, a record of *why* each choice was made, a token model where one variable change restyles the whole product (Tailwind's single-source `@theme` plus Bootstrap's per-component variables, as patterns, not dependencies), and a measure of how uniform the UI is.

```mermaid
flowchart LR
  DS[skills/design-system] -->|1 init/audit| INV[scripts/inventory.mjs]
  DS -->|2 audit| RC[scripts/reuse-check.mjs --all]
  DS -->|3 init/audit| DD[scripts/design-doc.mjs]
  INV --> IJ[(inventory.json)]
  RC --> RJ[(.artist/audit/reuse.json schema 3)]
  RJ --> CM[(consistency.md: findings + ratios)]
  DM[(DESIGN.md + Component tokens + Decisions)] --> DD
  IJ --> DD
  RJ -->|--reuse| DD
  DD --> HTML[(docs/design/design-system.html)]
  DS -. proposes diff, user accepts .-> TF[(tokens.css / @theme / --bs-*)]
```

| id | decision | why | rejected alternatives |
|---|---|---|---|
| ARCH-PLUGIN-29 (supersedes 25) | DESIGN.md stays format 2 and gains two optional sections: Component tokens (Bootstrap-style, only for components with variants or brand overrides, each aliasing a semantic token) and Decisions (`id, decision, why, date, supersedes`). On-scale Tailwind v4 spacing multiples count as token use; breakpoints remain literal | additive, so no project has to re-run init; restyle one component without touching others; rationale stops "fixes" to deliberate choices | format 3 (forces every project through the rerun path); a component token for every component (variable bloat); only named spacing tokens conform (nearly every Tailwind project fails) |
| ARCH-PLUGIN-30 (supersedes 27) | init and audit also regenerate the HTML doc; audit's consistency.md shows a four-number ratio per category beside the findings | the team doc can't drift silently; counts mean something only with a denominator | HTML on demand only; counts without totals |
| ARCH-PLUGIN-31 | Only design-system (via design-doc.mjs) writes the committed `docs/design/design-system.html`; no live-tweak panel yet | same single-writer rule as DESIGN.md; a JS-free page has the smallest injection surface | gitignored `.artist/design/` output; live-tweak panel in slice 1 |
| ARCH-PLUGIN-32 (superseded by 38) | init proposes token-file diffs and applies them only on acceptance; nothing ever executes project config | owner wants variables everywhere without the plugin silently editing code; executing `tailwind.config.js` would run untrusted code | init owns and regenerates token files; document only |
| ARCH-PLUGIN-33 | Decisions proposed by init with evidence, confirmed by the user, append-only via `supersedes`; deprecations worded `Deprecate <Name>` | ADR-style history; inventory's existing deprecation scan reads these rows, so the wording makes it intentional | human-written only; excluding Decisions from the deprecation scan |
| ARCH-PLUGIN-34 | Ratios never gate `create`, never reach the critic, never blend into one score; justified ≠ conforming | Goodhart: a single gameable number distorts the loop | one 0–100 score; ratios as a stop criterion |

**Trade-offs:**
- Tailwind v3 (JS config) projects are not supported as a token source; init points them to `@theme` (see the deep-review amendment below).
- The committed HTML changes whenever the inventory changes. That is by design, because it is deterministic and has no timestamp churn.
- Whether teammates actually open the HTML is unproven. If nobody uses it within a month, stop committing it (the idea's kill criterion).

**Rollout:** three slices, each revertible on its own:
1. HTML doc + Decisions.
2. Token resolver, Component tokens and init's proposal step. A half-day spike first checks whether a `var()`-only reference makes Tailwind emit a theme variable; `@theme static` is the safe default either way.
3. Ratios and `reuse.json` schema 3.

The plugin version goes to 0.2.0.

## Amendment 2026-10-25 (deep review): Tailwind v4 only, strict component tokens, testable checks
Source: an isolated `/architect --deep` review of the design-doc-uniformity rules against the code, plus four owner decisions. It supersedes ARCH-PLUGIN-29..34 with 35..40 and adds 41. Intent is unchanged; the edits remove v3, settle what the review found ambiguous, and make each `check:` mechanical.

```mermaid
flowchart LR
  TW[Tailwind v4 @theme / @theme static] --> V[(CSS variables on :root)]
  BS[Bootstrap --bs-* overrides] --> V
  V --> SEM[Semantic tokens]
  SEM --> CT[Component tokens<br/>--button-padding-x → space.4]
  CT --> C[Components]
  SEM --> C
  CFG[tailwind.config.* / @config] -. "not parsed: init proposes @theme" .-> TW
```

| id | decision | why | rejected alternatives |
|---|---|---|---|
| ARCH-PLUGIN-35 (supersedes 29) | Type scale, Spacing and Motion may carry an optional `variable` column (else bound by naming convention). Every component with variants needs a Component tokens block, and a missing block counts `unjustified` in its ratio. Numeric spacing counts only for `p*`/`m*`/`gap*`/`space-x\|y` | owner wants every variant component restyleable by variable; "MAY" alone left a variant component with no block neither conforming nor failing | required `variable` column (forces every DESIGN.md to migrate); counting only existing blocks (a project with none shows 0/0) |
| ARCH-PLUGIN-36 (supersedes 30) | design-doc runs once per mode: after inventory on init, after consistency.md with `--reuse` on audit | the old wording read as two runs on audit | rendering twice |
| ARCH-PLUGIN-37 (supersedes 31) | the HTML has no `<script>` element at all and carries a strict CSP meta | "no script that mutates styles" could not be checked mechanically; a CSP adds defence in depth at no cost from `file://` | allowing non-mutating scripts |
| ARCH-PLUGIN-38 (supersedes 32) | Tailwind is v4 CSS-first only. init proposes semantic tokens in `@theme static`, so aliased variables always exist. A JS config or `@config` gets a "not parsed, use `@theme`" note | owner decision; v4 does not auto-load JS configs (tailwindcss.com/docs/upgrade-guide); only used variables are emitted unless `static` (tailwindcss.com/docs/theme) | static parse of v3 `theme.extend`; relying on `var()` counting as a use (unverified) |
| ARCH-PLUGIN-39 (supersedes 33) | `Deprecate <Name>` must be the exact decision cell; init converts prose deprecations into such rows | the old scan matched any line containing "deprecated" and a component name (`inventory.mjs:90`), so "Modal is deprecated in favour of Dialog" deprecated both | keeping the loose prose scan |
| ARCH-PLUGIN-40 (supersedes 34) | adds that advisory lists are never counted; the HTML shows ratios only when `--reuse` was given | init has no reuse.json, so the old check was untestable on init | — |
| ARCH-PLUGIN-41 | the skills, template and eval describe Tailwind only as v4 `@theme` | `skills/create/references/web.md:11` and `evals/design-system/prompt.md:7` still teach a v3 JS config | keeping v3 examples as "also works" |

**Trade-offs:**
- Strict component tokens will show many `unjustified` items on the first audit of an existing project. That is intended; each can be fixed or justified.
- Dropping the prose deprecation scan changes behaviour for existing DESIGN.md files. init's proposed `Deprecate` rows are what keep this from being silent.

## Amendment 2026-12-09: extend before new, component-level security, registries
_Verified at `a1d0b5b` · Source idea: [ui-robustness-security-bar](../ideas/ui-robustness-security-bar.md)_

Adds ARCH-PLUGIN-44, -45 and -46. No rule is superseded; the `create` Loop and Stop condition are unchanged.

**In plain English.** `create` and `optimise` already had to reuse what exists. They now follow a fixed order before making a component: reuse it, add a variant, add a slot, compose existing components, render from an existing kind list or schema through a registry, and only then create. Security is judged at the component: the reuse check lists raw-HTML sinks and dynamic-render sites, and the skills pass them to the user for review without calling anything secure. Rendering UI from data is a named pattern with its own reference file.

```mermaid
flowchart TD
  NEED[UI need] --> R1{inventoried component fits?}
  R1 -- yes --> USE[reuse as is]
  R1 -- no --> R2[add a variant]
  R2 --> R3[add a slot or children]
  R3 --> R4[compose existing components]
  R4 --> R5{kind list or schema exists?}
  R5 -- yes --> REG[render through a registry<br/>references/registry.md]
  R5 -- no --> NEW[create, with a justification]
  REG --> CHECK[reuse-check.mjs]
  NEW --> CHECK
  CHECK --> REVIEW[review.html: duplicates,<br/>Needs human review]
```

| id | decision | why | rejected alternatives |
|---|---|---|---|
| ARCH-PLUGIN-44 | A six-step ladder in `Reuse first`, governing component construction only | The owner named non-reusable components as a gap; "reuse what fits" gave no order and never said extend | A prop-surface limit or a "dynamism" score (no defensible number; ARCH-PLUGIN-40); putting it in the pinned Loop text |
| ARCH-PLUGIN-44 | Page and layout composition, type, colour and motion stay free | Reuse of components must not flatten design; creative design is owned by `create-craft-ceiling` | Folding creative design into this area (touches rubric, critic, captures and directions at once) |
| ARCH-PLUGIN-45 | Sinks and dynamic-render sites are reported, never block, never cleared | Owner decision 2026-12-09; a self-clearable gate is theatre and a blocking one traps sanitised sinks | Block until removed; block unless justified |
| ARCH-PLUGIN-45 | Component security lines live in `web.md` and `mobile.md`; the `target=_blank` smell stays | Platform detail belongs in the reference packs (ARCH-PLUGIN-07); `noreferrer` still has a use, and keeping it avoids amending ARCH-PLUGIN-18 | Dropping the smell; a script check for prop spreading (flags the shadcn idiom) or URL props (React 19 already errors) |
| ARCH-PLUGIN-46 | Registries are a first-class pattern in `references/registry.md` | Owner decision 2026-12-09, grounded in Gleam's closed component maps (`components/output/Body.vue:511-528`) | A guard rule only; leaving it to a later idea; listing registries in the inventory (schema bump, unreliable detection) |
| ARCH-PLUGIN-46 | Render from an existing kind list or schema whenever one exists | Owner decision 2026-12-09; Gleam hand-writes four connector forms and a per-kind ladder beside existing schemas | Only when kinds share a contract (the analyst's and root's recommendation); only when the user asks |
| ARCH-PLUGIN-46 | One closed map, explicit imports, one prop contract, a defined fallback, no data object spread | These are what keep a registry safe; Gleam's `tableOptions` spread (`Body.vue:438`) and its second dispatch in `BlockContent.vue` are the counter-examples | An allowlist of names alone (does not constrain props) |

**Trade-offs:**
- "Whenever a schema exists" removes duplication but can force unlike things through one contract. The ladder puts variants and composition first to limit that; if registries start growing per-kind special cases, revisit this choice.
- The ladder is prose. Whether it changes what gets built is unproven; an optional `evals/create` case can measure it without gating.
- Nothing here raises Distinctiveness. Unique and creative design is the next step: re-run `/idea` on `create-craft-ceiling`.
- This area now holds more than the 25-rule target; a later `/architect --update` should consider splitting it.

**Glossary:**
- *Ladder*: the fixed order of options tried before creating a component.
- *Registry*: a closed map from a kind (a value in data) to the component that renders it.
- *Prop contract*: the set of props every component in a registry accepts.

## Amendment 2026-12-09: a concept before building, a creative reference, and honest Motion scoring

Source idea: [create-craft-ceiling](../ideas/create-craft-ceiling.md). Rules: ARCH-PLUGIN-47 to -51 (ARCH-PLUGIN-28 is superseded by -47).

### In plain English

`create` output passed its gates but looked generic, and its motion was thin. Three things change.

1. **A concept comes first.** Before building, `create` writes two or three concepts. Each names one idea specific to the product, a layout composition and one signature interaction. A person picks one. The step is on by default.
2. **A creative reference guides the build.** A new file, `craft.md`, tells the builder to commit to the picked concept and to choose a composition, a type pairing and one purposeful interaction. It is written as steps to take, with no list of things to avoid, and it names no framework, font, colour or design school.
3. **Motion is scored from evidence.** The critic used to be told to judge Motion "from code", which it never receives. It now judges Motion from a list of the animations and interactions that `verify.mjs` finds, plus the DESIGN.md Motion section, and names what it relied on.

The reuse ladder (ARCH-PLUGIN-44) still governs how components are built. Concepts and `craft.md` cover page composition, type, colour and motion only.

```mermaid
flowchart TD
  A[create Setup 1-4: DESIGN.md, stack, critic-prep, URL] --> B{Skip the concept step?}
  B -- "--no-concept, concept in request, or one-component change" --> D[Reuse first: ladder]
  B -- no --> C[Step 5: write 2-3 concepts, person picks]
  C --> J[.artist/concept.json]
  J --> D
  D --> E[Loop: build, verify.mjs, reuse-check, critic]
  E --> F[report.json with motion block]
  F --> G[design-critic: screenshots, report.json, DESIGN.md, rubric]
  E --> H[Finish: rounds.json with concept, review.html]
```

### Decisions

| Decision | Why | Rejected |
|---|---|---|
| Concept step on by default, as Setup step 5 | Human choice against defaults is the best-supported remedy for generic output. Step 5 keeps the pinned Loop and Stop condition text untouched and the two tests that anchor Setup step 3 and the `--directions` lines passing. | Opt-in flag (recommended by the critic and by this review; the owner chose on by default). A new section. Any change to the Loop. |
| Skip only for `--no-concept`, a concept stated in the request, or a one-component change | A default human pick would otherwise stall unattended runs and add a turn to a request for a single button. The way it was skipped is recorded. | Auto-picking the first concept: it is no longer a human choice. Flag only: a button request would still ask. |
| Concepts recorded in `.artist/concept.json`, the pick copied into `rounds.json` | The pick must survive three rounds and context compaction, and `review.html` can show it. | Chat text only. A rendered page through the directions renderer, whose fixed sample cannot show layout. |
| With `--directions`, directions run first, then the concept | Directions choose tokens; the concept chooses idea, layout and interaction on the updated design system. | Making them mutually exclusive, which drops layout exploration in the runs that asked to explore. |
| `craft.md` is stack-neutral positive steps, linked from Setup, held to a doc test | Avoid-lists only move the model to another default. A test blocks framework, font, colour, duration and school names so it cannot harden into one look. Linking from Setup keeps it in force when the concept step is skipped. | Linking it only from `concepts.md`. Copying platform motion guidance instead of linking the installed guide. |
| Motion judged from the `motion` block of `report.json` and DESIGN.md | The old rule asked for evidence the critic cannot see. The block sits inside `report.json`, which is already one of the four brief inputs, so the brief and the pinned Loop text do not change. | A separate inventory file (breaks the pinned "four inputs" text). Builder-written motion notes (stated rationale often does not match the code). Frame or video capture (vision models read animation purpose poorly). |
| No motion block: judge from DESIGN.md and say so | Mobile manual-screenshot runs have no `report.json`. A cap at 3 would make their stop condition unreachable, which changes a gate. | Capping Motion at 3. |
| Critic reads only the paths in its brief | The critic can list files, and `concept.json` sits beside its inputs. | Relying on the brief alone. |
| Quality eval in `docs/evals/create-quality/`, baseline recorded first, run after the build | The owner chose to build before measuring. A baseline from isolated rounds on unchanged `create` keeps a comparison possible. It never gates. | Under `evals/create/`, where the plugin eval run may trip on a folder that is not a case. Baseline and eval before any change (recommended; not chosen). |

### Known limits and trade-offs

- **Built before measured.** Nothing shows the change helps until the eval runs. The earlier scores were mostly the builder grading itself, and no isolated round has been recorded since that was fixed.
- **Unattended runs stop at the pick** unless the caller passes `--no-concept`. There is no signal for "no person present".
- **The one-component skip is a judgement call** by the model. `pick.source` records `scope-skip` so it can be audited.
- **A house style is still possible.** The doc test blocks names, not taste. Only the eval's convergence check would catch it.
- **Mobile manual runs gain least.** They get the concept step and `craft.md`, but no motion inventory.
- **Rubric Motion scores are not comparable before and after**, because the anchor text changes. Only the blind pairwise comparison is valid across arms.
- **Order of work.** The reuse and component-security work (ARCH-PLUGIN-44 to -46, ARCH-VERIFY-30 and -31) lands first; it edits the same files.

### Glossary

- **Concept**: a short written proposal with one product-specific idea, one layout composition and one signature interaction.
- **Signature interaction**: the single interaction a concept is built around.
- **Frozen arm**: scores recorded from unchanged `create`, kept to compare against later.
- **Motion block**: the list of animations and interactions in `report.json`.
