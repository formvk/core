# API Reference

## `TableModel`

The table model that aggregates the search form, pagination, records, add/edit popups and removal actions.

### Type parameters

| Parameter       | Constraint | Default            | Description             |
| --------------- | ---------- | ------------------ | ----------------------- |
| `IRecord`       | `object`   | `any`              | Table record type       |
| `IState`        | `object`   | `any`              | Extra model state type  |
| `ISearchValues` | `object`   | `Partial<IRecord>` | Search form values type |
| `IEditValues`   | `object`   | `Partial<IRecord>` | Edit form values type   |
| `IAddValues`    | `object`   | `Partial<IRecord>` | Add form values type    |

### Constructor

```ts
new TableModel(options: TableOptions)
```

Every `TableOptions` field is optional:

| Option          | Type                                         | Description                                                                                                                                                                 |
| --------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `state`         | `IState`                                     | Extra state, available in `compile` through `$state`                                                                                                                        |
| `search`        | See signature below                          | Search method returning records or a result with pagination                                                                                                                 |
| `edit`          | `(values) => Promise<boolean \| void>`       | Edit method; a truthy result refreshes the table                                                                                                                            |
| `add`           | `(values) => Promise<boolean \| void>`       | Add method; a truthy result refreshes from page one                                                                                                                         |
| `remove`        | `(record) => Promise<boolean \| void>`       | Remove method; a truthy result refreshes the table                                                                                                                          |
| `auto`          | `boolean`                                    | Whether `onMount` loads automatically, defaults to `true`                                                                                                                   |
| `addOptions`    | `PopupOptions<IAddValues>`                   | Form options for the add popup                                                                                                                                              |
| `editOptions`   | `PopupOptions<IEditValues>`                  | Form options for the edit popup                                                                                                                                             |
| `searchOptions` | `TableSearchOptions<ISearchValues, IRecord>` | Search form options (`values`, `initialValues`, ...); the `fetch` field configures the request (`timeout`, `retry`, `debounce`, `dedupe`, `signal` and lifecycle callbacks) |
| `pagination`    | `Partial<IPagination>`                       | Initial pagination merged over the defaults                                                                                                                                 |
| `incremental`   | `boolean`                                    | Enables append mode (load more), defaults to `false`                                                                                                                        |

The `search` signature:

```ts
interface TableSearchContext {
  signal: AbortSignal
  requestId: number
}

search?: (
  values: ISearchValues,
  pagination: IPagination,
  context?: TableSearchContext
) => Promise<ITableResult<IRecord> | false | void | IRecord[]>
```

Search internally runs through `createFetch` with `mode: 'latest'`: a new `search`, `onSearch` or `loadMore` cancels the previous in-flight request and forwards `context.signal` to your service. Superseded searches resolve `undefined` silently, while other errors keep propagating. `searchOptions.fetch` accepts timeout, retry, debounce, dedupe and `onBefore` / `onSuccess` / `onError` / `onFinally` / `onRetry` / `onCancel`; `mode`, cache, polling and `transform` are fixed internally, and `fetch` is stripped before form options are passed to `createForm`.

Returning an array derives `total` from its length; returning `false` or `void` keeps the current records untouched.

### Incremental mode

With `incremental: true`, `search` / `onSearch()` still replace records page by page (pull-to-refresh), while `loadMore()` appends the next page to `records` (infinite scroll):

```ts
const table = new TableModel<UserRecord, {}, { keyword?: string }>({
  incremental: true,
  pagination: { pageSize: 20 },
  search: async (values, pagination) => {
    const { records, total } = await api.list({ ...values, ...pagination })
    return { records, pagination: { ...pagination, total } }
  },
})

await table.search() // page 1
await table.loadMore() // page 2, appended to records
await table.onSearch() // pull-to-refresh: back to page 1, records replaced
```

`hasMore` is derived from the returned `pagination.total` when available, otherwise from whether the page length reaches `pageSize`. `loading` covers the first page / refresh, `loadingMore` covers appends. `loadMore()` makes no request when incremental mode is off, the first load has not finished, a load is in flight, or `hasMore === false`.

### State

| Member                         | Type                      | Description                                           |
| ------------------------------ | ------------------------- | ----------------------------------------------------- |
| `state`                        | `IState`                  | Observable extra state                                |
| `form`                         | `Form<ISearchValues>`     | Search form instance                                  |
| `pagination`                   | `IPagination`             | Current pagination; replacing the whole object reacts |
| `records`                      | `IRecord[]`               | Loaded records                                        |
| `loading`                      | `boolean`                 | First page / refresh in progress                      |
| `loadingMore`                  | `boolean`                 | Append in progress                                    |
| `hasMore`                      | `boolean`                 | Whether another page exists (incremental mode)        |
| `addPopup`                     | `PopupModel<IAddValues>`  | Add popup model                                       |
| `editPopup`                    | `PopupModel<IEditValues>` | Edit popup model                                      |
| `TableModel.defaultPagination` | `IPagination`             | Static defaults: `1 / 20 / 0`                         |

### Methods

| Method                       | Description                                                         |
| ---------------------------- | ------------------------------------------------------------------- |
| `setPagination(pagination?)` | Merges pagination fields; a no-op when omitted                      |
| `resetSearch()`              | Loads from page one with the current form values (fields are kept)  |
| `onSearch(pagination?)`      | Loads the given page, or page one when omitted                      |
| `search()`                   | Submits the search form, then loads data                            |
| `loadMore()`                 | Appends the next page in incremental mode; skipped otherwise        |
| `onMount()`                  | Runs `onSearch()` once unless `auto` is `false`                     |
| `onUnmount()`                | Cancels in-flight searches, `loadMore` and pending debounce batches |
| `onAdd(values)`              | Calls `add`; on success returns to page one and refreshes           |
| `onEdit(values)`             | Calls `edit`; on success returns to page one and refreshes          |
| `onRemove(record, cb?)`      | Calls `remove`; on success refreshes, or runs `cb` instead          |
| `compile(columns, scope?)`   | Compiles table columns with `$table` and `$state` injected          |

## `createFetch`

Factory for a reactive request model: the first argument is `(params, context) => Promise<TData>`, the second is the request configuration. The model never requests automatically by default — trigger it with `execute()` / `refresh()`, or set `auto: true` so `onMount()` runs once with `initialParams`.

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
detail.onUnmount()
```

For axios, pass `context.signal` as axios `signal` so `timeout`, `cancel()`, `latest` cancellations and `onUnmount()` can abort the underlying request. `createFetch` handles per-attempt timeout and retry with a fresh `signal` for each attempt. Even if axios or the service ignores `signal`, the model races against abort/timeout to fail fast and discards late responses. You can keep axios `timeout` as a lower-level fallback or rely solely on `createFetch`'s `timeout`.

### Options

| Option                  | Type                                      | Default            | Description                                                                |
| ----------------------- | ----------------------------------------- | ------------------ | -------------------------------------------------------------------------- |
| `initialData`           | `TData`                                   | `undefined`        | Initial data                                                               |
| `initialParams`         | `TParams`                                 | `undefined`        | Params used by `onMount()` when `auto: true`                               |
| `auto`                  | `boolean`                                 | `false`            | Only runs once on `onMount()` when explicitly `true`                       |
| `mode`                  | `'latest' \| 'parallel' \| 'queue'`       | `'latest'`         | Concurrency strategy, see below                                            |
| `dedupe`                | `boolean`                                 | `false`            | Shares in-flight requests with the same key                                |
| `key`                   | `(params) => string`                      | stable stringify   | Key generator shared by dedupe and cache                                   |
| `timeout`               | `number`                                  | `0`                | Per-attempt timeout in ms; `0` disables                                    |
| `retry`                 | `number \| FetchRetryOptions`             | `0`                | Retry count or `{ times, delay, factor, maxDelay, jitter, retryIf }`       |
| `cacheTime`             | `number`                                  | `0`                | Cache retention in ms; `0` disables cache                                  |
| `staleTime`             | `number`                                  | equals `cacheTime` | Cache freshness window; explicit `0` always revalidates                    |
| `maxCacheSize`          | `number`                                  | `100`              | LRU capacity of the default memory cache                                   |
| `cache`                 | `FetchCacheStore`                         | built-in LRU       | Inject a shared cache, e.g. `new MemoryFetchCache()`                       |
| `keepPreviousData`      | `boolean`                                 | `true`             | Keep old `data` when a new request starts; `false` resets to `initialData` |
| `transform`             | `(data, info) => TData \| Promise<TData>` | none               | Transform response before state and cache                                  |
| `debounce`              | `number`                                  | `0`                | Coalesce calls within the window                                           |
| `polling`               | `number \| { interval, retryOnError? }`   | off                | Poll after successful requests                                             |
| `signal`                | `AbortSignal`                             | none               | Model-level signal aborting all requests and polling                       |
| `onBefore`              | `(info) => void \| Promise<void>`         | none               | Runs once before the network attempt starts                                |
| `onSuccess` / `onError` | `(data \| error, info) => void`           | none               | Runs once on final success / error; cancellation skips `onError`           |
| `onFinally`             | `(info) => void`                          | none               | Runs when a task settles; `info.status` is success, error or canceled      |
| `onRetry`               | `(error, info) => void`                   | none               | Runs before each retry; `info` includes `nextAttempt` and `delay`          |
| `onCancel`              | `(info) => void`                          | none               | Runs when a task is canceled                                               |
| `onCacheHit`            | `(data, info) => void`                    | none               | Runs when a fresh cache entry hits                                         |

### State

| Member         | Type                                          | Description                                                                        |
| -------------- | --------------------------------------------- | ---------------------------------------------------------------------------------- |
| `data`         | `TData \| undefined`                          | Current data (shallowRef; replaced as a whole)                                     |
| `error`        | `unknown`                                     | Last failure, initially `null`                                                     |
| `status`       | `'idle' \| 'pending' \| 'success' \| 'error'` | Derived status                                                                     |
| `loading`      | `boolean`                                     | Whether any request is in flight or queued                                         |
| `pendingCount` | `number`                                      | Unresolved logical requests (concurrent / queued tasks)                            |
| `queuedCount`  | `number`                                      | Pending tasks in `queue` mode                                                      |
| `params`       | `TParams \| undefined`                        | Params of the latest request                                                       |
| `debouncing`   | `boolean`                                     | Waiting inside a debounce window; `status` is `pending` while `loading` is `false` |
| `isPolling`    | `boolean`                                     | Whether polling is enabled                                                         |

### Methods

| Method                       | Description                                                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `execute(params?, options?)` | Run a request; omitting params reuses the last params or `initialParams`; options accept `force`, `signal`, `timeout`, `retry` |
| `refresh(options?)`          | Force a request with the latest params, bypassing debounce, dedupe and fresh cache                                             |
| `cancel(reason?)`            | Cancel in-flight, queued and debounced requests and stop polling                                                               |
| `reset()`                    | Cancel requests, restore `initialData`, clear error and params                                                                 |
| `mutate(updater)`            | Update `data` locally and sync the cache entry for the current params                                                          |
| `clearCache(key?)`           | Clear all cache or the entry for a key / params                                                                                |
| `onMount()`                  | Mark mounted; runs once with `initialParams` when `auto: true`                                                                 |
| `onUnmount()`                | Cancel all requests and timers (debounce, timeout, retry, polling)                                                             |
| `startPolling(interval?)`    | Enable or resume polling without scheduling before any request                                                                 |
| `stopPolling()`              | Stop future polling without canceling the current request                                                                      |

### Concurrency and cache

- `latest`: default mode; a new request cancels the old one, whose Promise rejects with `FetchError('CANCELED')`; late responses are ignored.
- `parallel`: all requests run concurrently and resolve independently; only the latest started request writes `data` / `error`; `pendingCount` counts every in-flight task.
- `queue`: requests run serially; a failure does not block later tasks; `cancel()` clears the queue.
- `dedupe` is independent of `mode`: concurrent calls with the same key invoke the service once and share the result; aborting one caller's `signal` only rejects that caller, and the underlying request is aborted when the last waiter cancels; `force: true` bypasses dedupe.
- Cache is enabled only when `cacheTime > 0`; successful results are stored after `transform`. Hits within `staleTime` resolve without a request; stale-but-retained entries are shown as current `data` while revalidating. `refresh()` and `force: true` bypass the cache.
- Cancellation and timeout produce `FetchError` (`code: 'CANCELED' | 'TIMEOUT'`); service errors propagate untouched.

## `PopupModel`

The popup form model. It rebuilds the form on `open` and closes automatically when the submit callback returns a truthy value. It only manages form state and visibility and renders no container — `Dialog` / `Drawer` come from your UI library; mount the model inside the container.

### `PopupOptions`

`PopupOptions<IValues>` extends `IFormProps<IValues>`, i.e. every form option accepted by `createForm`.

### State

| Member    | Type            | Description               |
| --------- | --------------- | ------------------------- |
| `visible` | `boolean`       | Whether the popup is open |
| `form`    | `Form<IValues>` | Current form instance     |

### Methods

| Method                          | Description                                                            |
| ------------------------------- | ---------------------------------------------------------------------- |
| `constructor(submit, options?)` | `submit` returning a truthy value closes the popup                     |
| `open(values?, initialValues?)` | Rebuilds the form with given values and opens; omitting keeps defaults |
| `close()`                       | Hides the popup without destroying the form                            |
| `onSubmit()`                    | Submits the form and resolves with the `submit` result                 |
| `createForm(options?)`          | `protected`; subclasses can override form creation                     |

> `open()` creates a new `form` instance. A wrapping `FormProvider` unmounts the previous form when the instance changes (`useAttach`); if you hold `form` directly without `FormProvider`, call `form.onUnmount()` on the old instance before `open()`.

## Types

```ts
interface IPagination {
  current: number
  pageSize: number
  total: number
}

interface ITableResult<IRecord extends object> {
  records?: IRecord[]
  pagination?: IPagination
}

type TableScope<Model extends TableModel = TableModel, State = Model['state']> = {
  $table: Model
  $state: State
}
```

`TableScope` describes the model context available to renderers, so table components can share the same generic shape.
