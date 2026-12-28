# React 速查

React 下的框架专属写法。共享概念、校验、联动与绑定规则见 [SKILL.md](../SKILL.md)。

对应 AI 文档：[React Bindings](https://formvk.github.io/core/react.md)、[Custom Components](https://formvk.github.io/core/react/custom-components.md)

## 完整表单

schema 与工厂放模块级，form 在组件内惰性创建：

```ts
// schema.ts
import { createSchema, createSchemaOptions } from '@formvk/react'

import { Input } from './components/Input'
import { Select } from './components/Select'

export const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { Input, Select },
})

export const schema = createSchema({
  name: f.Input({ title: 'Name', required: true }),
  age: { type: 'number', component: 'Input', title: 'Age' },
})
```

```tsx
// App.tsx
import { createForm, FormProvider, SchemaField } from '@formvk/react'
import { useState } from 'react'

import { OptionsProvider, schema } from './schema'

export function App() {
  const [form] = useState(() => createForm({ values: { name: '' } }))
  return (
    <OptionsProvider>
      <FormProvider form={form}>
        <SchemaField schema={schema} />
      </FormProvider>
    </OptionsProvider>
  )
}
```

- `OptionsProvider` 在应用最外层注入一次即可，页面内多个表单、弹窗里的 `SchemaField` 共享同一份默认组件，不要重复包裹。
- 不要在渲染期直接 `createForm`，每次渲染都会重建字段图。
- schema / `createSchemaOptions` 结果引用保持稳定；`hotReload` 仅建议开发环境开启。
- `f.Input` / `f.Field` 运行时固定是 `type: 'string'`；number / boolean / date 字段用普通 schema 节点 `{ type: 'number', component: 'Input' }`，或让控件按 `componentProps.type` 转换。
- 提交与重置：`const values = await form.submit()`；`form.reset()` 恢复初始值，`form.reset('*', { forceClear: true })` 清空值并清校验（options 是第二个参数）。

## scope 与数据源

schema 保持模块级；页面状态、远程选项等动态数据放到响应式 scope，用 `ExpressionScope` 注入，schema 里通过 `{{ $xxx }}` 或 reaction 的 `scope.$xxx` 读取，状态变化时字段自动更新，不需要重建 schema：

```ts
// schema.ts —— 沿用上文 createSchemaOptions 返回的 f
export const schema = createSchema({
  role: f.Select({
    title: '{{ $roleLabel }}',
    enum: '{{ $roleOptions }}',
  }),
  name: f.Input({
    title: 'Name',
    componentProps: { placeholder: '{{ $namePlaceholder }}' },
    reactions: (field, scope) => {
      field.required = scope.$roleRequired
    },
  }),
})
```

```tsx
// App.tsx
import { createForm, ExpressionScope, FormProvider, SchemaField, reactive } from '@formvk/react'
import { useState } from 'react'

import { OptionsProvider, schema } from './schema'

export function App() {
  const [form] = useState(() => createForm({ values: { role: 'admin', name: '' } }))
  const [scope] = useState(() =>
    reactive({
      $roleLabel: 'Role',
      $roleOptions: [
        { label: 'Admin', value: 'admin' },
        { label: 'Guest', value: 'guest' },
      ],
      $namePlaceholder: 'Enter your name',
      $roleRequired: true,
    })
  )

  return (
    <OptionsProvider>
      <FormProvider form={form}>
        <ExpressionScope value={scope}>
          <SchemaField schema={schema} />
        </ExpressionScope>
      </FormProvider>
    </OptionsProvider>
  )
}
```

- `ExpressionScope` 必须放在 `FormProvider` 内部：`FormProvider` 会重置内层表达式作用域，外层 `ExpressionScope` 不会生效。
- `reactive` 从 `@formvk/react`（或 `@formvk/reactive`）导入，并用 `useState` 固定为实例级引用；不要每次渲染新建 scope 对象。
- 默认规则：选项写在 schema 顶层 `enum`（支持 `{ label, value }`），运行时落到 `field.dataSource`，不要在 schema 里写 `componentProps.options`；Select 等枚举控件未传 `options` 时默认从 `field.dataSource` 取枚举值（只认 `options` 的第三方控件由桥接层内部映射）。
- 接口返回选项后更新 `scope.$roleOptions`，`field.dataSource` 会自动更新。
- 静态的工具函数、常量也可以放在 `createSchemaOptions({ components, scope })` 里。

## 自定义字段控件

React hooks 返回裸值，读取字段的组件必须用 `observer` 包裹：

```tsx
import type { Field } from '@formvk/core'
import { useField } from '@formvk/react'
import { observer } from '@formvk/reactive-react'

export const MyInput = observer(function MyInput() {
  const field = useField<Field>()
  return (
    <>
      <input value={(field?.value as string) ?? ''} onChange={event => field?.onInput(event)} />
      {field?.selfErrors?.length ? <span>{field.selfErrors[0]}</span> : null}
    </>
  )
})
```

- DOM 事件直接 `field.onInput(event)`；`field.onInput(value)` 也接受原始值，`setValue(value)` 是等价写法（不触发输入校验）。
- 只读展示读 `field.pattern` 或 `field.readPretty`，不要写死 `disabled`。
- 非安全读取的 `useField()` 在字段子树外会抛错；组件可能脱离字段上下文时用 `useField(true)`（返回 `T | undefined`）。

## 数组组件

```tsx
import type { ArrayField } from '@formvk/core'
import { RecursionField, useField, useFieldSchema } from '@formvk/react'
import { observer } from '@formvk/reactive-react'

export const ArrayItems = observer(function ArrayItems() {
  const field = useField<ArrayField>()
  const itemSchema = useFieldSchema()?.items

  return (
    <div>
      {field?.value?.map((_item, index) => (
        <div key={index}>
          {itemSchema && !Array.isArray(itemSchema) ? <RecursionField schema={itemSchema} name={index} /> : null}
          <button type="button" onClick={() => field.remove(index)}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" onClick={() => field?.push({})}>
        Add
      </button>
    </div>
  )
})
```

## 钩子与 effects

```tsx
import { onFieldValueChange } from '@formvk/core'
import { useForm, useFormEffects } from '@formvk/react'
import { observer } from '@formvk/reactive-react'

export const Footer = observer(function Footer() {
  const form = useForm()

  useFormEffects(() => {
    onFieldValueChange('plan', (_field, form) => form.validate('seats'))
  })

  return <button onClick={() => form?.submit()}>Submit</button>
})
```

- `useForm()`、`useField()`、`useFieldSchema()` 返回裸值；非安全读取在缺少上下文时抛错，安全读取传 `true` 才返回 `T | undefined`。
- 读取 `form.submitting` 等状态的组件同样要包 `observer`。
- `useFormEffects(fn)` 在挂载时注册、卸载时清理。

## React 注意事项

- 组件必须由 `SchemaField` / `RecursionField` 引用，`useField()` 才有值；否则抛错，安全读取用 `useField(true)`。
- 自定义组件需要读取 scope 时用 `useExpressionScope()`；读取其中响应式值的组件同样要包 `observer`。
- `observer` 可从 `@formvk/reactive-react` 或 `@formvk/react` 导入。
- 具名插槽会变成同名 props，不是 `slots` map；不要把整个 props 展开到原生元素。
- 测试里 `fireEvent.change` 必须带 `{ target: { value } }`，否则 React 合成事件不触发。
- 异步更新用 `await act(async () => ...)` 包住。
