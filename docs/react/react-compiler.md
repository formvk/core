# React Compiler 兼容

React Compiler 通过静态分析自动记忆化组件。它假设组件的渲染输出只由 props、state 与 context 决定；而 Formvk 的响应式读取是在渲染期直接读取可变的字段对象（`field.value`、`field.display` 等），由 `observer` 在运行时追踪依赖。两者机制冲突：被 `observer` 包裹的组件如果参与编译，编译器会按稳定引用缓存 JSX，字段更新虽然触发了重渲染，返回的却仍是旧缓存，界面不会刷新。

因此：

- `@formvk/react` 自身的构建不启用 React Compiler，库内部组件保持现有的 `observer` 实现。
- 使用方应用开启 React Compiler 时，需要让 `observer` 组件跳过编译。

## 哪些组件需要跳过编译

| 代码类型                                               | 是否需要处理                     |
| ------------------------------------------------------ | -------------------------------- |
| `observer(...)` 包裹的自定义组件                       | 需要                             |
| 渲染期读取 `field.value` / `form.values` 的自定义 hook | 需要（手动）                     |
| 通过 `SchemaField` + schema 驱动的普通组件             | 不需要                           |
| `@formvk/react` 内置组件                               | 不需要（产物默认不在编译范围内） |

## 方式一：手动添加 `'use no memo'`

React Compiler 支持用 `'use no memo'` 指令让单个函数退出编译。把它写在 `observer` 包裹的函数体首行：

```tsx
export const Counter = observer(function Counter() {
  'use no memo'
  return <span>{field.value}</span>
})
```

> 注意：指令必须位于 `observer` 包裹的函数体内（或文件首行），写在 `observer(...)` 外层无效；表达式体箭头函数需要改成块体。

## 方式二：使用 `@formvk/plugins` 自动注入

`@formvk/plugins` 基于 [unplugin](https://unplugin.unjs.io/)，在 React Compiler 之前运行，自动给 `observer(...)` 包裹的函数注入 `'use no memo'`。支持 Vite、Rollup、Rolldown、webpack、Rspack 与 esbuild。

```bash
pnpm add -D @formvk/plugins
```

### Vite

```ts
import formvkPlugins from '@formvk/plugins/vite'
import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [formvkPlugins(), react(), babel({ presets: [reactCompilerPreset()] })],
})
```

使用 Babel 版 React Compiler 需要额外安装 `@rolldown/plugin-babel`、`@babel/core` 与 `babel-plugin-react-compiler`；如果使用实验性的 Rust 版编译器（`react({ compiler: true })`，需要 `oxc-transform-react`），同样把 `formvkPlugins()` 放在 `react()` 之前即可。

### 其他构建工具

各入口默认导出对应构建工具的插件工厂：

```ts
// webpack.config.ts
import formvkPlugins from '@formvk/plugins/webpack'

export default {
  plugins: [formvkPlugins()],
}
```

```ts
// rspack.config.ts
import formvkPlugins from '@formvk/plugins/rspack'

export default {
  plugins: [formvkPlugins()],
}
```

```ts
// rollup.config.ts / rolldown.config.ts
import formvkPlugins from '@formvk/plugins/rollup' // 或 '@formvk/plugins/rolldown'

export default {
  plugins: [formvkPlugins()],
}
```

```ts
// esbuild
import formvkPlugins from '@formvk/plugins/esbuild'

await build({
  plugins: [formvkPlugins()],
})
```

插件设置了 `enforce: 'pre'`，在 Vite、webpack、Rspack 中会自动排在 React Compiler 之前；esbuild 按插件数组顺序执行，需要手动把 `formvkPlugins()` 放在 React Compiler 插件前面。

### 插件行为

- 识别从 `@formvk/react` 与 `@formvk/reactive-react` 导入的 `observer`，包括别名导入（`observer as track`）与命名空间导入（`formvk.observer`）。
- 支持块体箭头函数、表达式体箭头函数（自动改写为块体），以及 `observer(Foo)` 引用同文件函数声明或函数变量的写法。
- 已经声明 `'use memo'` 或 `'use no memo'` 的函数不再改写；已有 `'use strict'` 等指令序言时，把新指令追加在其后。
- 非 Formvk 来源的 `observer`、无法定位函数的外部标识符与无法解析的文件保持原样。
- 生成 source map。

### 自定义 hook 与 render props

插件只自动处理 `observer` 调用。React Compiler 同样会记忆化自定义 hook，如果某个 `useXxx` 在渲染期读取 `field.value`、`form.values` 等响应式状态，需要手动在该 hook 首行加上 `'use no memo'`。同理，如果 `FormConsumer` 的 render props 被提取为具名函数/组件并直接读取字段状态，也按需添加该指令。

## 不开启 React Compiler

不需要安装插件，也不需要任何额外配置，按 [React 绑定](/react/) 中的方式使用 `observer` 即可。

## 相关链接

- [React 绑定](/react/)
- [Hooks 与组件辅助](/react/hooks)
- [自定义组件](/react/custom-components)
