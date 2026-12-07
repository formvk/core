# Hooks 与组件工具

Hooks 用于在 `SchemaField` / `RecursionField` 渲染的组件中读取当前表单与字段。组件工具（`mapProps`、`mapModelValue`、`mapReadPretty`、`connect`）把普通 Vue 组件适配到字段模型，适合封装既有组件库。

## Hooks

| Hook                           | 返回                                            | 说明                                                                                                       |
| ------------------------------ | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `useForm()`                    | `ComputedRef<Form>`                             | `FormProvider` 提供的最近表单；缺少 Provider 时抛错，`useForm(true)` 返回 `ComputedRef<Form \| undefined>` |
| `useField<T>()`                | `ComputedRef<T>`                                | `SchemaField` / `RecursionField` 提供的当前字段；安全读取为 `useField<T>(true)`                            |
| `useFieldSchema()`             | `ComputedRef<Schema>`                           | 当前字段的 schema；安全读取为 `useFieldSchema(true)`                                                       |
| `useExpressionScope()`         | `ComputedRef<SchemaScope>`                      | 当前子树由 `ExpressionScope` / `SchemaField` 注入的表达式作用域；安全读取为 `useExpressionScope(true)`     |
| `useFormEffects(fn)`           | `void`                                          | 在组件生命周期内注册 `fn(form)`                                                                            |
| `useParentForm()`              | `ComputedRef<Form \| ObjectField \| undefined>` | 最近的 object 父字段；向上找不到时返回所属表单                                                             |
| `useAttach(ref)`               | `Ref<T>`                                        | 让模型 ref 随组件生命周期调用 `onMount` / `onUnmount`                                                      |
| `useInjectionCleaner(symbols)` | `void`                                          | 清理父级作用域的注入                                                                                       |

`useField()` 返回 `ComputedRef`：`<script setup>` 里通过 `.value` 读取，模板自动解包。非安全模式在字段子树之外调用时会抛错；需要容错时显式传 `true`，返回 `ComputedRef<T | undefined>`。

### Getter 重载

所有上下文 hook 都由同一个 getter 工厂创建，返回的 `ComputedRef` 保持响应式，支持统一的读取方式：

```ts
const form = useForm() // ComputedRef<Form>：缺少 Provider 时抛错
const maybeForm = useForm(true) // ComputedRef<Form | undefined>：安全读取
const values = useForm('values') // ComputedRef<Form['values']>：按键读取
const email = useForm(state => state.values.email) // 选择器，结果保持响应式
const maybeValues = useForm('values', true) // 安全模式 + 按键
```

`useField<T>()` / `useField<T>(true)` 额外保留字段类型收窄能力，其余重载与上面一致。

## 每个 hook 用在什么场景

| 你要构建…                                         | 使用                   | 原因                                                                                                  |
| ------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `FormProvider` 内、`SchemaField` 外的页脚或工具栏 | `useForm()`            | 读写同一个表单模型                                                                                    |
| 由 `SchemaField` 渲染的自定义控件                 | `useField()`           | 直接拿到 `value`、`onInput`、`selfErrors`                                                             |
| 渲染依赖 schema 元数据的组件                      | `useFieldSchema()`     | 读取 slot、`componentProps` 或自定义 `x-*` 字段                                                       |
| 需要与表达式共享作用域的自定义组件                | `useExpressionScope()` | 读取 `ExpressionScope` / `SchemaField` 注入的 scope；作用域外可用 `useExpressionScope(true)` 安全读取 |
| 需要注册表单级 effects 的区块                     | `useFormEffects()`     | 随组件生命周期自动清理                                                                                |
| 字段子树内需要访问所属表单                        | `useParentForm()`      | 沿 object 字段父级向上查找                                                                            |
| 把外部创建的模型绑定到组件生命周期                | `useAttach(ref)`       | 随组件调用 `onMount` / `onUnmount`                                                                    |

页脚工具栏是 `useForm()` 的典型场景 —— 它位于字段下方，负责提交或局部校验。模板会自动解包 computed ref，因此不需要写 `.value`：

<<< @/snippets/vue/use-form-toolbar.vue

直接读取字段的自定义输入组件：

<<< @/snippets/vue/custom-input.vue

完整的字段组件契约见[自定义组件](/vue/custom-components)。

## 组件工具

### `mapProps`

把字段状态映射到组件 props：

<<< @/snippets/vue/component-helpers.ts#map-props

对象的键是字段上的读取路径，字符串值是目标 prop；值为 `true` 时保持同名。

### `mapModelValue`

把 `modelValue` 双向绑定转换为 `value`（或指定 prop），适配只支持 `v-model:value` 的组件库：

<<< @/snippets/vue/component-helpers.ts#model-value

### `mapReadPretty`

当字段 pattern 为 `readPretty` 时切换到只读组件：

<<< @/snippets/vue/component-helpers.ts#read-pretty

### `connect`

组合上述工具：

<<< @/snippets/vue/component-helpers.ts#connect

连接后的组件会被 `markRaw` 标记；在字段子树之外使用时原样透传 props。

## 下一步

- [Vue 绑定](/vue/) —— `createForm`、`createSchemaOptions` 与渲染组件。
- [自定义组件](/vue/custom-components) —— 字段组件与数组组件契约。
