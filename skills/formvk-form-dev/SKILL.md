---
name: formvk-form-dev
description: Build Vue 3 or React forms with formvk (schema, validation, reactions, arrays, custom controls). Use for formvk forms, 表单 schema, 校验, 联动, 数组字段, 自定义控件. Do not use for formvk internals, bridge packages, or other form libraries.
---

# Formvk 表单开发

用 formvk 在 Vue 3 或 React 应用中构建表单。按「开发流程」走完主路径，细节查对应小节与 [Vue 速查](references/vue.md) / [React 速查](references/react.md)。

## 文档入口

需要确认 API 细节时直接抓取对应页面，不要凭记忆猜：

- 全站索引：[llms.txt](https://formvk.github.io/core/llms.txt)
- 单页 Markdown：任意文档路径加 `.md`，默认即中文，如 [Vue 自定义组件](https://formvk.github.io/core/vue/custom-components.md)
- 英文页面在路径中加 `en/`，如 [English Custom Components](https://formvk.github.io/core/en/vue/custom-components.md)
- 全量正文 [llms-full.txt](https://formvk.github.io/core/llms-full.txt) 体积大，只在需要跨页检索时使用
- 抓取失败或页面 404 时：先用本 skill 与两个 references 的写法；仍不确定时让用户确认 formvk 版本或贴出对应文档，不要编造 API；在 formvk 仓库内可直接查 `packages/*/src`。

## 入口包

| 用途                   | Vue 3          | React                                                |
| ---------------------- | -------------- | ---------------------------------------------------- |
| 表单、渲染、schema DSL | `@formvk/vue`  | `@formvk/react`                                      |
| 模型类型、effect 钩子  | `@formvk/core` | `@formvk/core`                                       |
| `observer`             | 不需要         | `@formvk/reactive-react`（`@formvk/react` 也重导出） |

- 两个绑定包都完整重导出 `@formvk/core` 与 `@formvk/schema`，`createForm`、`createSchema`、`createSchemaOptions`、`FormProvider`、`SchemaField` 优先从绑定包导入。
- `OptionsProvider` 不是绑定包的具名导出，它由 `createSchemaOptions(...)` 返回，必须解构得到。
- `onFieldValueChange`、`onFormSubmit` 等 effect 钩子，以及 `Field`、`ArrayField` 等模型类型，从 `@formvk/core` 导入（从绑定包导入也可用）。
- React 组件读取字段或表单状态时必须用 `observer` 包裹；Vue 不需要。

## 默认规则：Select 枚举

- **Schema 侧默认用 `enum`**：选项写在字段 schema 顶层 `enum: [...]` 或 `enum: '{{ $options }}'`（支持 `{ label, value }`），不要写 `componentProps.options`。`enum` 在运行时落到 `field.dataSource`。
- **控件侧默认消费 `field.dataSource`**：Select 等枚举控件未传 `options` 时默认从 `field.dataSource` 取枚举值；显式 `options` 优先。业务只需写 `f.Select({ enum: [...] })`，不需要再传 `componentProps.options`。

## 开发流程

1. **定框架与入口包**：Vue 3 用 `@formvk/vue`；React 用 `@formvk/react` + `@formvk/reactive-react`。
2. **模块级建 schema**：`createSchemaOptions({ components, voidComponents, arrayComponents, defaultDecorator, scope, patches })` 得到 `{ OptionsProvider, fragment: f }`，再用 `createSchema({...})` 组装 schema；写在独立模块或文件顶部，只构建一次。
3. **表单组件内建 form**：Vue 在 `<script setup>` 里 `createForm(...)`；React 用 `useState(() => createForm(...))`。应用最外层渲染一次 `OptionsProvider`，再 `FormProvider` → `SchemaField`。
4. **字段状态写 schema 顶层键**：`title`、`description`、`required`、`disabled` / `readOnly` / `readPretty`、`visible`、`default` 不复制进 `componentProps`。
5. **动态数据走 `scope`**：用 `ExpressionScope` 注入响应式 scope（Vue 用 `reactive`，React 用 `reactive` + `useState` 固定引用），schema 里用 `{{ $xxx }}` 或 reaction 的 `scope.$xxx` 读取；状态变化不重建 schema。
6. **选项用 `enum`**：schema 写 `enum: [...]` 或 `enum: '{{ $options }}'`，运行时落在 `field.dataSource`，不要写 `componentProps.options`；Select 等枚举控件未传 `options` 时会默认消费 `field.dataSource`。
7. **联动**：派生值用表达式；字段状态切换用 `reactions`；命令式/异步逻辑用 `effects`（`onFieldValueChange` 等）。
8. **提交与重置**：`await form.submit()`、`form.validate(pattern?)`、`form.reset(pattern?, options?)`。

## 排错

- 页面出现同名原生标签、样式全丢 → 组件名没注册进 `components` map，或 `OptionsProvider` 没包住；在 `SchemaField` 上传 `components` 覆盖注入。
- 状态变化后字段反复重建 / 输入失焦 → `createSchema` 写进了组件渲染、`computed` 或 `useMemo`；把 schema 移到模块级，动态数据改走 `scope`。
- React 值变了界面不更新 → 读取字段/表单状态的组件漏了 `observer`；用 `FormConsumer` 或 `mapProps` 等已自动包裹的组件。
- `useField()` 报 context 不存在 → 组件不在 `SchemaField` / `RecursionField` 子树内；移到字段子树内，或改用安全读取 `useField(true)`。
- 下拉选项为空 → 控件未传 `options` 时没有默认读取 `field.dataSource`；默认应支持 `options ?? field.dataSource`，只认 `options` 的第三方控件由桥接层 `mapProps({ dataSource: 'options' })` 转换。
- `f.Input` / `f.ArrayItems` 类型报不存在 → 组件名没在组件 map 声明（类型层面）；补注册，或退回 `f.Field({ component: 'Input' })`，数组组件还需 `arrayComponents`。

## 心智模型

- schema 是静态数据，放模块级，只构建一次，可跨表单实例复用；form 是有状态模型，在组件内创建。
- `FormProvider` 提供 form，并重置内层的字段 / schema / scope / options 上下文；`ExpressionScope` 必须放在 `FormProvider` 内部。
- `SchemaField` 消费 schema，字段组件通过 `useField()` 读取当前字段；`OptionsProvider` 在应用最外层注入一次即可。

## 最优路线

能静态就不动态，能走 `scope` 就不要重建 schema：

1. **schema 放模块级**：`createSchemaOptions` 与 `createSchema` 写在独立模块或文件顶部；不要在 React 渲染 / `useMemo` 或 Vue `<script setup>` 里按状态重建。
2. **动态数据走 `scope`**：label、placeholder、权限、远程选项等通过 `ExpressionScope` 注入（Vue `reactive`，React `reactive` + `useState`），schema 里用 `{{ $xxx }}` 或 `scope.$xxx` 读取，不重建 schema。
3. **选项用 `enum`**：写 `enum: [...]` 或 `enum: '{{ $options }}'`，运行时落在 `field.dataSource`，不要写 `componentProps.options`。
4. **字段状态写 schema 顶层键**：`title`、`description`、`required`、`disabled` / `readOnly` / `readPretty`、`visible`、`default` 不复制进 `componentProps`；`default` 映射为 `field.initialValue`。

```ts
// schema.ts —— 模块级，只构建一次；f 来自 createSchemaOptions
export const schema = createSchema({
  plan: f.Select({ title: '{{ $planLabel }}', enum: '{{ $planOptions }}' }),
  seats: { type: 'number', component: 'Input', title: 'Seats' },
  note: f.Input({
    title: 'Note',
    componentProps: { placeholder: '{{ $notePlaceholder }}' },
    reactions: (field, scope) => {
      field.required = field.record.plan === 'pro' && scope.$enforceNote
    },
  }),
})
```

```ts
// ❌ 在组件里按状态重建 schema
const schema = computed(() => createSchema({ plan: f.Select({ componentProps: { options: planOptions.value } }) }))
// ❌ 把选项塞进 componentProps，而不是 enum / field.dataSource
f.Select({ componentProps: { options: planOptions } })
// ❌ f.Input<number> 只影响类型，运行时仍是 string
f.Input<number>({ title: 'Seats' })
```

## 组件 map 与 `f.Input`

schema 只存组件名，组件先注册进 map，再交给 `createSchemaOptions`。它返回 `OptionsProvider` 与 `fragment`，后者会为每个组件名生成动态构造器：

```ts
import { createSchemaOptions } from '@formvk/vue' // React 换成 @formvk/react

import { Input } from './components/Input'

const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { Input },
})
```

渲染时在应用最外层注入一次 `OptionsProvider`，内部所有 `SchemaField` 共享默认组件，无需再传 `components`：

```vue
<OptionsProvider>
  <FormProvider :form="form">
    <SchemaField :schema="schema" />
  </FormProvider>
</OptionsProvider>
```

```ts
const schema = createSchema({
  name: f.Input({ title: 'Name', required: true }),
  age: { type: 'number', component: 'Input', title: 'Age' },
})
```

- `createSchemaOptions` 选项：`components`（扁平 `name → component`）、`voidComponents`（布局组件 map）、`arrayComponents`（数组组件 map）、`scope`、`defaultDecorator`、`patches`。三个 map 按 `components` → `voidComponents` → `arrayComponents` 拍平，同名时后者覆盖前者；`voidComponents` / `arrayComponents` 会自动并入运行时组件映射，不需要在 `components` 里重复注册。
- 优先 `f.Input(...)`。它等价于 `f.Field({ component: 'Input', ... })`，但会自动补 `component`，并按 `Input` 的 props 校验 `componentProps`。
- `f.Input` / `f.Field` 在类型与运行时都固定产出 `type: 'string'`。泛型 `f.Input<number>(...)` 只收窄 TypeScript 的 `field.value` 类型，不改变运行时 schema。
- 需要真正的 `number` / `boolean` / `date` 字段时，直接写普通 schema 节点：`age: { type: 'number', component: 'Input', title: 'Age' }`（`createSchema` 接受普通 `ISchema`）；或让控件按 `componentProps.type` 把输入转换成数字。不要在 `f.Input` 里写 `type`：类型会报错，运行时也会被覆盖回 `'string'`。
- 动态构造器按组件名生成：`f.Input`、`f.Object`、`f.Array`、`f.Void`、`f.ArrayItems`、`f.Layout` 等。名字未在 map 声明时类型报错；运行时 Proxy 仍返回构造器，但会回退为 `type: 'string'` 字段（数组组件没注册 `arrayComponents` 也会退化成字段）。
- `f.Void(properties, schema?)` 首参是 properties map；注册为 `voidComponents` 的动态构造器 `f.Layout(schema?)` 首参是 schema 对象（不是 properties map）。
- `defaultDecorator` 只给「有 title 且未声明 decorator 的 string 字段」补装饰器；void / object / array 必须显式声明。

## Schema DSL

```ts
const schema = createSchema({
  name: f.Input({ title: 'Name' }),
  age: { type: 'number', component: 'Input', title: 'Age' },
  profile: f.Object({
    city: f.Input({ title: 'City' }),
  }),
  tags: f.Array(f.Input({ title: 'Tag' })),
  panel: f.Void({ note: f.Input({ title: 'Note' }) }, { decorator: 'FormItem' }),
})
```

- `f.Field(schema?)` 默认 `type: 'string'`；`f.Object(properties, schema?)`、`f.Array(items, schema?)`、`f.Void(properties, schema?)` 分别对应 object / array / void 节点。
- 数组项 creator 作为 `f.Array` 的第一个参数；注册数组组件后用 `f.ArrayItems(items, schema?)`。
- `component` 与 `decorator` 填组件 map 的键名，也可直接填组件引用。
- 下拉数据源优先用 `enum: [...]`（支持 `{ label, value }`），运行时落到 `field.dataSource`，不要写 `componentProps.options`；Select 等枚举控件未传 `options` 时默认从 `field.dataSource` 取枚举值，显式 `options` 优先，写 schema 时不用改键名。
- 表达式写成 `{{ ... }}` 字符串，可用 `$values`、`$form`、`$self`、`$record`、`$records`、`$index`、`$lookup` 与 scope 里的 `$xxx`。

## 校验

```ts
const schema = createSchema({
  email: f.Input({
    title: 'Email',
    required: true,
    validator: [
      { required: true, message: 'Email is required' },
      { format: 'email', message: 'Invalid email' },
      { triggerType: 'onBlur', validator: async value => value !== 'taken@example.com' || 'Already taken' },
    ],
  }),
})
```

```ts
await form.validate() // 失败 reject
await form.validate('members.*.email')
const values = await form.submit() // 先全量校验，成功后 resolve values；传 onSubmit 则 resolve 其返回值
form.reset() // 恢复初始值
form.reset('*', { forceClear: true }) // 清空值并清校验；options 是第二个参数
form.clearErrors()
```

- 没有 schema 级 `rules` 键，规则统一写在 `validator`，接受字符串（如 `'email'`）、规则对象、数组或函数。
- `required: true` 是语法糖，会注入必填规则并驱动必填标记；运行时改 `field.required` 等价于切换 required 规则。
- 自定义函数签名为 `(value, rule, { field, form }, render)`，支持异步；返回 `false`、字符串或 `{ type, message }` 表示失败。
- `triggerType` 可选 `onInput`（默认）、`onFocus`、`onBlur`。
- `createForm({ validateFirst: true })` 首条失败即停止；`validateMessages` 做表单级消息覆盖。

## 联动

```ts
const { fragment: f } = createSchemaOptions({
  components: { Input, Select },
})

const schema = createSchema({
  plan: f.Select({ title: 'Plan' }),
  seats: {
    type: 'number',
    component: 'Input',
    title: 'Seats',
    reactions: field => {
      const paid = field.record.plan !== 'free'
      field.visible = paid
      field.required = paid
    },
  },
})
```

- `reactions` 函数内读到的可观察值会自动成为依赖，直接写 `field.visible`、`field.required`、`field.componentProps`。
- 对象形式（`dependencies` / `when` / `fulfill` / `otherwise`）只在必须保持纯 JSON schema 时使用。
- 跨字段 effect 从 `@formvk/core` 导入钩子：

```ts
import { onFieldValueChange, onFormSubmit } from '@formvk/core'
import { createForm } from '@formvk/vue' // React 换成 @formvk/react

const form = createForm({
  values: { plan: 'free' },
  effects() {
    onFieldValueChange('plan', (_field, form) => form.validate('seats'))
    onFormSubmit(() => {})
  },
})
```

- 组件内可用绑定包的 `useFormEffects` 随生命周期注册与清理。
- 选型：派生值用表达式（`{{ ... }}`）；字段状态（`visible` / `required` / `componentProps`）用 `reactions`；需要校验、清空、埋点、异步等命令式逻辑用 `effects`。

## 数组

```ts
const schema = createSchema({
  members: f.Array(
    f.Object({
      name: f.Input({ title: 'Name' }),
    })
  ),
})
```

注册数组组件后使用 `f.ArrayItems`，第一个参数仍是数组项 creator：

```ts
const { fragment: f } = createSchemaOptions({
  components: { Input },
  arrayComponents: { ArrayItems },
})

const schema = createSchema({
  members: f.ArrayItems(
    f.Object({
      name: f.Input({ title: 'Name' }),
    })
  ),
})
```

- `f.ArrayItems` 只有在声明 `arrayComponents` 后才存在（类型层面）；未声明时运行时回退为普通 string 字段。
- 数组项渲染用 `RecursionField`，具体写法见 [Vue 速查](references/vue.md) / [React 速查](references/react.md)。
- `ArrayField` 提供 `push`、`pop`、`insert`、`remove`、`shift`、`unshift`、`move`、`moveUp`、`moveDown`。

## 自定义字段控件

字段控件必须由 schema 引用，才能拿到字段上下文：

- 读：`field.value`，可能为 `undefined`，渲染时给兜底值。
- 写：DOM 事件用 `field.onInput(event)`，原始值用 `field.setValue(value)` 或直接 `field.onInput(value)`（两者都接受原始值）。
- 反馈：`field.selfErrors`、`field.validateStatus`、`field.required`、`field.title`、`field.description`。
- 只读展示读 `field.pattern` / `field.readPretty`（`ReactiveField` 已注入 `disabled` / `readOnly`），不要写死 `disabled`。
- React 的 `ReactiveField` 注入 `value` + `onChange`，`onChange` 同时接受 DOM 事件或原始值。
- Vue 的 `ReactiveField` 对自定义组件注入 `modelValue` + `update:modelValue`（v-model 契约），不再传 `value` / `onChange`；原生 `input` / `select` / `textarea` 走 v-model 指令；其余字符串标签（自定义元素等）仍按 `value` + `change` 注入。
- React 组件必须用 `observer` 包裹；Vue 的 `useField()` 返回 `ComputedRef`，模板自动解包。
- 组件必须由 `SchemaField` / `RecursionField` 引用；`useField()` 在字段子树外会抛错，需要容错时用 `useField(true)`。

完整控件代码见 [Vue 速查](references/vue.md#自定义字段控件) 与 [React 速查](references/react.md#自定义字段控件)。

## 常用 API 速查

**`createForm(options)`**：`values`（初始值）、`initialValues`（`reset()` 恢复的基线）、`pattern` / `display`（含布尔语法糖）、`effects`、`validateFirst`、`validateMessages`、`validatePattern`、`validateDisplay`、`designable`。

**`Form` 常用成员**：`values` / `submitting` / `invalid` / `errors`；`submit(onSubmit?)` / `validate(pattern?)`（失败 reject）；`reset(pattern?, { forceClear?, validate? })`；`setValues(values, strategy?)` / `setValuesIn(path, value)` / `getValuesIn(path)`（策略 `merge` / `deepMerge` / `shallowMerge` / `overwrite`）；`setFieldState` / `getFieldState`；`query(pattern)`；`clearErrors(pattern?)`；`setPattern` / `setDisplay`。

**字段状态**：`value`、`initialValue`、`inputValue`、`title`、`description`、`dataSource`、`componentProps`、`pattern`（`editable` / `readOnly` / `disabled` / `readPretty`）、`display`（`visible` / `hidden` / `none`；`hidden` 保留值，`none` 从取值中移除）、`visible`、`required`、`selfErrors` / `errors`、`validateStatus`、`record`、`parent`。

**`SchemaField` props**：`schema`、`components`、`scope`、`name`、`basePath`、`onlyRenderProperties`、`onlyRenderSelf`、`mapProperties`、`filterProperties`、`hotReload`。

**常用 effect 钩子**（`@formvk/core`）：表单 `onFormInit`、`onFormMount`、`onFormUnmount`、`onFormValuesChange`、`onFormSubmit`、`onFormSubmitSuccess`、`onFormSubmitFailed`、`onFormReset`、`onFormReact`；字段 `onFieldInit`、`onFieldMount`、`onFieldUnmount`、`onFieldValueChange`、`onFieldInputValueChange`、`onFieldInitialValueChange`、`onFieldReact`、`onFieldChange`。钩子必须在 `effects()` 或 `useFormEffects` 回调内同步注册。React 的 `FormConsumer` 用 render props 读取表单；Vue 用作用域插槽。

## 框架差异

| 事项              | Vue                            | React                                                       |
| ----------------- | ------------------------------ | ----------------------------------------------------------- |
| `useField()` 返回 | `ComputedRef<T>`，模板自动解包 | 裸值 `T`；安全读取 `useField(true)` 才返回 `T \| undefined` |
| 响应式            | 自动                           | 必须 `observer`                                             |
| form 创建         | `<script setup>` 中创建        | `useState(() => createForm(...))`                           |
| 写入原始值        | `setValue`，或控件用 `v-model` | `setValue`、`onInput(value)` 或注入的 `onChange`            |
| `useFormEffects`  | 接受 `fn` 或 `Ref<fn>`         | 只接受 `fn`                                                 |

## 常见坑

- 把 `createSchema` / `createSchemaOptions` 写进组件渲染、`computed` 或 `useMemo`，状态一变就重建 schema，字段反复重建，scope 也无法生效。
- 用 `componentProps.options` 维护下拉选项，而不是 `enum` / `field.dataSource`，桥接层的 `dataSource` 映射也用不上。
- 把 `title`、`required`、`disabled` 等字段状态再复制进 `componentProps`，同一状态出现两份来源。
- 动态 scope 每次渲染新建普通对象：用 `reactive` 并保持引用稳定（Vue 在 `<script setup>` 中创建，React 用 `useState(() => reactive(...))`）。
- 写 `f.Input<number>` 就以为得到数字字段：泛型只影响类型，运行时仍是 `type: 'string'`；用普通节点 `{ type: 'number', component: 'Input' }`，或让控件转换。在 `f.Input` / `f.Field` 里写 `type: 'number'` 会类型报错且运行时被覆盖回 `'string'`。
- 没声明组件 map 就没有 `f.Input`（类型层面），`componentProps` 也没有类型；运行时未注册的组件名会静默回退成同名原生标签。
- `f.ArrayItems` 必须先注册 `arrayComponents`，且第一个参数是数组项 creator；未注册会退化成普通字段。
- `useField()` 在 `SchemaField` / `RecursionField` 子树外会抛错；需要容错时用 `useField(true)`。
- 把原始值传给 `onInput` 是合法的；`setValue` 同样写值，但不会触发 `onInput` 生命周期与输入校验。
- React 组件读了字段状态却没包 `observer`，不会重渲染；`defaultDecorator` 不会作用于 void / object / array 节点。
- `pattern`（`disabled`、`readOnly`、`readPretty`）从表单和父字段继承，组件应从字段模型读取，不要写死。
- `ExpressionScope` 放在 `FormProvider` 外层不会生效；`form.reset({ forceClear: true })` 是错误签名（options 是第二个参数）；`OptionsProvider` 必须从 `createSchemaOptions(...)` 解构。

## 参考

- [references/vue.md](references/vue.md)、[references/react.md](references/react.md)
- [快速上手](https://formvk.github.io/core/guide/getting-started.md)
- [Schema](https://formvk.github.io/core/schema.md)、[Schema DSL Reference](https://formvk.github.io/core/schema/reference.md)
- [核心模型与 Effects](https://formvk.github.io/core/core.md)、[校验](https://formvk.github.io/core/core/validation.md)、[校验参考](https://formvk.github.io/core/core/validation-reference.md)
- [Vue Bindings](https://formvk.github.io/core/vue.md)、[Vue Hooks](https://formvk.github.io/core/vue/hooks.md)、[Vue Custom Components](https://formvk.github.io/core/vue/custom-components.md)
- [React Bindings](https://formvk.github.io/core/react.md)、[React Hooks](https://formvk.github.io/core/react/hooks.md)、[React Custom Components](https://formvk.github.io/core/react/custom-components.md)
- [Vue Array List](https://formvk.github.io/core/vue/examples/array-list.md)、[React Array List](https://formvk.github.io/core/react/examples/array-list.md)
