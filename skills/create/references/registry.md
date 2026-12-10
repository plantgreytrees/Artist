# Registry: rendering from data

Load this before building or changing a registry (a map from a kind to the component that renders it).

Use it when a kind list, field schema or column definition already exists: panel kinds, form field types, table columns, block types. The UI for those kinds is rendered from that list. Do not hand-write a branch or a form per kind.

## Rules

1. Render from the list that exists. Read the kinds from the schema or definition the project already has; do not keep a second copy of them in the UI.
2. One closed map from kind to component. Every component in it is imported explicitly and is in the DESIGN.md Components inventory. In a TypeScript project, type the map against the kind union so a missing kind fails typecheck.
3. An unknown kind resolves to a defined fallback component. Never build an import path or look a component up by a name taken from data.
4. Give every component in the map one shared prop contract. Pass explicit props, or an object built in code for that kind. Never spread a caller-supplied or data-supplied object onto a component or element.
5. Validate the data at the boundary with the project's installed schema library when there is one. Do not add a library for it.
6. When a registry for these kinds exists, extend it. Do not add a second dispatch (a switch, an if chain, another map) for the same kinds.

## Example

The shape, in TypeScript with JSX; keep the same shape in the project's own framework.

```tsx
import type { ComponentType } from "react";
import type { PanelKind, Row } from "../schema/panels"; // the kind list that already exists
import { ChartPanel } from "./ChartPanel";
import { TablePanel } from "./TablePanel";
import { UnknownPanel } from "./UnknownPanel";

type Kind = PanelKind;
type PanelProps = { title: string; rows: readonly Row[] };

const PANELS = {
  chart: ChartPanel,
  table: TablePanel,
} satisfies Record<Kind, ComponentType<PanelProps>>;

export function Panel({ kind, title, rows }: PanelProps & { kind: string }) {
  const Component = Object.hasOwn(PANELS, kind) ? PANELS[kind as Kind] : UnknownPanel;
  return <Component title={title} rows={rows} />;
}
```

Adding a kind to the schema without adding it to `PANELS` fails typecheck. A kind that arrives at run time and is not in the map renders `UnknownPanel`. `Object.hasOwn` keeps inherited keys such as `constructor` from matching.

## Counter-example

```tsx
// Wrong: the component is found by a name taken from data, and a data object is spread onto it.
const Block = lazy(() => import(`./blocks/${block.type}`));
return <Block {...block.props} />;
```

Whoever controls the data chooses which module loads and which props, handlers and attributes reach the element.

## What the checks see

Keep the registry file under the project's components path. There a registry file counts as a component for reuse-check: a new one is reported and needs a reason like any other new component. Outside that path reuse-check does not count it. A dynamic-render site in it (a dynamic component tag, an import whose argument is not a string literal) is listed in `dynamic_render` of `reuse.json` and reported to the user for human review. A reason in `justifications.json` does not clear it.
