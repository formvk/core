# Hooks & Component Helpers

React hooks return **bare values**, not Vue-style refs — there is no `.value` to unwrap. Wrap components with `observer` when they read reactive state, otherwise updates will not trigger a re-render. Component helpers (`mapProps`, `mapReadPretty`, `connect`) adapt ordinary React components to the field model and wrap the result with `observer` automatically.

## Hooks

| Hook                   | Returns                            | Description                                                                                                     |
| ---------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `useForm()`            | `Form`                             | The nearest form from `FormProvider`; throws without a provider, `useForm(true)` returns `Form \| undefined`    |
| `useField<T>()`        | `T`                                | The current field from `SchemaField` / `RecursionField`; read safely with `useField<T>(true)`                   |
| `useFieldSchema()`     | `Schema`                           | The schema of the current field; read safely with `useFieldSchema(true)`                                        |
| `useExpressionScope()` | `SchemaScope`                      | The expression scope injected by `ExpressionScope` / `SchemaField`; read safely with `useExpressionScope(true)` |
| `useFormEffects(fn)`   | `void`                             | Registers `fn(form)` for the lifetime of the component, cleaned up on unmount                                   |
| `useParentForm()`      | `Form \| ObjectField \| undefined` | The nearest parent object field; falls back to the owning form when none is found                               |
| `useAttach(target)`    | `T \| undefined`                   | Calls `onMount` / `onUnmount` of a model target with the component lifecycle                                    |
| `useTable()`           | `TableModel`                       | The table model from `TableProvider`; read safely with `useTable(true)`                                         |
| `usePopup()`           | `PopupModel`                       | The popup model from `PopupProvider`; read safely with `usePopup(true)`                                         |

There is no `useInjectionCleaner` hook: context isolation is built into `FormProvider`.

### Context overloads

Every context hook is created by the same getter factory and supports the same read styles; the generic parameter narrows the state to a subtype:

```ts
const form = useForm() // Form: throws without a provider
const maybeForm = useForm(true) // Form | undefined: safe read
const values = useForm('values') // Form['values']: read by key
const email = useForm(state => state.values.email) // selector
const maybeValues = useForm('values', true) // safe + key
const field = useField<ArrayField>() // narrow to a concrete field type
const maybeField = useField<ArrayField>(true) // narrowing + safe read
```

Unsafe reads throw when no provider is present, so missing injections cannot be mistaken for valid empty values; pass `true` when absence is expected. React getters return bare values without subscriptions — wrap the reading component with `observer`, otherwise reactive changes will not re-render it.

### `createContextHook`

The built-in `useForm`, `useField`, `useFieldSchema`, `useExpressionScope`, `useTable` and `usePopup` hooks are all created by `createContextHook`. Use it to inject your own state into a subtree — it returns a `[Provider, useXxx]` pair with exactly the same read semantics as the built-in hooks.

The signature is `createContextHook<State>(name, deep?)`: `name` is used for the provider's display name and error messages; `deep` controls how the provider combines with an outer provider of the same context — `true` merges lazily with the outer context (inner keys win), while omitting it replaces the outer value. The returned provider accepts `value?: State`, and `useXxx` is typed as `ContextHook<State>`.

```ts
import { createContextHook } from '@formvk/react'

interface ToolbarState {
  submitting: boolean
  submit: () => void
}

const [ToolbarProvider, useToolbar] = createContextHook<ToolbarState>('Toolbar')
```

The provider's `value` is the injected state; omitting it (or passing `undefined`) is equivalent to having no provider:

```tsx
<ToolbarProvider value={{ submitting: form.submitting, submit: form.submit }}>
  <Toolbar />
</ToolbarProvider>
```

The built-in `useExpressionScope` is created with `deep: true`, so nested `ExpressionScope` / `SchemaField` scopes merge lazily with the outer scope:

```ts
const [ScopeProvider, useScope] = createContextHook<Scope>('Scope', true)
```

```tsx
<ScopeProvider value={{ theme: { color: 'red' }, tags: ['outer'] }}>
  <ScopeProvider value={{ tags: ['inner'] }}>
    {/* useScope() → { theme: { color: 'red' }, tags: ['inner'] } */}
  </ScopeProvider>
</ScopeProvider>
```

A nested provider that omits `value` does not inherit the outer value — it resets the context, and readers treat it as uninjected.

Wrap the reading component with `observer`, otherwise changes to `submitting` will not trigger a re-render:

```tsx
const Toolbar = observer(function Toolbar() {
  const submitting = useToolbar('submitting')
  const submit = useToolbar(state => state.submit)
  return (
    <button onClick={submit} disabled={submitting}>
      {submitting ? 'Submitting…' : 'Submit'}
    </button>
  )
})
```

Read styles match the built-in hooks:

```ts
useToolbar() // ToolbarState: throws without a provider
useToolbar(true) // ToolbarState | undefined: safe read
useToolbar('submitting') // boolean: read by key
useToolbar(state => state.submit) // selector
useToolbar('submitting', true) // safe + key
```

Without a provider, an unsafe read throws an error that names the factory: `[formvk] Toolbar context is not available. Wrap the component with ToolbarProvider...`; passing `true` returns `undefined` and the selector is never called.

The generic parameter narrows the result to a subtype of `State`:

```ts
useToolbar<ExtendedToolbarState>() // ExtendedToolbarState
```

> Type note: when `S` is supplied explicitly, TypeScript falls back to the defaults for the omitted `T` / `Key`, so “narrowing + key / selector” does not give a precise type. Read a base `State` key directly, or narrow first and access the property yourself.

### Table and popup model contexts

`@formvk/react` ships contexts for `TableModel` / `PopupModel` from `@formvk/models`, created with the same `createContextHook` factory:

| Provider        | Hook         | State type   |
| --------------- | ------------ | ------------ |
| `TableProvider` | `useTable()` | `TableModel` |
| `PopupProvider` | `usePopup()` | `PopupModel` |

```tsx
import { PopupModel, TableModel } from '@formvk/models'
import { PopupProvider, TableProvider, useTable } from '@formvk/react'

const table = new TableModel({ search: values => api.list(values) })
const popup = new PopupModel(async values => {
  await api.save(values)
  return true
})

const TableToolbar = observer(function TableToolbar() {
  const table = useTable()
  return <button onClick={() => table.onSearch()}>Refresh</button>
})

export function Page() {
  return (
    <TableProvider value={table}>
      <PopupProvider value={popup}>
        <TableToolbar />
      </PopupProvider>
    </TableProvider>
  )
}
```

`useTable` / `usePopup` support the same getter overloads as other hooks (by key, selector, safe reads) and generic narrowing: `useTable<TableModel<UserRecord>>()`.

## Reading fields during render

Field instances are created synchronously during render, so `value`, `component`, `selfErrors` and other state can be read in the same pass. What you should avoid is **iterating or subscribing to the `form.fields` address map during render** — for example calling `form.query(...)` or `Object.keys(form.fields)` in the render body. Such reads subscribe the component to the whole map, and fields created by children in the same frame will notify it back, triggering React's `Cannot update a component while rendering a different component` warning.

- Reading a single field is fine: reading `field.value` from the instance returned by `useField()` is a normal pattern.
- When a query is unavoidable, wrap it in `untracked`, or move it into an event handler / effect:

```ts
import { untracked, useForm } from '@formvk/react'

const form = useForm()
// List fields during render without subscribing to the address map
const fields = untracked(() => form.query('users.*').map())
```

`untracked` only keeps this read out of reactive dependencies; field creation and state sync timing are unchanged.

## Which hook for which job

| You are building…                                                  | Use                    | Why                                                                                                           |
| ------------------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| A footer / toolbar inside `FormProvider` but outside `SchemaField` | `useForm()`            | Reads and drives the same form model                                                                          |
| A custom control rendered by `SchemaField`                         | `useField()`           | Gives you `value`, `onInput`, `selfErrors`                                                                    |
| A component whose rendering depends on schema metadata             | `useFieldSchema()`     | Read slots, `componentProps` or custom `x-*` fields                                                           |
| A component that must share the expression scope                   | `useExpressionScope()` | Reads the scope injected by `ExpressionScope` / `SchemaField`; use `useExpressionScope(true)` outside a scope |
| A block that registers form-level effects                          | `useFormEffects()`     | Automatically cleaned up on unmount                                                                           |
| Something inside a field subtree that must reach the form          | `useParentForm()`      | Walks up object-field parents                                                                                 |
| Binding an externally created model to a component                 | `useAttach(target)`    | Calls `onMount` / `onUnmount` with the lifecycle                                                              |

A footer toolbar is the typical `useForm()` case — it sits below the fields and drives submit or a partial validation:

<<< @/snippets/react/use-form-toolbar.tsx

Every hook returns a bare value. The component reading it must be wrapped with `observer`, otherwise the toolbar button will not reflect `form.submitting`.

A custom input that reads the field directly. Note the `observer` wrapper and the explicit prop destructuring:

<<< @/snippets/react/custom-input.tsx

See [Custom components](/en/react/custom-components) for the full field component contract.

## Component helpers

### `mapProps`

Maps field state onto component props:

<<< @/snippets/react/component-helpers.tsx#map-props

Object keys are read paths on the field, string values are the target props. A `true` value keeps the same prop name. The returned component is wrapped with `observer` and passes props through unchanged when no field context is present, so connected components can still be used standalone.

### `mapReadPretty`

Switches to a read-only component when the field pattern is `readPretty`:

<<< @/snippets/react/component-helpers.tsx#read-pretty

### `connect`

Composes both helpers:

<<< @/snippets/react/component-helpers.tsx#connect

## Next steps

- [React bindings](/en/react/) — `createForm`, `createSchemaOptions` and the rendering components.
- [Custom components](/en/react/custom-components) — field and array component contracts.
