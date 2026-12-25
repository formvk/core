# API 参考

## `TableModel`

表格模型，聚合搜索表单、分页、记录、新增/编辑弹窗与删除动作。

### 类型参数

| 参数            | 约束     | 默认值             | 说明             |
| --------------- | -------- | ------------------ | ---------------- |
| `IRecord`       | `object` | `any`              | 表格记录类型     |
| `IState`        | `object` | `any`              | 模型扩展状态类型 |
| `ISearchValues` | `object` | `Partial<IRecord>` | 搜索表单取值类型 |
| `IEditValues`   | `object` | `Partial<IRecord>` | 编辑表单取值类型 |
| `IAddValues`    | `object` | `Partial<IRecord>` | 新增表单取值类型 |

### 构造函数

```ts
new TableModel(options: TableOptions)
```

`TableOptions` 的所有字段都是可选的：

| 选项            | 类型                                         | 说明                                                                                                                                        |
| --------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `state`         | `IState`                                     | 模型扩展状态，可在 `compile` 中通过 `$state` 访问                                                                                           |
| `search`        | 见下方签名                                   | 搜索方法，返回记录数组或带分页的结果对象                                                                                                    |
| `edit`          | `(values) => Promise<boolean \| void>`       | 编辑方法，返回真值时刷新                                                                                                                    |
| `add`           | `(values) => Promise<boolean \| void>`       | 新增方法，返回真值时回到第一页刷新                                                                                                          |
| `remove`        | `(record) => Promise<boolean \| void>`       | 删除方法，返回真值时刷新                                                                                                                    |
| `auto`          | `boolean`                                    | `onMount` 时是否自动加载，默认 `true`                                                                                                       |
| `addOptions`    | `PopupOptions<IAddValues>`                   | 新增弹窗的表单选项                                                                                                                          |
| `editOptions`   | `PopupOptions<IEditValues>`                  | 编辑弹窗的表单选项                                                                                                                          |
| `searchOptions` | `TableSearchOptions<ISearchValues, IRecord>` | 搜索表单选项（`values`、`initialValues` 等）；`fetch` 字段配置搜索请求（`timeout`、`retry`、`debounce`、`dedupe`、`signal` 及生命周期回调） |
| `pagination`    | `Partial<IPagination>`                       | 初始分页，合并到默认分页之上                                                                                                                |
| `incremental`   | `boolean`                                    | 开启分页追加模式（上拉加载更多），默认 `false`                                                                                              |

`search` 的签名：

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

内部通过 `createFetch`（`mode: 'latest'`）执行搜索：新的 `search`、`onSearch` 或 `loadMore` 会自动取消上一个尚未完成的请求，并把 `context.signal` 透传给业务方法。被取代的旧搜索会静默 resolve `undefined`，其他错误保持原样抛出。`searchOptions.fetch` 可配置超时、重试、防抖、dedupe 与 `onBefore` / `onSuccess` / `onError` / `onFinally` / `onRetry` / `onCancel` 回调；`mode`、缓存、轮询与 `transform` 由模型内部固定，`fetch` 字段不会传入搜索表单。

返回数组时自动把 `total` 设为数组长度；返回 `false` 或 `void` 时保留当前记录不变。

### 递增模式

设置 `incremental: true` 后，`search` / `onSearch()` 仍按页替换记录（用于下拉刷新），`loadMore()` 则把下一页记录追加到 `records` 末尾（用于上拉加载更多）：

```ts
const table = new TableModel<UserRecord, {}, { keyword?: string }>({
  incremental: true,
  pagination: { pageSize: 20 },
  search: async (values, pagination) => {
    const { records, total } = await api.list({ ...values, ...pagination })
    return { records, pagination: { ...pagination, total } }
  },
})

await table.search() // 第 1 页
await table.loadMore() // 第 2 页，追加到 records
await table.onSearch() // 下拉刷新：回到第 1 页并替换记录
```

`hasMore` 优先根据返回的 `pagination.total` 判断；没有 `total` 时按本页条数是否达到 `pageSize` 推断。`loading` 表示首屏 / 刷新加载中，`loadingMore` 表示追加加载中。`loadMore()` 在未开启递增、首次加载未完成、正在加载或 `hasMore === false` 时不会发起请求。

### 状态

| 成员                           | 类型                      | 说明                           |
| ------------------------------ | ------------------------- | ------------------------------ |
| `state`                        | `IState`                  | 可观察的扩展状态               |
| `form`                         | `Form<ISearchValues>`     | 搜索表单实例                   |
| `pagination`                   | `IPagination`             | 当前分页，整体替换时才触发响应 |
| `records`                      | `IRecord[]`               | 当前已加载的记录               |
| `loading`                      | `boolean`                 | 首屏 / 刷新加载中              |
| `loadingMore`                  | `boolean`                 | 追加加载中                     |
| `hasMore`                      | `boolean`                 | 是否还有下一页（递增模式）     |
| `addPopup`                     | `PopupModel<IAddValues>`  | 新增弹窗模型                   |
| `editPopup`                    | `PopupModel<IEditValues>` | 编辑弹窗模型                   |
| `TableModel.defaultPagination` | `IPagination`             | 静态默认分页：`1 / 20 / 0`     |

### 方法

| 方法                         | 说明                                                  |
| ---------------------------- | ----------------------------------------------------- |
| `setPagination(pagination?)` | 合并分页字段；不传时不做任何事                        |
| `resetSearch()`              | 回到第一页，并用当前表单值重新加载（不会重置字段值）  |
| `onSearch(pagination?)`      | 传入分页时按该页加载，不传时回到第一页                |
| `search()`                   | 提交搜索表单后加载数据                                |
| `loadMore()`                 | 递增模式下追加下一页；未开启或没有更多数据时跳过      |
| `onMount()`                  | `auto` 不为 `false` 时执行一次 `onSearch()`           |
| `onUnmount()`                | 取消进行中的搜索、`loadMore` 与防抖等待               |
| `onAdd(values)`              | 调用 `add`，成功后回到第一页并刷新                    |
| `onEdit(values)`             | 调用 `edit`，成功后回到第一页并刷新                   |
| `onRemove(record, cb?)`      | 调用 `remove`，成功后刷新；传入 `cb` 时用回调替代刷新 |
| `compile(columns, scope?)`   | 编译表格列，并注入 `$table` 与 `$state`               |

## `createFetch`

响应式请求模型工厂：第一个参数是请求函数 `(params, context) => Promise<TData>`，第二个参数是请求配置。模型默认不自动发起请求，`execute()` / `refresh()` 显式触发，或配置 `auto: true` 让 `onMount()` 用 `initialParams` 执行一次。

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

与 axios 配合时，建议把 `context.signal` 传给 axios 的 `signal` 配置，这样 `timeout`、`cancel()`、`latest` 取消以及 `onUnmount()` 都能真正中止底层请求；`createFetch` 自身负责尝试级超时与重试，每次重试都会携带新的 `signal`。即使 axios 或 service 忽略 `signal`，模型也会通过竞态及时返回超时或取消结果，并丢弃迟到响应。axios 自带的 `timeout` 可以保留作为底层兜底，也可以只由 `createFetch` 的 `timeout` 统一控制。

### 配置项

| 选项                    | 类型                                      | 默认值           | 说明                                                             |
| ----------------------- | ----------------------------------------- | ---------------- | ---------------------------------------------------------------- |
| `initialData`           | `TData`                                   | `undefined`      | 初始数据                                                         |
| `initialParams`         | `TParams`                                 | `undefined`      | `auto: true` 时 `onMount()` 使用的参数                           |
| `auto`                  | `boolean`                                 | `false`          | 仅显式 `true` 时 `onMount()` 自动执行一次                        |
| `mode`                  | `'latest' \| 'parallel' \| 'queue'`       | `'latest'`       | 并发策略，见下文                                                 |
| `dedupe`                | `boolean`                                 | `false`          | 合并同 key 的进行中请求                                          |
| `key`                   | `(params) => string`                      | 稳定序列化       | dedupe 与缓存共用的 key 生成器                                   |
| `timeout`               | `number`                                  | `0`              | 单次尝试超时时间，`0` 关闭                                       |
| `retry`                 | `number \| FetchRetryOptions`             | `0`              | 重试次数或 `{ times, delay, factor, maxDelay, jitter, retryIf }` |
| `cacheTime`             | `number`                                  | `0`              | 缓存保留时间，`0` 关闭缓存                                       |
| `staleTime`             | `number`                                  | 等于 `cacheTime` | 缓存新鲜期；显式 `0` 表示有缓存也重新请求                        |
| `maxCacheSize`          | `number`                                  | `100`            | 默认内存缓存 LRU 上限                                            |
| `cache`                 | `FetchCacheStore`                         | 内置 LRU         | 可注入共享缓存，例如跨模型复用 `new MemoryFetchCache()`          |
| `keepPreviousData`      | `boolean`                                 | `true`           | 新请求开始时保留旧 `data`；`false` 时重置为 `initialData`        |
| `transform`             | `(data, info) => TData \| Promise<TData>` | 无               | 写入状态与缓存前转换响应                                         |
| `debounce`              | `number`                                  | `0`              | 请求防抖时间，合并窗口内多次调用                                 |
| `polling`               | `number \| { interval, retryOnError? }`   | 关闭             | 成功请求后的轮询配置                                             |
| `signal`                | `AbortSignal`                             | 无               | 模型级取消信号，中止全部请求与轮询                               |
| `onBefore`              | `(info) => void \| Promise<void>`         | 无               | 真正发起网络请求前触发一次                                       |
| `onSuccess` / `onError` | `(data \| error, info) => void`           | 无               | 最终成功 / 失败时触发，取消不触发 `onError`                      |
| `onFinally`             | `(info) => void`                          | 无               | 任务结束触发，`info.status` 区分成功、失败、取消                 |
| `onRetry`               | `(error, info) => void`                   | 无               | 每次重试前触发，`info` 包含 `nextAttempt` 与 `delay`             |
| `onCancel`              | `(info) => void`                          | 无               | 任务被取消时触发                                                 |
| `onCacheHit`            | `(data, info) => void`                    | 无               | 命中缓存时触发                                                   |

### 状态

| 成员           | 类型                                          | 说明                                                                   |
| -------------- | --------------------------------------------- | ---------------------------------------------------------------------- |
| `data`         | `TData \| undefined`                          | 当前数据，使用 `shallowRef`，整体替换触发更新                          |
| `error`        | `unknown`                                     | 最近一次失败的错误，初始 `null`                                        |
| `status`       | `'idle' \| 'pending' \| 'success' \| 'error'` | 派生状态                                                               |
| `loading`      | `boolean`                                     | 是否存在挂起或排队中的请求                                             |
| `pendingCount` | `number`                                      | 未完成逻辑请求数（并发 / 排队任务）                                    |
| `queuedCount`  | `number`                                      | `queue` 模式下的排队数量                                               |
| `params`       | `TParams \| undefined`                        | 最近一次发起请求的参数                                                 |
| `debouncing`   | `boolean`                                     | 是否处于防抖等待期，此时 `status` 为 `pending` 但 `loading` 为 `false` |
| `isPolling`    | `boolean`                                     | 轮询是否开启                                                           |

### 方法

| 方法                         | 说明                                                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `execute(params?, options?)` | 执行请求；不传参数时复用上次参数或 `initialParams`；`options` 支持 `force`、`signal`、`timeout`、`retry` |
| `refresh(options?)`          | 使用最近一次参数强制重新请求，绕过防抖、dedupe 与缓存新鲜命中                                            |
| `cancel(reason?)`            | 取消进行中、排队中与防抖等待的请求，并停止轮询                                                           |
| `reset()`                    | 取消请求并恢复 `initialData`、清空错误与参数                                                             |
| `mutate(updater)`            | 本地更新 `data` 并同步写入当前参数对应的缓存                                                             |
| `clearCache(key?)`           | 清空全部缓存或指定 key / 参数对应的缓存                                                                  |
| `onMount()`                  | 登记挂载；`auto: true` 时用 `initialParams` 执行一次                                                     |
| `onUnmount()`                | 取消全部请求、清理防抖、超时、重试与轮询定时器                                                           |
| `startPolling(interval?)`    | 开启或恢复轮询，未执行过请求时不立即调度                                                                 |
| `stopPolling()`              | 停止后续轮询调度，不取消当前请求                                                                         |

### 并发与缓存

- `latest`：默认模式；新请求取消旧请求，旧 Promise 以 `FetchError('CANCELED')` reject，迟到结果不会写入状态。
- `parallel`：所有请求并行执行，各自 resolve 自己的结果；`data` / `error` 只由最后发起的请求写入，`pendingCount` 统计全部进行中任务。
- `queue`：请求按顺序串行执行，单个任务失败不会阻塞后续任务；`cancel()` 会清空队列。
- `dedupe` 独立于 `mode`：同 key 进行中请求只调用一次 service，所有调用方共享结果；单个调用方 `signal` 取消只拒绝自己，最后一个等待者取消时才 abort 底层请求；`force: true` 绕过 dedupe。
- 缓存仅在 `cacheTime > 0` 时启用；成功结果经过 `transform` 后写入。`staleTime` 内直接命中不发请求；新鲜期外但未过期的缓存会先作为当前 `data` 展示，再后台重新请求。`refresh()` 与 `force: true` 绕过缓存。
- 取消与超时错误为 `FetchError`（`code: 'CANCELED' | 'TIMEOUT'`）；service 抛出的业务错误保持原样透传，不二次包装。

## `PopupModel`

弹窗表单模型，`open` 时重建表单，提交成功（回调返回真值）后自动关闭。它只管理表单状态与可见性，不渲染任何容器——`Dialog` / `Drawer` 由 UI 库提供，把模型放进容器内使用。

### `PopupOptions`

`PopupOptions<IValues>` 继承 `IFormProps<IValues>`，即 `createForm` 支持的全部表单选项。

### 状态

| 成员      | 类型            | 说明         |
| --------- | --------------- | ------------ |
| `visible` | `boolean`       | 弹窗是否可见 |
| `form`    | `Form<IValues>` | 当前表单实例 |

### 方法

| 方法                            | 说明                                                |
| ------------------------------- | --------------------------------------------------- |
| `constructor(submit, options?)` | `submit` 返回真值时关闭弹窗                         |
| `open(values?, initialValues?)` | 用传入值重建表单并显示；不传时保留 `options` 默认值 |
| `close()`                       | 隐藏弹窗，不销毁表单                                |
| `onSubmit()`                    | 提交表单并返回 `submit` 的结果                      |
| `createForm(options?)`          | `protected`，子类可覆盖表单创建逻辑                 |

> `open()` 会重建 `form` 实例。包裹模型的 `FormProvider` 会在实例切换时自动卸载旧表单（`useAttach`）；如果直接持有 `form`、不经过 `FormProvider`，请在 `open()` 前自行对旧实例调用 `form.onUnmount()`。

## 类型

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

`TableScope` 描述渲染层可用的模型上下文，便于表格组件复用同一套泛型。
