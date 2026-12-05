> **Human reference.** The loop never reads this file. What it enforces lives in
> [`directions.rules.md`](./directions.rules.md); if the two disagree, the rules file wins
> and `/architect --update directions` should be run.

# Directions architecture
_Last verified: 2026-12-05 at `a040e97` · Source idea: [design-directions](../ideas/design-directions.md)_

## In plain English
`create --directions` adds one optional step before artist builds anything.
Claude names the project's current design concept, citing evidence. It then
writes three to five contrasting directions, each taken from a fixed list of
ten design schools, and at least one of them is deliberately ambitious. Each
direction is only a set of token values: colours (light and dark), type,
shape and depth, motion, and density.

A script, `scripts/directions.mjs`, turns those values into one offline HTML
page that shows each direction as a finished sample screen next to the
current design. On that page you can pick a base direction and then take
palette, type, shape and motion from any direction, with a live preview. The
page also shows the token diff and every component and file the change would
reach.

You copy a short pick line back into chat. The script checks it and writes
`pick.json`. `design-system` applies the pick once to the current theme, so
the same component changes the same way on every page. `create` then builds
through its normal measured loop.

## How it fits
```mermaid
flowchart LR
  U[user: create --directions] --> C[skills/create + references/directions.md]
  C -->|reads, judgement + evidence| DM[(docs/design/DESIGN.md)]
  C -->|writes perspectives| DJ[(.artist/directions/ts/directions.json)]
  DJ -->|each token on its axis, each value its token's kind| S[scripts/directions.mjs]
  DM -->|design-md.mjs| S
  INV[(docs/design/inventory.json)] -->|tokensUsed + usage| S
  RJ[(.artist/audit/reuse.json --all)] -.optional.-> S
  F[(scripts/assets/fonts + fonts.json)] --> S
  S --> H[directions.html + fonts/]
  H -->|user copies pick line| C
  C -->|directions.mjs --resolve| P[(pick.json: tokenDiff, contrastWarnings, impact, wontCarry)]
  P --> DS[skills/design-system init step 8]
  DS -->|accepted diff| TF[(DESIGN.md + token files: current theme)]
  TF --> L[create loop: verify + reuse-check + design-critic, same gates]
```

## Decisions
| id | decision | why | rejected alternatives |
|---|---|---|---|
| ARCH-DIRECTIONS-16 (supersedes 01) | Opt-in `create --directions`, procedure in a reference pack | ARCH-PLUGIN-07 fixes four skills, and the directions step never edits the Loop or Stop condition (their text is pinned by sha256 and re-pinned only by a plan that changes the loop on purpose) | a new `explore` skill (needs an amendment); offering it on every new page; always on (cost) |
| ARCH-DIRECTIONS-02 | Fixed ten schools in a `SCHOOLS` constant, mirrored in directions.md | the user ruled out custom schools; one owner plus a test stops the list drifting | free-form styles; an opt-in UI/UX Pro catalogue as the source |
| ARCH-DIRECTIONS-03 | Current plus 3–5 directions, distinct, at least one ambitious, written in-session | homogenisation research says to present contrasting alternatives; one agent and one critic per round (ARCH-PLUGIN-09/42) | a council of agents (blocked on root-only hosts, N× cost); a critic call per direction |
| ARCH-DIRECTIONS-04 | Current values come from DESIGN.md via design-md.mjs; the concept name is a judgement | numbers and values come from scripts (ARCH-VERIFY-18) | the model retyping current tokens; an automatic style classifier (no reliable method found) |
| ARCH-DIRECTIONS-05 | directions.json maps existing or proposed token names, light and dark | a pick must land as a theme diff (ARCH-PLUGIN-35), and markup cannot be mixed | directions as generated HTML; layout as a mixable axis |
| ARCH-DIRECTIONS-06 | One script renders a fixed sample screen in three views | deterministic, testable, about 1× cost, no app build | N real page builds (0xdesign-style); a temporary dev route; a canvas tool |
| ARCH-DIRECTIONS-07 | _Superseded by ARCH-DIRECTIONS-15_ | | |
| ARCH-DIRECTIONS-08 | Contrast is computed and warns, never blocks | user choice; axe in the create loop still gates the built result | blocking the render until fixed |
| ARCH-DIRECTIONS-09 | The pick comes back as a validated pick line → `pick.json` | ids only, so pasted text cannot inject values; rebuilt deterministically | a downloaded pick.json; both line and download; a local server |
| ARCH-DIRECTIONS-10 | Applied once to the current theme by design-system (init step 8) | project-wide carry-over by variables, one owner of DESIGN.md (ARCH-PLUGIN-14/38) | a new `data-brand` theme per pick; editing per page |
| ARCH-DIRECTIONS-11 | Impact from the inventory join; "won't carry" only from reuse.json | existing deterministic data; findings come only from reuse-check (ARCH-VERIFY-18) | the model listing affected files; grepping in the renderer |
| ARCH-DIRECTIONS-12 | Bundled OFL woff2 fonts with a sha-pinned manifest | no network allowed; real typefaces make the type axis judgeable | a Google Fonts exception; system fallbacks only |
| ARCH-DIRECTIONS-13 | node --test suite plus a create eval case | repo convention (ARCH-VERIFY-11, ARCH-PLUGIN-20) | manual checks |
| ARCH-DIRECTIONS-14 | Starts after component_token_literals and skill-create-optimise (met); component formats inventory cannot parse (`.svelte`, `.astro`, `.marko`, `.riot`), found by a bounded project walk, show impact as unsupported, never zero, including when the walk stops at its limit | the "won't carry across" list depends on it, and they share SKILL.md files; inventory never lists those files, so only a walk can see them | starting in parallel (merge conflicts, an empty warning list); trusting inventory contents alone (the unsupported branch never fired) |
| ARCH-DIRECTIONS-15 | Self-contained page, strict CSP, escaping, CSS value grammar that names every accepted form (rgba/hsla, `deg`, bare numbers, `cubic-bezier()`, easing keywords, `inset`); colour functions take numeric arguments only | token values are untrusted, and a style attribute is an injection sink; motion, type and shape tokens need these safe forms, and the rule must match the code | allowing arbitrary CSS strings; a page with no script (pick & mix needs JS); keeping the shorter 07 list (rule and code disagree) |
| ARCH-DIRECTIONS-17 | Each axis holds only its own kind of token, and a value keeps the kind of the token it replaces; a known Type or Motion row binds by its DESIGN.md table, other tokens by the words of their name, and a Motion row holding `0` takes only `0` or a duration | a mixed pick lands as one theme diff, so a font family on a type size or a duration on a length would break the built page; the table is a better witness than a name for rows that have one, but the Spacing table also holds the radius rows, so those still go by name | checking the value grammar alone (a family passes it on any token); binding every token by name (a Type row called `text.release` would fall off its axis); making a bare `0` a duration (it is not a CSS time) |
| ARCH-DIRECTIONS-18 | Fonts travel as `font.family.body` and `font.family.heading` tokens on the type axis, defaulting to the school's pair, read from one function, and a type pick carries them in `tokenDiff` | the preview, the specimen, the copied files and `pick.json` previously disagreed (a pick showed bold-block's fonts but its diff was a size change); the name follows the DESIGN.md Type scale rows | a separate fonts field in `directions.json`; leaving fonts out of the diff and re-deriving them in design-system |

Inherited and not changed by this step: ARCH-PLUGIN-07/09/42/43 (skills, agent, critic),
ARCH-PLUGIN-14/38 (only design-system writes DESIGN.md and token files, after
you accept a diff), ARCH-PLUGIN-24/28 (the stop condition and motion rules
apply to the ambitious pick too), ARCH-PLUGIN-35 (Themes, light and dark),
ARCH-VERIFY-11/18/23 (test runner, numbers from scripts, inventory schema).
ARCH-DIRECTIONS-07 is amended by ARCH-DIRECTIONS-15 (2026-10-28, after review round 1).

## Data & flows
```mermaid
sequenceDiagram
  participant U as User
  participant C as create (--directions)
  participant S as directions.mjs
  participant DS as design-system
  C->>C: read DESIGN.md, name the current concept (with evidence)
  C->>C: write directions.json (3–5 schools, at least one ambitious)
  C->>S: render --directions --project
  S-->>C: .artist/directions/ts/directions.html (+ contrast warnings)
  U->>U: compare final results, pick & mix
  U->>C: paste "artist-pick v1 base=… palette=… type=… shape=… motion=…"
  C->>S: --resolve "<line>"
  S-->>C: pick.json (tokenDiff, contrastWarnings, impact, wontCarry)
  C->>DS: propose tokenDiff
  DS->>U: show the diff for DESIGN.md and token files
  U->>DS: accept
  DS->>DS: apply to the current theme, rerun inventory
  C->>C: normal build loop (verify, reuse-check, critic) up to 3 rounds
```
Ownership: `directions.json`, `directions.html` and `pick.json` are run
artefacts under `.artist/directions/<ts>/`, in the folder design-system offers
to gitignore. DESIGN.md and the token files stay design-system's alone.

## Trade-offs & known limits
- The sample screen is representative, not your real pages. You see the pick
  on real pages in the first `create` round after it is applied. Rendering
  directions on real pages (as candidate `data-brand` themes) is deferred
  until there is evidence people want it.
- Only token axes can be mixed. Layout density and component treatment come
  from the base direction and are limited to token-expressible values.
  Structural layout changes are still `create`'s job.
- Contrast warnings don't block, so a low-contrast pick can reach `create`,
  where axe fails it and the loop spends rounds fixing it.
- Bundled fonts add about 1.5 MB to the plugin and need their licence files
  and sha256 kept current.
- The impact list is only as good as the inventory (Vue/Nuxt included).
  Svelte, Astro, Marko and Riot components are found by a bounded walk of the
  project and marked unsupported instead of showing zero.
- Contrast is not computed for gradient or `var()` values; the page shows a
  "not checked" badge for those pairs instead of an all-pass note.
- React Native projects get a web approximation of their theme.
- Names the validator has not seen are matched by their words, not by a name grammar. Radius, shadow and border patterns still match inside a name
  (`round` in `background`), and a name that mixes a gap word with a motion, radius, shadow or border word can sit on `base` and on that other axis. These
  are recorded as follow-ups in `docs/plans/scrutinise-investigate-directions-token-kind.md` and never reach CSS or HTML (names pass `cssVar` and `esc()`).

## Glossary
- **School**: one of the ten fixed design styles a direction starts from.
- **Ambitious school**: glassmorphism, retro-futurist or aurora, the
  "showcase" slot, held to the same gates.
- **Direction**: a school adapted to the project, written as token values per
  axis.
- **Axis**: palette, type, shape & depth, motion (mixable); base (not
  mixable). Each holds only its own kind of token: palette colours, type the
  Type scale and fonts, shape radius, shadow and borders, motion durations
  and easings, base spacing and component tokens.
- **Font token**: `font.family.body` or `font.family.heading`, a type-axis
  token holding a font family; the school's pair when a direction sets none.
- **Pick line**: the one-line `artist-pick v1 …` record copied from the page
  back into chat.
- **Won't carry across**: a component that hard-codes values instead of using
  tokens, so it won't follow the pick.
