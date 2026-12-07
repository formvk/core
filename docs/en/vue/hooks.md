# Hooks & Component Helpers

Hooks expose the current form and field to components rendered through `SchemaField` / `RecursionField`. Component helpers (`mapProps`, `mapModelValue`, `mapReadPretty`, `connect`) adapt ordinary Vue components to the field model — useful when wrapping an existing UI library.

## Hooks

| Hook                           | Returns                                         | Description                                                                                                               |
| ------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `useForm()`                    | `ComputedRef<Form>`                             | The nearest form from `FormProvider`; throws without a provider, `useForm(true)` returns `ComputedRef<Form \| undefined>` |
| `useField<T>()`                | `ComputedRef<T>`                                | The current field from `SchemaField` / `RecursionField`; read safely with `useField<T>(true)`                             |
| `useFieldSchema()`             | `ComputedRef<Schema>`                           | The schema of the current field; read safely with `useFieldSchema(true)`                                                  |
| `useExpressionScope()`         | `ComputedRef<SchemaScope>`                      | The expression scope injected by `ExpressionScope` / `SchemaField`; read safely with `useExpressionScope(true)`           |
| `useFormEffects(fn)`           | `void`                                          | Registers `fn(form)` for the lifetime of the component                                                                    |
| `useParentForm()`              | `ComputedRef<Form \| ObjectField \| undefined>` | The nearest object-field parent, or the owning form when none is found                                                    |
| `useAttach(ref)`               | `Ref<T>`                                        | Calls `onMount` / `onUnmount` of a model ref with the component lifecycle                                                 |
| `useInjectionCleaner(symbols)` | `void`                                          | Clears provided injections from parent scopes                                                                             |
| `useTable()`                   | `ComputedRef<TableModel>`                       | The table model from `TableContextProvider`; read safely with `useTable(true)`                                            |
| `usePopup()`                   | `ComputedRef<PopupModel>`                       | The popup model from `PopupContextProvider`; read safely with `usePopup(true)`                                            |

`useField()` returns a `ComputedRef`: read it through `.value` in `<script setup>`, while templates unwrap it automatically. Unsafe reads throw outside a field subtree; pass `true` explicitly to tolerate absence and get a `ComputedRef<T | undefined>`.

### Getter overloads

Every context hook is created by the same getter factory. The returned `ComputedRef` stays reactive and supports the same read styles; the generic parameter narrows the state to a subtype:

```ts
const form = useForm() // ComputedRef<Form>: throws without a provider
const maybeForm = useForm(true) // ComputedRef<Form | undefined>: safe read
const values = useForm('values') // ComputedRef<Form['values']>: read by key
const email = useForm(state => state.values.email) // selector, result stays reactive
const maybeValues = useForm('values', true) // safe + key
const field = useField<ArrayField>() // ComputedRef<ArrayField>: narrowed by generic
const maybeField = useField<ArrayField>(true) // narrowing + safe read
```

### `createGetterHook`

The built-in `useForm`, `useField`, `useFieldSchema`, `useExpressionScope`, `useTable` and `usePopup` hooks are all created by `createGetterHook`. Use it to inject your own state into a subtree — it returns a `[Provider, useXxx]` pair with exactly the same read semantics as the built-in hooks.

The signature is `createGetterHook<State>(name, deep?)`: `name` is used for the provider's display name and error messages; `deep` controls how the provider combines with an outer provider of the same context — `true` merges lazily with the outer context (inner keys win), while omitting it replaces the outer value. The returned provider accepts `value?: State`, and `useXxx` is typed as `GetterHook<State>`, returning `ComputedRef` values.

```ts
import { createGetterHook } from '@formvk/vue'

interface ToolbarState {
  submitting: boolean
  submit: () => void
}

const [ToolbarProvider, useToolbar] = createGetterHook<ToolbarState>('Toolbar')
```

The provider's `value` is the injected state; omitting it (or passing `undefined`) is equivalent to having no provider. Changes to `value` are reflected in readers:

```vue
<ToolbarProvider :value="{ submitting: form.submitting, submit: form.submit }">
  <Toolbar />
</ToolbarProvider>
```

The built-in `useExpressionScope` is created with `deep: true`, so nested `ExpressionScope` / `SchemaField` scopes merge lazily with the outer scope:

```ts
const [ScopeProvider, useScope] = createGetterHook<Scope>('Scope', true)
```

```vue
<ScopeProvider :value="{ theme: { color: 'red' }, tags: ['outer'] }">
  <ScopeProvider :value="{ tags: ['inner'] }">
    <!-- useScope(): { theme: { color: 'red' }, tags: ['inner'] } -->
  </ScopeProvider>
</ScopeProvider>
```

A nested provider that omits `value` does not inherit the outer value — it resets the context, and readers treat it as uninjected.

```vue
<script setup lang="ts">
const submitting = useToolbar('submitting')
const submit = useToolbar(state => state.submit)
</script>

<template>
  <button :disabled="submitting" @click="submit()">Submit</button>
</template>
```

`useXxx` returns a `ComputedRef`: templates unwrap it automatically, while scripts read `.value`. Read styles match the built-in hooks:

```ts
useToolbar() // ComputedRef<ToolbarState>: throws without a provider
useToolbar(true) // ComputedRef<ToolbarState | undefined>: safe read
useToolbar('submitting') // ComputedRef<boolean>: read by key
useToolbar(state => state.submit) // selector, result stays reactive
useToolbar('submitting', true) // safe + key
```

Without a provider, an unsafe read throws when the value is accessed, with an error that names the factory: `[formvk] Toolbar context is not available. Wrap the component with ToolbarProvider...`; passing `true` returns `undefined` and the selector is never called.

The generic parameter narrows the result to a subtype of `State`:

```ts
useToolbar<ExtendedToolbarState>() // ComputedRef<ExtendedToolbarState>
```

> Type note: when `S` is supplied explicitly, TypeScript falls back to the defaults for the omitted `T` / `Key`, so “narrowing + key / selector” does not give a precise type. Read a base `State` key directly, or narrow first and access the property yourself.

### Table and popup model contexts

`@formvk/vue` ships contexts for `TableModel` / `PopupModel` from `@formvk/models`, created with the same `createGetterHook` factory:

| Provider               | Hook         | State type                |
| ---------------------- | ------------ | ------------------------- |
| `TableContextProvider` | `useTable()` | `ComputedRef<TableModel>` |
| `PopupContextProvider` | `usePopup()` | `ComputedRef<PopupModel>` |

```vue
<script setup lang="ts">
import { PopupModel, TableModel } from '@formvk/models'
import { PopupContextProvider, TableContextProvider } from '@formvk/vue'

const table = new TableModel({ search: values => api.list(values) })
const popup = new PopupModel(async values => {
  await api.save(values)
  return true
})
</script>

<template>
  <TableContextProvider :value="table">
    <PopupContextProvider :value="popup">
      <TableToolbar />
    </PopupContextProvider>
  </TableContextProvider>
</template>
```

Child components read it with `const table = useTable()`, which returns `ComputedRef<TableModel>`; `useTable` / `usePopup` support the same getter overloads and generic narrowing as other hooks.

## Which hook for which job

| You are building…                                                  | Use                    | Why                                                                                                           |
| ------------------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| A footer / toolbar inside `FormProvider` but outside `SchemaField` | `useForm()`            | Reads and drives the same form model                                                                          |
| A custom control rendered by `SchemaField`                         | `useField()`           | Gives you `value`, `onInput`, `selfErrors`                                                                    |
| A component whose rendering depends on schema metadata             | `useFieldSchema()`     | Read slots, `componentProps` or custom `x-*` fields                                                           |
| A component that must share the expression scope                   | `useExpressionScope()` | Reads the scope injected by `ExpressionScope` / `SchemaField`; use `useExpressionScope(true)` outside a scope |
| A block that registers form-level effects                          | `useFormEffects()`     | Cleaned up with the component lifecycle                                                                       |
| Something inside a field subtree that must reach the form          | `useParentForm()`      | Walks up object-field parents                                                                                 |
| Binding an externally created model to a component                 | `useAttach(ref)`       | Calls `onMount` / `onUnmount` with the lifecycle                                                              |

A footer toolbar is the typical `useForm()` case — it sits below the fields and drives submit or a partial validation. Templates unwrap the computed ref automatically, so no `.value` is needed:

<<< @/snippets/vue/use-form-toolbar.vue

A custom input that reads the field directly:

<<< @/snippets/vue/custom-input.vue

See [Custom components](/en/vue/custom-components) for the full field component contract.

## Component helpers

### `mapProps`

Maps field state onto component props:

<<< @/snippets/vue/component-helpers.ts#map-props

Object keys are read paths on the field, string values are the target props. A `true` value keeps the same prop name.

### `mapModelValue`

Converts `modelValue` two-way binding to `value` (or another prop) for libraries that only support `v-model:value`:

<<< @/snippets/vue/component-helpers.ts#model-value

### `mapReadPretty`

Switches to a read-only component when the field pattern is `readPretty`:

<<< @/snippets/vue/component-helpers.ts#read-pretty

### `connect`

Composes both helpers:

<<< @/snippets/vue/component-helpers.ts#connect

The connected component is marked `markRaw` and passes props through unchanged when rendered outside a field subtree.

## Next steps

- [Vue bindings](/en/vue/) — `createForm`, `createSchemaOptions` and the rendering components.
- [Custom components](/en/vue/custom-components) — field and array component contracts.
