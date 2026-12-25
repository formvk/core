# Application Models

`@formvk/models` packages the data flow shared by table screens — search form, pagination, records, add/edit popups and removal — into UI-agnostic models. The same model drives both Vue and React; the renderer only reads state and calls methods.

> Related: [Core](/en/core/) for `createForm` and the form model; [Schema](/en/schema/) for expressions and `Schema.compile`; [Vue](/en/vue/) / [React](/en/react/) for rendering bindings.

## Installation

```bash
pnpm add @formvk/models
```

The package only depends on `@formvk/core`, `@formvk/schema`, `@formvk/reactive`, `@formvk/shared` and `@swc/helpers`, and never pulls in a UI library.

## Quick start

The demo below binds `TableModel` to a native table: search, pagination, add, edit and remove are handled by the model, while the component only renders.

<demo vue="../../demos/models-table.vue" stackblitz="true" />

On the React side the same model only needs an `observer` wrapper so rendering tracks the model's reactive accessors:

<demo react="../../demos/react/models-table.tsx" stackblitz="true" />

## What's inside

### `TableModel`

It aggregates the search form, pagination, records and add/edit popups into one instance:

```ts
import { TableModel } from '@formvk/models'

const table = new TableModel<UserRecord, State, SearchValues>({
  pagination: { current: 1, pageSize: 20 },
  search: async (values, pagination) => ({ records, pagination }),
  add: async values => true,
  edit: async values => true,
  remove: async record => true,
})

table.onMount()
```

- When `search` returns an array, `total` is derived from its length; when it returns an object, its `pagination` is merged.
- The optional third argument of `search` is `{ signal, requestId }`; pass `signal` into `fetch` / `axios` so pagination, refresh or unmount truly aborts the underlying request.
- `searchOptions.fetch` reuses `createFetch` timeout, retry, debounce, dedupe and lifecycle hooks; search uses the `latest` concurrency strategy internally.
- When `add` / `edit` returns `true`, the table refreshes and jumps back to the first page; the matching `PopupModel` closes automatically.
- When `remove` returns `true`, the table refreshes; pass a second argument to replace the built-in `search` with a custom callback.
- `onMount` triggers one search by default. Set `auto: false` to load manually once routing or permissions are ready; `onUnmount()` cancels in-flight searches.

#### Incremental mode

For mobile infinite scroll, enable `incremental` and call `loadMore()` to append the next page; pull-to-refresh still calls `onSearch()` to return to page one:

```ts
const table = new TableModel<UserRecord>({
  incremental: true,
  pagination: { pageSize: 20 },
  search: async (values, pagination) => ({
    records: page.records,
    pagination: { ...pagination, total: page.total },
  }),
})

await table.search()
await table.loadMore() // appends the next page to records
await table.onSearch() // pull-to-refresh: replaces records with page one
```

Renderers can use `loading` / `loadingMore` / `hasMore` for spinners and the “no more data” state.

The demo below simulates mobile interactions with a native list: pull-to-refresh returns to page one, while “Load more” calls `loadMore()` to append the next page:

<demo vue="../../demos/models-table-incremental.vue" stackblitz="true" />

<demo react="../../demos/react/models-table-incremental.tsx" stackblitz="true" />

### `createFetch`

`createFetch(service, options)` wraps any async service in a reactive request model that never requests automatically by default. It fits detail pages, remote search and dropdown data sources, and backs `TableModel` search internally.

```ts
import { createFetch } from '@formvk/models'
import axios from 'axios'

const detail = createFetch(
  async (id: string, { signal }) => {
    const { data } = await axios.get<User>(`/api/users/${id}`, { signal })
    return data
  },
  {
    mode: 'latest',
    timeout: 8_000,
    retry: { times: 2, delay: 300, factor: 2 },
    cacheTime: 60_000,
    staleTime: 10_000,
  }
)

await detail.execute('42')
```

- The first argument is the request function, the second is the configuration; `data` / `error` / `status` / `loading` are reactive and work directly in Vue templates and React `observer`.
- `mode` supports `latest` (default, cancels the previous request) / `parallel` (concurrent, per-call results, latest request owns state) / `queue` (serial); `dedupe` shares in-flight requests by key.
- Compose `timeout`, `retry` / `retryIf`, `debounce`, `polling`, `cacheTime` / `staleTime`, `mutate` and lifecycle hooks as needed.
- Pass `context.signal` to axios or `fetch` so cancellation, timeout and retry abort the real request; even if the service ignores `signal`, the model races against abort/timeout and discards late responses.

### `PopupModel`

Add/edit dialogs are backed by `PopupModel`. `TableModel` already creates `addPopup` and `editPopup`, and the model can also be used standalone:

```ts
import { PopupModel } from '@formvk/models'

const popup = new PopupModel(values => save(values))

popup.open({ name: 'Alice' })
await popup.onSubmit() // closes automatically when the submit callback returns a truthy value
```

`open(values?, initialValues?)` rebuilds the internal form, so every open starts from a clean state; `close()` only toggles visibility and keeps the form alive.

## No dialog components

This package ships models only — it does not provide ready-made `FormDialog` / `FormDrawer` containers. Dialogs and drawers belong to your UI library (Ant Design `Modal`, Element Plus `el-dialog` / `el-drawer`); embedding `PopupModel` in the container is the better fit: the container owns visibility, animation and the mount point, while the model owns the form lifecycle and submit flow, so the same model works with any container.

## Schema expression integration

`TableModel.compile` compiles table column definitions and injects `$table` (the model instance) and `$state` (the `state` field):

<<< @/snippets/models/compile.ts#compile

Columns can therefore use expressions such as <code v-pre>{{$table.records.length}}</code> or <code v-pre>{{$state.keyword}}</code>, sharing the same compilation pipeline as form schemas.

## Renderer integration

- **Vue**: templates track the reactive accessors from `@formvk/reactive` automatically — bind `table.records`, `table.pagination` or `table.addPopup.visible` directly.
- **React**: wrap components that read model state with `observer` from `@formvk/react`; create the model lazily with `useState(() => new TableModel(...))`.
- **Popups**: render based on `visible` and call `onSubmit()` on save; the model closes the popup on success.

See the [API Reference](/en/models/reference) for every option, state field and method.
