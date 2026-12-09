# Web reference (React, Next.js, Tailwind, shadcn)

Load this for web stacks. Reuse first: check the DESIGN.md Components, Layouts and Packages inventories before adding anything.

## React and Next.js
- Prefer Server Components; add `"use client"` only for state, effects or browser APIs.
- Use `next/image` with explicit width and height (or `fill` with a sized parent) to avoid CLS; mark the LCP image `priority`.
- Use `next/font` for fonts with `display: swap`; never load fonts via render-blocking links.
- Use `next/link` for navigation and semantic landmarks (`header`, `nav`, `main`, `footer`).

## Tailwind
- Tailwind v4 CSS-first only. Declare each DESIGN.md semantic token as a CSS variable in an `@theme` block of the token file (`--color-action-primary`); keep semantic tokens in `@theme static` so aliased variables are always emitted, and use `@theme inline` for values that reference other variables. A JS config is unsupported and not parsed.
- Use token classes (`bg-action-primary`) or the variable shorthand `bg-(--color-action-primary)`, not raw hex values or arbitrary `[...]` values.
- Switch brands and light/dark by attribute sets that redefine the variables, for example `[data-theme="dark"]` and `[data-brand="acme"]` blocks in the token file. Components never change; only the variable values do.
- Component tokens: a variant-bearing or brand-overridden component declares its knobs on its root as variables that alias semantic tokens (`--button-padding-x: var(--space-4)`) and reads them with `px-(--button-padding-x)`. Record them in DESIGN.md's Component tokens table; never give one a literal value. Simple components use semantic tokens directly.
- Breakpoints are the only literal tier.
- A needed one-off value is proposed as a token, not hard-coded.
- Use responsive prefixes for the verified widths (375, 768, 1280); design mobile-first.
- Use `motion-safe:` / `motion-reduce:` variants (or `@media (prefers-reduced-motion: reduce)`) for every animation, with durations and easings from the Motion tokens.

## shadcn/ui
- If the Components inventory lists shadcn components, compose them rather than rebuilding buttons, dialogs, inputs or menus.
- Add a new shadcn component only with a justification line; keep it under the project's components path and inventory it via a proposal.
- Keep Radix semantics and focus handling intact when restyling.

## Component security

These cover the component only. App-level security (auth, secrets, headers, dependencies) is out of scope here.

- No raw-HTML sink fed by a prop. Never pass a prop, a fetched value or user input to `dangerouslySetInnerHTML`, `v-html`, `{@html ...}`, `innerHTML`, `outerHTML` or `insertAdjacentHTML`. Render text. If markup is required, sanitise it in one place with a sanitiser the project already has, and report the site for human review.
- URL-bearing props (`href`, `src`, `action`, `formAction`) are scheme-checked where the framework does not do it. When the value comes from a prop or from data, allow only relative URLs and the schemes you expect (`https:`, `http:`, `mailto:`, `tel:`); reject `javascript:` and `data:`. Do not assume the framework blocks them unless you have checked the installed version.
- Spread only typed pass-through props, never a data object. `{...rest}` is fine when `rest` is typed as the element's own attributes. An API response, a CMS block or URL parameters are never spread onto a component or element: pick the fields by name.
- The lasting control is the project's own linter: `react/no-danger`, `vue/no-v-html`, `svelte/no-at-html-tags`. Recommend the rule; do not install a plugin unasked.

## Installed packages
Use the package that covers the need: chart.js for charts, the installed icon set for icons, the installed animation or date library where present.

## Opt-in: Next DevTools MCP
Diagnosis only, never a source of scores. Opt in by adding the server yourself, with telemetry disabled:

```
NEXT_TELEMETRY_DISABLED=1 npx -y next-devtools-mcp@0.4.0
```
