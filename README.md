# Formvk

面向 Vue 3 与 React 的 Schema 驱动表单引擎。

[English](./README.en.md) | [简体中文](./README.md)

Formvk 把一份带类型的 JSON Schema 变成可用的表单：字段、值、校验与响应式更新都由引擎接管。Schema 层不依赖任何框架，内核基于细粒度响应式，Vue 3 / React 适配层共用同一份 Schema。

## 特性

- **Schema 驱动** — 用 JSON Schema 描述表单，引擎负责创建字段、校验取值并响应变化。
- **类型化的 Schema DSL** — `createFragment` 能从 Schema 推导字段值、数组项与组件 props 的类型。
- **细粒度响应式** — 基于 Vue 响应式内核，组件只在其读取的状态真正变化时重新渲染。
- **内置校验** — 声明式规则、异步校验器，以及通过小型注册表提供多语言消息。
- **包可组合** — 响应式内核、表单模型、Schema 工具与同构绑定拆分为独立包，可按需组合。

## 包

| 包                                                              | 说明                                           |
| --------------------------------------------------------------- | ---------------------------------------------- |
| [`@formvk/core`](./packages/core/README.md)                     | 表单与字段模型、effects、校验与提交生命周期    |
| [`@formvk/schema`](./packages/schema/README.md)                 | 类型化 Schema DSL：`createFragment`、表达式    |
| [`@formvk/validator`](./packages/validator/README.md)           | 校验规则 / 格式注册表，内置多语言消息          |
| [`@formvk/path`](./packages/path/README.md)                     | 数据路径解析与匹配，供表单查询使用             |
| [`@formvk/shared`](./packages/shared/README.md)                 | 各包共用的底层工具函数                         |
| [`@formvk/reactive`](./packages/reactive/README.md)             | 细粒度响应式：observable、autorun、装饰器      |
| [`@formvk/reactive-react`](./packages/reactive-react/README.md) | React 响应式桥接：`observer`、`Observer`       |
| [`@formvk/react`](./packages/react/README.md)                   | React 适配层：`FormProvider`、`SchemaField` 等 |
| [`@formvk/vue`](./packages/vue/README.md)                       | Vue 3 适配层：`FormProvider`、`SchemaField` 等 |

## 安装

```bash
# React
pnpm add @formvk/react react react-dom

# Vue 3
pnpm add @formvk/vue vue

# 与框架无关的核心能力
pnpm add @formvk/core @formvk/schema @formvk/validator
```

## 与 AI Agent 配合使用

仓库内置两个 [Agent Skills](https://github.com/formvk/core/tree/main/skills)，通过 [skills CLI](https://skills.sh) 安装：

```bash
# 安装全部 skill
npx skills add formvk/core

# 只安装表单开发 skill
npx skills add formvk/core --skill formvk-form-dev
```

- `formvk-form-dev`：在 Vue 3 / React 中构建表单、校验、联动、数组字段与自定义控件。
- `formvk-component-bridge`：把 UI 组件库适配成 formvk 字段、装饰器与数组组件。

## 快速开始

### React

```tsx
import { createForm, createSchema, createSchemaOptions, FormProvider, SchemaField } from '@formvk/react'
import { useState } from 'react'

function Input(props: { value?: string; onChange?: (value: string) => void }) {
  return <input value={props.value ?? ''} onChange={event => props.onChange?.(event.target.value)} />
}

// schema 与组件工厂是静态的：在模块作用域构建一次
const { OptionsProvider, fragment: f } = createSchemaOptions({ components: { Input } })

const schema = createSchema({
  username: f.Input({
    title: '用户名',
    required: true,
    componentProps: { placeholder: 'alice' },
  }),
})

export default function App() {
  // form 是有状态模型：在组件内惰性创建
  const [form] = useState(() => createForm({ values: { username: '' } }))

  return (
    <OptionsProvider>
      <FormProvider form={form}>
        <SchemaField schema={schema} />
        <button type="button" onClick={() => form.submit()}>
          提交
        </button>
      </FormProvider>
    </OptionsProvider>
  )
}
```

### Vue 3

```vue
<script setup lang="ts">
import { createForm, createSchema, createSchemaOptions, FormProvider, SchemaField } from '@formvk/vue'

import MyInput from './MyInput.vue'

const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { Input: MyInput },
})

const schema = createSchema({
  username: f.Input({ title: '用户名', required: true }),
})

const form = createForm({ values: { username: '' } })
</script>

<template>
  <OptionsProvider>
    <FormProvider :form="form">
      <SchemaField :schema="schema" />
      <button type="button" @click="form.submit()">提交</button>
    </FormProvider>
  </OptionsProvider>
</template>
```

## 开发

需要 Node.js 22+ 与 pnpm 12。

文档站通过 Vite alias 直接解析 workspace 包的源码，`docs:dev` 与 `docs:build` 前无需先执行 `pnpm build`。

```bash
pnpm install
pnpm build        # 构建全部包
pnpm test         # 运行测试（Vite+ / Vitest）
pnpm lint         # Vite+ Oxlint
pnpm format:check # Vite+ Oxfmt
pnpm docs:dev     # 本地文档站，直接使用包源码
pnpm docs:build   # 构建静态站点
```

## 版本发布

版本由 [Conventional Commits](https://www.conventionalcommits.org/) 驱动。执行 `pnpm version:release` 会把所有包提升到同一个新版本、更新各包 `CHANGELOG.md`，并在本地生成提交与 `vX.Y.Z` tag。推送使用 `git push --follow-tags`；发布由 CI 完成。

## 文档

- 站点：https://formvk.github.io/core
- 快速上手：https://formvk.github.io/core/guide/getting-started
- React API：https://formvk.github.io/core/api/react
- Vue API：https://formvk.github.io/core/api/vue

## License

MIT
