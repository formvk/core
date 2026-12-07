# Hooks 与组件工具

React hooks 返回的是**裸值**，不是 Vue 风格的 ref，不需要 `.value` 解包。组件工具（`mapProps`、`mapReadPretty`、`connect`）把普通 React 组件适配到字段模型，返回结果会自动包裹 `observer`。

## Hooks

| Hook                   | 返回                               | 说明                                                                                                   |
| ---------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `useForm()`            | `Form`                             | `FormProvider` 提供的最近表单；缺少 Provider 时抛错，`useForm(true)` 返回 `Form \| undefined`          |
| `useField<T>()`        | `T`                                | `SchemaField` / `RecursionField` 提供的当前字段；安全读取为 `useField<T>(true)`                        |
| `useFieldSchema()`     | `Schema`                           | 当前字段的 schema；安全读取为 `useFieldSchema(true)`                                                   |
| `useExpressionScope()` | `SchemaScope`                      | 当前子树由 `ExpressionScope` / `SchemaField` 注入的表达式作用域；安全读取为 `useExpressionScope(true)` |
| `useFormEffects(fn)`   | `void`                             | 在组件生命周期内注册 `fn(form)`，卸载时自动清理                                                        |
| `useParentForm()`      | `Form \| ObjectField \| undefined` | 最近字段所属的表单，会沿 object 字段父级向上查找                                                       |
| `useAttach(target)`    | `T \| undefined`                   | 让模型 target 随组件生命周期调用 `onMount` / `onUnmount`                                               |

没有 `useInjectionCleaner` hook：上下文隔离已经内建在 `FormProvider` 中。

### Getter 重载

所有上下文 hook 都由同一个 getter 工厂创建，支持统一的读取方式：

```ts
const form = useForm() // Form：缺少 Provider 时抛错
const maybeForm = useForm(true) // Form | undefined：安全读取
const values = useForm('values') // Form['values']：按键读取
const email = useForm(state => state.values.email) // 选择器
const maybeValues = useForm('values', true) // 安全模式 + 按键
```

`useField<T>()` / `useField<T>(true)` 额外保留字段类型收窄能力，其余重载与上面一致。非安全模式在读取不到 Provider 时会抛错，避免未注入状态被当成合法空值继续向下传；需要容错时显式传 `true`。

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
