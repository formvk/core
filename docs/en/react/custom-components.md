# Custom Components

Formvk renders nothing by itself. A schema only names components (`component: 'Input'`); you provide the actual React components and register them on `SchemaField`. This guide walks through the full path: a minimal field component, registration, decorators, strict typing, adapting an existing component library, and array components.

## The field component contract

A component rendered through `SchemaField` runs inside a field context. Call `useField()` to read the current field model, and wrap the component with `observer` — without it, reactive field reads would not trigger a re-render.

<<< @/snippets/react/field-component.tsx#my-input

Three things make a component work as a field control:

1. **Read** the value from `field.value` (a computed backed by `form.values`).
2. **Write** through `field.onInput(event)`, or use the injected `onChange` prop. `onChange` accepts either a DOM event or a raw value, so a controlled input can call it directly; for non-DOM updates call `field.setValue(value)`.
3. **Display feedback** with `field.selfErrors`, `field.validateStatus`, `field.required`, `field.title` and `field.description`.

Hooks return bare values in React — there is no `.value` to unwrap. `useField()` throws outside a field subtree; use `useField(true)` when a component must tolerate missing field context.

## Register the component

Register components once on `SchemaField` (or inject defaults with `createSchemaOptions` + `OptionsProvider`). The map keys are the names used in `component`:

<<< @/snippets/react/field-component.tsx#register-app

The same map is searched for decorator components and nested nodes, so one registration covers the whole schema tree.

## Decorators

A decorator wraps the field control with layout: label, required mark, help text and validation messages. The control stays unaware of all of that — it only renders itself, and the decorator receives it through `children`.

<<< @/snippets/react/decorator.tsx#decorator

Register the decorator in the same flat map and reference it with `decorator: 'FormItem'`. To apply it to every titled field, pass `defaultDecorator` to `createSchemaOptions` instead of repeating the key — explicit `decorator` values still win:

```ts
const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { FormItem, Input },
  defaultDecorator: 'FormItem',
})
```

`defaultDecorator` only patches `string` fields created without a `decorator`. Void, object and array nodes are layout nodes in their own right, so they opt in explicitly (`f.Array(items, { decorator: 'FormItem' })`).

## Slot content: `content` and `children`

A field component never reads `field.content` directly. The schema's `content` and child nodes go through a slot-normalization step first, then reach the component in plain React terms:

- **the default slot maps to `props.children`**;
- **named slots map to same-named props** — content with `slot: 'header'` arrives as `props.header`, not inside a `slots` object.

### Default slot

When `content` is a string, a React element or a component, it all goes into the default slot and the component simply reads `children`:

<<< @/snippets/react/slots-content.tsx#slot-card

<<< @/snippets/react/slots-content.tsx#content-default

### Named slots

Pass `content` as a plain object and each key becomes a named slot; the `default` key still maps to `children`:

<<< @/snippets/react/slots-content.tsx#content-named

### Child properties are slots too

A schema's child `properties` fall into the default slot; declaring `slot: 'header'` on a child moves it into a named slot. Container components (cards, collapse panels) can therefore organize both the title and the body from one schema, without hand-written props:

```ts
{
  type: 'void',
  component: 'Card',
  properties: {
    title: { type: 'void', slot: 'header', content: 'Card title' },
    body: { type: 'string', content: 'Card body' },
  },
}
```

### Relation to `componentProps.children`

`componentProps` and slots are two injection channels, with these rules:

1. **On a named-prop clash, `componentProps` wins** — it is the explicit channel and overrides a same-named slot.
2. **`children` is handled separately**:
   - when a default slot exists (`content` or default child nodes), it is passed as `children` and replaces `componentProps.children`;
   - when no default slot exists, the kernel does not inject `children`, so `componentProps.children` is preserved as-is.

<<< @/snippets/react/slots-content.tsx#content-props

The recommendation: express child content with `content` (or child `properties`), and keep `componentProps` for the control's own configuration. Avoid `componentProps.children` so the two channels never overlap in meaning.

Native tags (a string `component: 'div'`) take no named props — every slot is flattened into `children`; see Common pitfalls below.

### `content` vs `componentProps`

Both end up as props on the component, but their responsibilities and how the kernel models them differ entirely:

| Dimension                    | `content`                                                                            | `componentProps`                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Question it answers          | **what** goes inside the component (UI structure / child content)                    | **how** the component works (behavior and appearance config)                                                             |
| Schema field                 | `content` (a base `ISchemaBase` field)                                               | `componentProps` (the Formily `x-component-props` equivalent)                                                            |
| Kernel field                 | `field.content`                                                                      | `field.componentProps`                                                                                                   |
| Reactivity model             | `@shallowRef` — only whole-reference replacement is tracked                          | `@reactive` — deep reactivity, per-property linkage                                                                      |
| `{{ }}` expressions          | not recursively compiled, typed as bare `any`                                        | leaves at any depth are compiled; types are derived from the component's props (`ExpressionProps`)                       |
| Render-time handling         | `mergeSlots` normalizes into slots: default → `children`, named → same-named prop    | `normalizeProps` splits into plain props and events, then merges kernel-injected `value` / `onChange` / `disabled`, etc. |
| Type constraints             | none (render nodes take too many shapes: string, element, component, slot object)    | strict, extracted automatically from the registered component's props                                                    |
| When there is no `component` | the default slot can still render directly                                           | nothing to attach to, produces no output                                                                                 |
| Same-name clash              | a named slot is overridden by `componentProps`; the default slot supplies `children` | the explicit declaration wins for named props                                                                            |

### Why two separate channels

1. **Separation of content from configuration.** `content` mirrors React's `children` / Vue's slots and describes _what_ to place; `componentProps` mirrors plain props and describes _how_ to configure it. Merging them into one object would bury structure inside configuration and leave no way to express named slots.

2. **One schema, isomorphic across runtimes.** The kernel and schema layers are framework-agnostic. `content` is abstracted into a uniform "default + named" slot model: React flattens it into `children` and same-named props, while Vue maps it straight onto a `slots` object. `componentProps` is plain props common to both runtimes and needs no translation.

3. **Reactivity granularity matches the data shape.** `componentProps` is structured configuration, and `reactions` / expressions often change a single property (e.g. toggling `disabled`), so it uses deep `@reactive` for precise tracking. `content` holds _immutable render nodes_ such as React elements and components; deeply proxying them is pointless and breaks node identity, so `@shallowRef` keeps reference passthrough only.

4. **Let the schema declare UI structure.** Child `properties` are grouped into named slots via the `slot` field, so container components (cards, collapse panels) can organize title and body with purely declarative schema that the schema tree manages recursively. Stuffing render nodes into `componentProps` would make them neither cross-runtime nor part of the schema tree.

**Which to pick**: always use `content` (or child `properties`) for child content / slots; always use `componentProps` for the control's own configuration (placeholder, options, events, styles, etc.). Do not pass child content through `componentProps.children`.

## Type `componentProps`

Without a component map, `componentProps` is untyped. Pass component maps to `createFragment` — the first three type arguments are independent maps from component name to component type, for field, void / layout and array components. Each component's props are extracted automatically:

<<< @/snippets/react/component-maps.tsx#props-map

Layout-only components go in the second map (`V`) and array components in the third map (`A`). Array creators additionally need the runtime hint `arrayComponentNames`, because component categories are type-level information:

<<< @/snippets/react/component-maps.tsx#void-array

### Skip the map: let `createSchemaOptions` infer everything

When the schema lives in the same app as the components, pass a flat runtime component map to `createSchemaOptions` and classify the special components with `voidComponents` / `arrayComponents` component maps — they are merged into the runtime component map automatically, so no duplicate registration is needed. The factory returns `{ OptionsProvider, fragment }` and extracts each component's props automatically — no hand-written component maps, no type arguments:

<<< @/snippets/react/component-maps.tsx#inference

Inject `OptionsProvider` once at the app root; every `SchemaField` in the subtree shares those defaults, so no `components` prop and no per-render-site wrapper are needed. See the [React bindings](/en/react/#createschemaoptions) reference for the full option list.

## Adapt an existing component library

Most UI libraries ship components that do not know about field models. Three helpers bridge them without rewriting anything:

### `mapProps(...mappers)`

Maps field state onto component props. An object mapper reads field paths (keys) and writes target props (values; `true` keeps the same name). A function mapper receives `(props, field)` and returns new props.

<<< @/snippets/react/component-helpers.tsx#map-props

In React there is no `v-show` directive — map visibility to a regular prop (or fold it into a function mapper). The connected component is wrapped with `observer` automatically, and passes props through unchanged when rendered outside a field subtree.

### `mapReadPretty(component, props?)`

Swaps in a read-only component whenever the field pattern is `readPretty`:

<<< @/snippets/react/component-helpers.tsx#read-pretty

### `connect(target, ...mappers)`

Composes mappers into one component. The result is a plain React component with static members hoisted from the target:

<<< @/snippets/react/component-helpers.tsx#connect

Register the connected component under the same map key you reference from the schema.

### Map `dataSource` to `options`

A schema declares a field's option list with `enum`. At runtime it is stored on `field.dataSource`, while most select components expect an `options` prop instead. Rename it in the mapper — the component itself stays untouched:

<<< @/snippets/react/component-helpers.tsx#data-source

With this mapping, `f.Select({ enum: [...] })` feeds the component's `options` directly.

## Array components

An array component owns the layout of repeated items and renders each item with `RecursionField`:

<<< @/snippets/react/array-list.tsx

The field is an `ArrayField`, so `push`, `pop`, `insert`, `remove`, `move`, `moveUp` and `moveDown` are available. See the [Array List example](/en/react/examples/array-list) for a complete, styled implementation.

## Common pitfalls

- **`useField()` throws** outside a `SchemaField` / `RecursionField` subtree — the component must be referenced from a schema, not mounted directly. Use `useField(true)` when absence must be tolerated.
- **Values do not update** when emitting raw values into `onInput`; use `field.setValue(value)`, or call the injected `onChange(value)` with a raw value.
- **A component reads state but never re-renders** — it is missing the `observer` wrapper from `@formvk/reactive-react`.
- **Named slot props land on native elements** — child nodes with `slot: 'header'` arrive as a regular `header` prop (a React node), not inside a `slots` map. Destructure slot props explicitly instead of spreading the whole props object onto a native tag.
- **`componentProps.children` has no effect** — when the field has a default slot (`content` or default child nodes), `children` comes from the slot and overrides `componentProps.children`. Express child content through `content` instead; `componentProps.children` is only preserved when there is no default slot at all.
- **Props are untyped** when no component map is passed; dynamic creators such as `f.Input` also stop existing as typed symbols.
- **Pattern flags** (`disabled`, `readOnly`, `readPretty`) are inherited from the form and parent fields, so components should read them from the field model rather than hard-coding them.

## Next steps

- [Hooks & component helpers](/en/react/hooks) — every hook and helper signature.
- [Validation](/en/core/validation) — rules and error display inside custom components.
- [Schema reference](/en/schema/reference) — component maps, creators and field schema fields.
- [Vue custom components](/en/vue/custom-components) — the same contract in a Vue SFC.
