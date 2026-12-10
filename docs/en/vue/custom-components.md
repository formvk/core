# Custom Components

Formvk renders nothing by itself. A schema only names components (`component: 'Input'`); you provide the actual Vue components and register them on `SchemaField`. This guide walks through the full path: a minimal field component, registration, decorators, strict typing, adapting an existing component library, and array components.

## The field component contract

A component rendered through `SchemaField` runs inside a field injection context. Call `useField()` to read the current field model.

<<< @/snippets/vue/MyInput.vue

Three things make a component work as a field control:

1. **Read** the value from `field.value` (a computed backed by `form.values`).
2. **Write** through `field.onInput(event)`. It accepts the native DOM event, updates the value and runs input-triggered validation. For non-DOM updates (for example a Select emitting a raw value), call `field.setValue(value)` instead.
3. **Display feedback** with `field.selfErrors`, `field.validateStatus`, `field.required`, `field.title` and `field.description`.

In Vue `useField()` returns a `ComputedRef`: read it through `.value` in `<script setup>`, while templates unwrap it automatically. It throws outside a field subtree; use `useField(true)` when a component must tolerate missing field context.

### Receive the value with `v-model`

Vue field components use `v-model` exclusively: the adapter injects `modelValue` and listens to `update:modelValue`, while the value and validation stay driven by the field. A component can read and write the value without `useField()`; the hook is only needed for feedback such as title and errors:

<<< @/snippets/vue/VModelInput.vue

- The adapter no longer injects `value` / `onChange`.
- Native `input` / `select` / `textarea` use the `v-model` directive; other string tags (such as custom elements) have no v-model semantics and still receive `value` + `change` for compatibility.
- `update:modelValue` writes back to the field and runs input-triggered validation.
- To migrate an old component, rename `props.value` to `modelValue` and `emit('change', v)` to `emit('update:modelValue', v)`.

## Register the component

Register components once on `SchemaField` (or inject defaults with `createSchemaOptions` + `OptionsProvider`). The map keys are the names used in `component`:

<<< @/snippets/vue/register-app.vue

The same map is searched for decorator components and nested nodes, so one registration covers the whole schema tree.

## Decorators

A decorator wraps the field control with layout: label, required mark, help text and validation messages. The control stays unaware of all of that — it only renders itself, and the decorator receives it through the default slot.

<<< @/snippets/vue/decorator.vue

Register the decorator in the same flat map and reference it with `decorator: 'FormItem'`. To apply it to every titled field, pass `defaultDecorator` to `createSchemaOptions` instead of repeating the key — explicit `decorator` values still win:

```ts
const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { FormItem, Input },
  defaultDecorator: 'FormItem',
})
```

`defaultDecorator` only patches `string` fields created without a `decorator`. Void, object and array nodes are layout nodes in their own right, so they opt in explicitly (`f.Array(items, { decorator: 'FormItem' })`).

## Type `componentProps`

Without a component map, `componentProps` is untyped. Pass component maps to `createFragment` — the first three type arguments are independent maps from component name to component type, for field, void / layout and array components. Each component's props are extracted automatically:

<<< @/snippets/vue/component-maps.ts#props-map

Layout-only components go in the second map (`V`) and array components in the third map (`A`). Array creators additionally need the runtime hint `arrayComponentNames`, because component categories are type-level information:

<<< @/snippets/vue/component-maps.ts#void-array

### Skip the map: let `createSchemaOptions` infer everything

When the schema lives in the same app as the components, pass a flat runtime component map to `createSchemaOptions` and classify the special components with `voidComponents` / `arrayComponents` component maps — they are merged into the runtime component map automatically, so no duplicate registration is needed. The factory returns `{ OptionsProvider, fragment }` and extracts each component's props automatically — no hand-written component maps, no type arguments:

<<< @/snippets/vue/component-maps.ts#inference

Inject `OptionsProvider` once at the app root; every `SchemaField` in the subtree shares those defaults, so no `components` prop and no per-render-site wrapper are needed. See the [Vue bindings](/en/vue/#createschemaoptions) reference for the full option list.

## Adapt an existing component library

Most UI libraries ship components that do not know about field models. Four helpers bridge them without rewriting anything:

### `mapProps(...mappers)`

Maps field state onto component props. An object mapper reads field paths (keys) and writes target props (values; `true` keeps the same name). A function mapper receives `(props, field)` and returns new props.

<<< @/snippets/vue/component-helpers.ts#map-props

### `mapModelValue(prop = 'value')`

Converts a component's two-way binding protocol from `modelValue` to the given prop. Use it for libraries that only support `v-model:value` (or `v-model:checked`):

<<< @/snippets/vue/component-helpers.ts#model-value

Inside a form the injected `modelValue` wins, falling back to a caller-provided `value`; value updates dispatch both `update:value` and `update:modelValue`, so the component still works outside a field subtree.

### `mapReadPretty(component, props?)`

Swaps in a read-only component whenever the field pattern is `readPretty`:

<<< @/snippets/vue/component-helpers.ts#read-pretty

### `connect(target, ...mappers)`

Composes mappers into one component. In Vue the result is marked `markRaw`:

<<< @/snippets/vue/component-helpers.ts#connect

Register the connected component under the same map key you reference from the schema.

### Map `dataSource` to `options`

A schema declares a field's option list with `enum`. At runtime it is stored on `field.dataSource`, while most select components expect an `options` prop instead. Rename it in the mapper — the component itself stays untouched:

<<< @/snippets/vue/component-helpers.ts#data-source

With this mapping, `f.Select({ enum: [...] })` feeds the component's `options` directly.

## Array components

An array component owns the layout of repeated items and renders each item with `RecursionField`:

<<< @/snippets/vue/array-list.vue

The field is an `ArrayField`, so `push`, `pop`, `insert`, `remove`, `move`, `moveUp` and `moveDown` are available. See the [Array List example](/en/vue/examples/array-list) for a complete, styled implementation.

## Common pitfalls

- **`useField()` throws** outside a `SchemaField` / `RecursionField` subtree — the component must be referenced from a schema, not mounted directly. Use `useField(true)` when absence must be tolerated.
- **Raw values passed to `onInput` are written to the field directly**; event payloads are read from `target.value` / `target.checked`. `field.setValue(value)` remains available for non-event updates.
- **Props are untyped** when no component map is passed; dynamic creators such as `f.Input` also stop existing as typed symbols.
- **Pattern flags** (`disabled`, `readOnly`, `readPretty`) are inherited from the form and parent fields, so components should read them from the field model rather than hard-coding them.

## Next steps

- [Hooks & component helpers](/en/vue/hooks) — every hook and helper signature.
- [Validation](/en/core/validation) — rules and error display inside custom components.
- [Schema reference](/en/schema/reference) — component maps, creators and field schema fields.
- [React custom components](/en/react/custom-components) — the same contract in TSX.
