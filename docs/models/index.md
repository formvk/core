# 应用级模型

`@formvk/models` 把表格页里反复出现的「搜索表单 + 分页 + 记录 + 新增/编辑弹窗 + 删除」收敛为与 UI 无关的模型。同一份模型代码可以同时驱动 Vue 与 React，渲染层只读取状态、调用方法。

> 相关参考：[核心](/core/) —— `createForm` 与表单模型；[Schema](/schema/) —— 表达式与 `Schema.compile`；[Vue](/vue/) / [React](/react/) —— 渲染绑定。

## 安装

```bash
pnpm add @formvk/models
```

包只依赖 `@formvk/core`、`@formvk/schema`、`@formvk/reactive`、`@formvk/shared` 与 `@swc/helpers`，不会引入任何 UI 库。

## 快速开始

下面的示例把 `TableModel` 绑定到原生表格：搜索、分页、新增、编辑、删除都由模型完成，组件只负责渲染。

<demo vue="../demos/zh/models-table.vue" stackblitz="true" />

React 侧使用同一份模型，只需要用 `observer` 包裹组件，让渲染追踪模型的响应式访问器：

<demo react="../demos/react/zh/models-table.tsx" stackblitz="true" />

## 模型组成

### `TableModel`

把搜索表单、分页、记录与新增/编辑弹窗聚合在一个实例里：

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

- `search` 返回数组时自动按条数计算 `total`，返回对象时合并其 `pagination`。
- `search` 的第三个可选参数是 `{ signal, requestId }`，直接交给 `fetch` / `axios` 即可在翻页、刷新或卸载时真正取消底层请求。
- `searchOptions.fetch` 复用 `createFetch` 的超时、重试、防抖、dedupe 与生命周期回调；搜索内部固定 `latest` 并发策略。
- `add` / `edit` 返回 `true` 时自动刷新，并回到第一页；对应弹窗由 `PopupModel` 自动关闭。
- `remove` 返回 `true` 时刷新；传入第二个参数可以用自定义回调替代内置的 `search`。
- `onMount` 默认触发一次搜索，`auto: false` 时跳过，便于在路由或权限就绪后手动加载；`onUnmount()` 会取消进行中的搜索。

#### 递增模式

移动端上拉加载更多时开启 `incremental`，用 `loadMore()` 追加下一页；下拉刷新仍调用 `onSearch()` 回到第一页：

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
await table.loadMore() // records 末尾追加下一页
await table.onSearch() // 下拉刷新：替换为第一页
```

渲染层可按 `loading` / `loadingMore` / `hasMore` 显示加载态与“没有更多了”。

下面的示例用原生列表模拟移动端交互：下拉刷新回到第一页，点击“加载更多”调用 `loadMore()` 追加下一页：

<demo vue="../demos/zh/models-table-incremental.vue" stackblitz="true" />

<demo react="../demos/react/zh/models-table-incremental.tsx" stackblitz="true" />

### `createFetch`

`createFetch(service, options)` 把任意异步接口封装成响应式请求模型，默认不自动请求；适合详情页、远程搜索、下拉数据源等独立接口场景。`TableModel` 的搜索也复用了它。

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

- 第一个参数是请求函数，第二个参数是配置；模型状态 `data` / `error` / `status` / `loading` 均为响应式，Vue 模板与 React `observer` 可直接读取。
- `mode` 支持 `latest`（默认，取消旧请求）/ `parallel`（并行，各自返回结果，最新请求写入状态）/ `queue`（串行排队）；`dedupe` 可合并同 key 进行中请求。
- `timeout`、`retry` / `retryIf`、`debounce`、`polling`、`cacheTime` / `staleTime`、`mutate` 与完整生命周期钩子可按需组合。
- 与 axios 或原生 `fetch` 配合时把 `context.signal` 传给底层请求，取消、超时与重试才能真正中止网络请求；即使底层忽略 `signal`，模型也会通过竞态及时结束并丢弃迟到响应。

### `PopupModel`

新增/编辑弹窗由 `PopupModel` 承载。`TableModel` 已经创建了 `addPopup` 与 `editPopup`，也可以单独使用：

```ts
import { PopupModel } from '@formvk/models'

const popup = new PopupModel(values => save(values))

popup.open({ name: 'Alice' })
await popup.onSubmit() // 提交成功（返回真值）后自动关闭
```

`open(values?, initialValues?)` 会重建内部表单，因此每次打开都是干净的状态；`close()` 只控制可见性，不销毁表单。

## 不提供弹窗组件

本包只提供模型，不提供 `FormDialog` / `FormDrawer` 这类开箱即用的容器组件。弹窗与抽屉交给具体 UI 库（如 Ant Design `Modal`、Element Plus `el-dialog` / `el-drawer`），把 `PopupModel` 放进容器里更合适：容器负责可见性、动画与挂载位置，模型负责表单生命周期与提交流程，二者解耦后同一份模型可以复用到任意容器。

## 与 schema 表达式集成

`TableModel.compile` 编译表格列配置，并注入 `$table`（模型实例）与 `$state`（`state` 字段）：

<<< @/snippets/models/compile.ts#compile

因此列配置里可以直接写 <code v-pre>{{$table.records.length}}</code>、<code v-pre>{{$state.keyword}}</code> 这类表达式，与表单 schema 使用同一套编译能力。

## 渲染层集成

- **Vue**：模板会自动追踪 `@formvk/reactive` 的响应式访问器，直接绑定 `table.records`、`table.pagination`、`table.addPopup.visible` 即可。
- **React**：用 `observer`（来自 `@formvk/react`）包裹读取模型状态的组件；模型实例建议通过 `useState(() => new TableModel(...))` 惰性创建。
- **弹窗**：读取 `visible` 决定是否渲染，提交时调用 `onSubmit()`；成功后模型会自动关闭。

完整的选项、状态与方法见 [API 参考](/models/reference)。
