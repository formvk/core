# Hooks 与组件工具

React hooks 返回的是**裸值**，不是 Vue 风格的 ref，不需要 `.value` 解包。读取响应式数据时，组件必须配合 `observer` 使用，否则状态变化不会触发重渲染。组件工具（`mapProps`、`mapReadPretty`、`connect`）把普通 React 组件适配到字段模型，返回结果会自动包裹 `observer`。

## Hooks

| Hook                   | 返回                               | 说明                                                                                                   |
| ---------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `useForm()`            | `Form`                             | `FormProvider` 提供的最近表单；缺少 Provider 时抛错，`useForm(true)` 返回 `Form \| undefined`          |
| `useField<T>()`        | `T`                                | `SchemaField` / `RecursionField` 提供的当前字段；安全读取为 `useField<T>(true)`                        |
| `useFieldSchema()`     | `Schema`                           | 当前字段的 schema；安全读取为 `useFieldSchema(true)`                                                   |
| `useExpressionScope()` | `SchemaScope`                      | 当前子树由 `ExpressionScope` / `SchemaField` 注入的表达式作用域；安全读取为 `useExpressionScope(true)` |
| `useFormEffects(fn)`   | `void`                             | 在组件生命周期内注册 `fn(form)`，卸载时自动清理                                                        |
| `useParentForm()`      | `Form \| ObjectField \| undefined` | 最近的 object 父字段；向上找不到时返回所属表单                                                         |
| `useAttach(target)`    | `T \| undefined`                   | 让模型 target 随组件生命周期调用 `onMount` / `onUnmount`                                               |
| `useTable()`           | `TableModel`                       | `TableProvider` 提供的表格模型；安全读取为 `useTable(true)`                                            |
| `usePopup()`           | `PopupModel`                       | `PopupProvider` 提供的弹窗模型；安全读取为 `usePopup(true)`                                            |

没有 `useInjectionCleaner` hook：上下文隔离已经内建在 `FormProvider` 中。

### Context 重载

所有上下文 hook 都由同一个 getter 工厂创建，支持统一的读取方式；泛型参数可把状态收窄为子类型：

```ts
const form = useForm() // Form：缺少 Provider 时抛错
const maybeForm = useForm(true) // Form | undefined：安全读取
const values = useForm('values') // Form['values']：按键读取
const email = useForm(state => state.values.email) // 选择器
const maybeValues = useForm('values', true) // 安全模式 + 按键
const field = useField<ArrayField>() // 泛型收窄为具体字段类型
const maybeField = useField<ArrayField>(true) // 泛型收窄 + 安全读取
```

非安全模式在读取不到 Provider 时会抛错，避免未注入状态被当成合法空值继续向下传；需要容错时显式传 `true`。React 版返回裸值、不建立订阅，读取响应式数据时需要配合 `observer` 使用。

### `createContextHook`

内置的 `useForm`、`useField`、`useFieldSchema`、`useExpressionScope`、`useTable`、`usePopup` 都由 `createContextHook` 创建。需要向子树注入自定义状态时，用它生成一组 `[Provider, useXxx]`，读取语义与内置 hook 完全一致。

工厂签名为 `createContextHook<State>(name, deep?)`：`name` 用于 Provider 的组件名与错误信息；`deep` 控制与外层同上下文的合并方式，传 `true` 时惰性合并（内层同名键优先），不传则整体替换。返回的 Provider 接收 `value?: State`，`useXxx` 的类型是 `ContextHook<State>`。

```ts
import { createContextHook } from '@formvk/react'

interface ToolbarState {
  submitting: boolean
  submit: () => void
}

const [ToolbarProvider, useToolbar] = createContextHook<ToolbarState>('Toolbar')
```

Provider 的 `value` 就是注入的状态；不传或传 `undefined` 等同于没有 Provider：

```tsx
<ToolbarProvider value={{ submitting: form.submitting, submit: form.submit }}>
  <Toolbar />
</ToolbarProvider>
```

内置的 `useExpressionScope` 就是以 `deep: true` 创建的，因此嵌套的 `ExpressionScope` / `SchemaField` scope 会与外层惰性合并：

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

内层 Provider 不传 `value` 时不会继承外层，而是重置上下文，读取方按未注入处理。

读取组件需要配合 `observer` 使用，否则 `submitting` 的变化不会触发重渲染：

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

读取方式与内置 hook 相同：

```ts
useToolbar() // ToolbarState：缺少 Provider 时抛错
useToolbar(true) // ToolbarState | undefined：安全读取
useToolbar('submitting') // boolean：按键读取
useToolbar(state => state.submit) // 选择器
useToolbar('submitting', true) // 安全模式 + 按键
```

缺少 Provider 时，非安全读取会抛出包含工厂名称的错误：`[formvk] Toolbar context is not available. Wrap the component with ToolbarProvider...`；传 `true` 时返回 `undefined`，且不会执行 selector。

泛型参数可把读取结果收窄为 `State` 的子类型：

```ts
useToolbar<ExtendedToolbarState>() // ExtendedToolbarState
```

> 类型说明：显式传入 `S` 时，TypeScript 会对省略的 `T` / `Key` 使用默认值，因此“泛型收窄 + key / selector”不会同时获得精确类型。需要按键读取时直接使用基础 `State` 的 key，或先收窄再用返回状态自行取属性。

### 表格与弹窗模型上下文

`@formvk/react` 为 `@formvk/models` 的 `TableModel` / `PopupModel` 内置了上下文，同样由 `createContextHook` 创建：

| Provider        | Hook         | 状态类型     |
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
  return <button onClick={() => table.onSearch()}>刷新</button>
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

`useTable` / `usePopup` 支持与其它 hook 相同的 getter 重载（按键读取、selector、安全读取），也可以传泛型收窄：`useTable<TableModel<UserRecord>>()`。

## 渲染期读取字段的约定

字段实例在渲染期同步创建，`value`、`component`、`selfErrors` 等状态都可以在同一个 render 里直接读取。需要避免的是**在渲染期遍历/订阅 `form.fields` 地址表**，例如在 render 里调用 `form.query(...)` 或 `Object.keys(form.fields)`：这类读取会让组件订阅整张地址表，同帧内子组件新建字段时会反向触发本组件更新，React 会报 `Cannot update a component while rendering a different component`。

- 单字段读取不受影响：从 `useField()` 拿到的实例读 `field.value` 是正常用法。
- 必须查询时，用 `untracked` 包住，或把查询移到事件回调 / effect 中：

```ts
import { untracked, useForm } from '@formvk/react'

const form = useForm()
// 渲染期列出字段：包在 untracked 中，不订阅地址表
const fields = untracked(() => form.query('users.*').map())
```

`untracked` 只让这次读取不进入响应式依赖；字段的创建与状态同步时机不变。

## 每个 hook 用在什么场景

| 你要构建…                                         | 使用                   | 原因                                                                                                  |
| ------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `FormProvider` 内、`SchemaField` 外的页脚或工具栏 | `useForm()`            | 读写同一个表单模型                                                                                    |
| 由 `SchemaField` 渲染的自定义控件                 | `useField()`           | 直接拿到 `value`、`onInput`、`selfErrors`                                                             |
| 渲染依赖 schema 元数据的组件                      | `useFieldSchema()`     | 读取 slot、`componentProps` 或自定义 `x-*` 字段                                                       |
| 需要与表达式共享作用域的自定义组件                | `useExpressionScope()` | 读取 `ExpressionScope` / `SchemaField` 注入的 scope；作用域外可用 `useExpressionScope(true)` 安全读取 |
| 需要注册表单级 effects 的区块                     | `useFormEffects()`     | 卸载时自动清理                                                                                        |
| 字段子树内需要访问所属表单                        | `useParentForm()`      | 会沿 object 字段父级向上查找                                                                          |
| 把外部创建的模型绑定到组件生命周期                | `useAttach(target)`    | 随组件调用 `onMount` / `onUnmount`                                                                    |

页脚工具栏是 `useForm()` 的典型场景 —— 它位于字段下方，负责提交或局部校验：

<<< @/snippets/react/use-form-toolbar.tsx

所有 hook 都返回裸值。读取它的组件必须用 `observer` 包裹，否则工具栏按钮不会响应 `form.submitting` 的变化。

直接读取字段的自定义输入组件。注意 `observer` 包裹与显式的 props 解构：

<<< @/snippets/react/custom-input.tsx

完整字段组件契约见[自定义组件](/react/custom-components)。

## 组件工具

### `mapProps`

把字段状态映射到组件 props：

<<< @/snippets/react/component-helpers.tsx#map-props

对象的键是字段上的读取路径，字符串值是目标 prop；值为 `true` 时保持同名。返回的组件会自动包裹 `observer`，且在没有字段上下文时原样透传 props，因此 connect 后的组件也可以脱离表单单独使用。

### `mapReadPretty`

当字段 pattern 为 `readPretty` 时切换到只读组件：

<<< @/snippets/react/component-helpers.tsx#read-pretty

### `connect`

组合上述工具：

<<< @/snippets/react/component-helpers.tsx#connect

## 下一步

- [React 绑定](/react/) —— `createForm`、`createSchemaOptions` 与渲染组件。
- [自定义组件](/react/custom-components) —— 字段组件与数组组件契约。
