# Vue 速查

Vue 3 下的框架专属写法。共享概念、校验、联动与绑定规则见 [SKILL.md](../SKILL.md)。

对应 AI 文档：[Vue Bindings](https://formvk.github.io/core/vue.md)、[Custom Components](https://formvk.github.io/core/vue/custom-components.md)

## 完整表单

schema 与工厂放模块级，form 在组件内创建：

```ts
// schema.ts
import { createSchema, createSchemaOptions } from '@formvk/vue'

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

```vue
<!-- App.vue -->
<script setup lang="ts">
import { createForm, FormProvider, SchemaField } from '@formvk/vue'

import { OptionsProvider, schema } from './schema'

const form = createForm({ values: { name: '' } })
</script>

<template>
  <OptionsProvider>
    <FormProvider :form="form">
      <SchemaField :schema="schema" />
    </FormProvider>
  </OptionsProvider>
</template>
```

- `OptionsProvider` 在应用最外层注入一次即可，页面内多个表单、弹窗里的 `SchemaField` 共享同一份默认组件，不要重复包裹。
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

```vue
<!-- App.vue -->
<script setup lang="ts">
import { createForm, ExpressionScope, FormProvider, SchemaField } from '@formvk/vue'
import { reactive } from 'vue'

import { OptionsProvider, schema } from './schema'

const form = createForm({ values: { role: 'admin', name: '' } })
const scope = reactive({
  $roleLabel: '角色',
  $roleOptions: [
    { label: '管理员', value: 'admin' },
    { label: '访客', value: 'guest' },
  ],
  $namePlaceholder: '请输入姓名',
  $roleRequired: true,
})
</script>

<template>
  <OptionsProvider>
    <FormProvider :form="form">
      <ExpressionScope :value="scope">
        <SchemaField :schema="schema" />
      </ExpressionScope>
    </FormProvider>
  </OptionsProvider>
</template>
```

- `ExpressionScope` 必须放在 `FormProvider` 内部：`FormProvider` 会重置内层表达式作用域，外层 `ExpressionScope` 不会生效。
- 默认规则：选项写在 schema 顶层 `enum`（支持 `{ label, value }`），运行时落到 `field.dataSource`，不要在 schema 里写 `componentProps.options`；Select 等枚举控件未传 `options` 时默认从 `field.dataSource` 取枚举值（只认 `options` 的第三方控件由桥接层内部映射）。
- 接口返回选项后直接更新 `scope.$roleOptions`，`field.dataSource` 会自动更新。
- 静态的工具函数、常量也可以放在 `createSchemaOptions({ components, scope })` 里；组件内随状态变化的数据用 `ExpressionScope` + `reactive`。

## 自定义字段控件

`useField()` 返回 `ComputedRef`，模板自动解包；脚本里读值要写 `.value`。

```vue
<script setup lang="ts">
import type { Field } from '@formvk/core'
import { useField } from '@formvk/vue'

const fieldRef = useField<Field>()
</script>

<template>
  <input :value="fieldRef?.value ?? ''" @input="fieldRef?.onInput($event)" />
  <span v-if="fieldRef?.selfErrors?.length">{{ fieldRef.selfErrors[0] }}</span>
</template>
```

- DOM 事件直接 `field.onInput(event)`；`field.onInput(value)` 也接受原始值，`setValue(value)` 是等价写法（不触发输入校验）。
- 只依赖 v-model 时，组件用 `defineModel()` 接收 `modelValue` + `update:modelValue` 即可读写字段值，错误与标题再调 `useField()`。
- 只读展示读 `field.pattern` 或 `field.readPretty`，不要写死 `disabled`。
- 非安全读取的 `useField()` 在字段子树外会抛错；组件可能脱离字段上下文时用 `useField(true)`。

## 数组组件

```vue
<script setup lang="ts">
import type { ArrayField } from '@formvk/core'
import { RecursionField, useField, useFieldSchema } from '@formvk/vue'

const field = useField<ArrayField>()
const schema = useFieldSchema()
</script>

<template>
  <div v-for="(_, index) in field?.value" :key="index">
    <RecursionField :schema="schema.items" :name="index" />
    <button type="button" @click="field?.remove(index)">Remove</button>
  </div>
  <button type="button" @click="field?.push({})">Add</button>
</template>
```

## 钩子与 effects

```vue
<script setup lang="ts">
import { onFieldValueChange } from '@formvk/core'
import { useForm, useFormEffects } from '@formvk/vue'

const formRef = useForm()

useFormEffects(() => {
  onFieldValueChange('plan', (_field, form) => form.validate('seats'))
})
</script>
```

- `useForm()`、`useField()`、`useFieldSchema()` 都返回 `ComputedRef`；非安全读取在缺少上下文时抛错，安全读取传 `true`（返回 `ComputedRef<T | undefined>`）。
- `useFormEffects(fn | Ref<fn>)` 在组件挂载时注册、卸载时清理。

## Vue 注意事项

- 组件必须由 `SchemaField` / `RecursionField` 引用，`useField()` 才有值；否则抛错，安全读取用 `useField(true)`。
- 自定义组件需要读取 scope 时用 `useExpressionScope()`，返回 `ComputedRef`；安全读取传 `true`。
- 在 `<script setup>` 里创建 form 会随组件实例创建，路由切走再回来不会残留旧值。
- 数组项使用 `RecursionField` + `schema.items`，不要手动创建字段。
- 具名插槽以 slot 函数 map 传入，装饰器只接收默认插槽。
- 原生 `input` / `select` / `textarea` 走 v-model 指令；其余字符串标签（自定义元素等）仍按 `value` + `change` 注入。
