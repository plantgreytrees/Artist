# Artist

Artist is a Claude Code plugin that designs, builds, measures and refines web and mobile UI until it meets a scored quality bar. It keeps one source of truth, `docs/design/DESIGN.md`, and measures every page with a script instead of guessing.

## Install

```
/plugin marketplace add GoogleChrome/modern-web-guidance
/plugin marketplace add plantgreytrees/Artist
/plugin install artist@artist-marketplace
```

Artist depends on Google Chrome's [`modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) plugin (`^1.0`), which keeps current web platform best practices in front of the agent while it builds and refines UI. Add its `googlechrome` marketplace first; installing Artist then installs the dependency automatically. From a shell, the equivalent is:

```
claude plugin marketplace add GoogleChrome/modern-web-guidance
claude plugin marketplace add plantgreytrees/Artist
claude plugin install artist@artist-marketplace
```

## Skills

| Skill | What it does |
| --- | --- |
| `design-system` | Derives, audits and maintains `docs/design/DESIGN.md` (tokens, components, layouts, packages) from your code. It is the only writer of that file. |
| `create` | Builds or refines UI against DESIGN.md in up to three measured rounds, scored by an isolated design critic and a reuse check. With `--directions [n]` it first names your current design concept, renders 3–5 contrasting directions from ten fixed schools in an offline `directions.html` (final result, specimen, pick & mix), and applies your pick through `design-system`. |
| `verify` | Measures a running page with `scripts/verify.mjs` (screenshots, axe, Core Web Vitals) and explains each failed threshold. |
| `optimise` | Fixes measured performance and accessibility failures and UI-level security smells. |

### Reuse rule

Reuse first: existing components, layouts, colours and installed npm packages come before anything new. Anything new, including a new dependency, needs a one-line justification and is proposed as an inventory or token addition.

Extend before new: before creating a component, `create` and `optimise` try, in order, to reuse an inventoried component as it is, add a variant, add a slot or children, compose existing components, and render from an existing kind list, field schema or column definition through a registry (`skills/create/references/registry.md`). Only then do they create one. This order covers how components are built; page and layout composition, type, colour and motion stay free.

`reuse-check.mjs` also catches clones: a changed component whose name is already inventoried at another path that still exists is reported as new, and each new component lists the inventoried components it duplicates (same name, or at least 80% of its props shared).

Two lists in `reuse.json` are report-only: `html_sinks` (`dangerouslySetInnerHTML`, `v-html`, `{@html}`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`) and `dynamic_render` (dynamic component tags and imports whose argument is not a string literal). They are shown under "Needs human review" in `review.html` and reported by `create` and `optimise`. They are never counted as unjustified, a justification does not clear them, and they do not change the exit code or the verdict. They come from a text scan, so an empty list is not proof that a component is safe.

## Theming and white-labelling

`DESIGN.md` is format 2: Primitives (palette and scales), Semantic tokens mapped to CSS variables or theme keys, and Themes with one set per brand, each with light and dark values. Components use semantic tokens only, so adding a brand means adding a theme set, never new literals. On web, switch brands with `[data-theme]` / `[data-brand]` attributes; on React Native, use one theme object per brand with `useColorScheme`. Every animation uses the Motion tokens and has a reduced-motion fallback.

Variables first: tokens are CSS variables (Tailwind v4 `@theme` blocks, read as CSS only; a JS Tailwind config is unsupported and not parsed) or React Native theme keys. A variant-bearing or brand-overridden component may add an optional `## Component tokens` table (`| component | variable | semantic | use |`) whose variables alias semantic tokens, never literals; breakpoints are the only literal tier. An optional, append-only `## Decisions` table (`| id | decision | why | date | supersedes |`) records design decisions the user confirmed, each proposed with `file:line` evidence; a changed decision is a new row that supersedes the old one, and `Deprecate <Name>` rows mark components deprecated.

`init` and `audit` also run `scripts/design-doc.mjs`, which writes `docs/design/design-system.html`: a self-contained, script-free page (primitives with swatches, semantic tokens, themes, type scale, spacing, motion, component tokens, Decisions, the inventory and, after an audit, the ratios) generated deterministically from `DESIGN.md` and the inventory, so the same inputs give the same bytes. `design-doc.mjs --check` exits 1 when the committed page is stale, and exits 2 when the audit's `.artist/audit/reuse.json` it was rendered from is absent (rerun the audit to re-verify the ratios); it reads only the inputs it allows, never paths named elsewhere in the page.

## Keeping the design consistent

`design-system init` and `audit` run `scripts/inventory.mjs`, which regenerates the Components (props, variants), Layouts, Schemas and Packages inventory in `DESIGN.md` between the `artist:inventory` markers. `audit` also runs `reuse-check.mjs --all` and writes `docs/design/consistency.md`, grouped by category (raw colours, off-scale spacing, raw motion, missing reduced-motion fallbacks, near-duplicate components, stale inventory entries, new components and packages), each item with `file:line` and a suggested fix. `reuse.json` (schema 4) gives a uniformity ratio per category, `{conforming, justified, unjustified, total}`, for colours, spacing, motion, reduced motion, component tokens and component API; `consistency.md` and `design-system.html` copy these four numbers as written and never blend them into a total score. Off-token Tailwind classes and prop synonyms are listed separately as advisory and not counted. A format-1 `DESIGN.md` is migrated by `init`.

### Vue and Nuxt

The inventory reads `.vue` single-file components as well as React files. Props come from `defineProps<T>()` (inline, a local `interface`/`type`, or a type exported by another project file, `&` intersections included), runtime `defineProps({...})` / `defineProps([...])`, or an Options API `props:`. In a Nuxt app (a `package.json` that depends on `nuxt`), components get their auto-import names (`components/shared/SectionCard.vue` is `SharedSectionCard`), usage counts `<SharedSectionCard>`, `<shared-section-card>` and `<LazySharedSectionCard>` as well as explicit `.vue` imports, `layouts/*.vue` are layouts listing the `pages/` routes that use them through `definePageMeta({ layout })`, and `pages/`, `app.vue` and `error.vue` are not components. A component file is deprecated when it opens with an `<!-- @deprecated -->` comment or puts `/** @deprecated */` on its `defineProps`, `defineOptions` or `export default`. Components rendered only through `<component :is>` count as unused.

## First run

`verify.mjs` needs its own dependencies (Playwright and axe). When they are missing it prints the exact `npm ci --prefix ...` command to run; run it once and retry.

## Craftsman setup

Artist works without craftsman. If you use craftsman, add the design critic to its config, keeping `Explore` in the list:

```json
{ "execution": { "builtinAgents": ["Explore", "artist:design-critic"] } }
```

The allowlist must be in `craftsman.config.json` at the git root of the session. A submodule or nested repo needs its own file; craftsman does not read a parent's. `"execution": { "agentMode": "subagents" }` also lets the critic run. A unit run through `/orchestrate` must list `.artist/**` and `docs/design/DESIGN.md` in its `scope.read`, so the critic can read the staged rubric and the design system.

`create` runs `scripts/critic-prep.mjs` first: it stages the rubric at `.artist/rubric.md` and warns, without blocking, when craftsman would stop the critic. When a round could not be scored in isolation, `review.html` badges it NOT ISOLATED and shows its reason (`allowlist-missing`, `no-config-at-root`, `config-unreadable`, `scope-blocked`, `unreadable-input`, `malformed-reply` or `dispatch-failed`); such a score came from the building session, so treat it as a self-assessment.

## Opt-in integrations

Artist bundles only the `playwright` and `chrome-devtools` MCP servers. The following are never bundled; add the ones you want to your project `.mcp.json` or with `claude mcp add`. Check each project's docs for the current version and pin an exact one.

### Next DevTools

```json
{
  "mcpServers": {
    "next-devtools": {
      "command": "npx",
      "args": ["-y", "next-devtools-mcp@0.4.0"],
      "env": { "NEXT_TELEMETRY_DISABLED": "1" }
    }
  }
}
```

Shell form: `NEXT_TELEMETRY_DISABLED=1 npx -y next-devtools-mcp@0.4.0`

### Expo

```
claude mcp add --transport http expo https://mcp.expo.dev/mcp
```

Then run `/mcp` in Claude Code to sign in with your Expo account (OAuth). Some tools need a paid EAS plan.

### Flowbite

```
claude mcp add flowbite -- npx -y flowbite-mcp@1.1.5
```

### GSAP

GSAP ships skills, not an MCP server:

```
/plugin marketplace add greensock/gsap-skills
```

### shadcn

Run in your project:

```
npx shadcn@4.22.1 mcp init --client claude
```

### 21st

```
npx @21st-dev/cli@1.18.0 init --client claude
```

The CLI asks for your 21st.dev API key. Never paste the key into a command or a committed file.

### UI/UX Pro

```
claude mcp add ui-ux-pro -- npx -y ui-ux-pro-mcp@1.5.0 --stdio
```

## Development

Run the tests:

```
node --test scripts/*.test.mjs
```

Run the evals (one case per workflow skill under `evals/`; results go to the git-ignored `evals/results/`):

```
claude plugin eval .
```

## License

MIT
