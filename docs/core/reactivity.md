# 响应式

`@formvk/reactive` 是构建在 `@vue/reactivity` 之上的轻量封装层，为表单模型提供动力，也可以单独使用。

## 安装与单一响应式实例

```bash
pnpm add @formvk/reactive
```

`@formvk/reactive` 基于 `@vue/reactivity` 3.5 构建，并兼容 3.6。它与 `vue` 共享同一套响应式内核：如果项目里出现两份 `@vue/reactivity`，`observable` 的写入只会通知与它同包的那份运行时，Vue 组件的渲染 effect 读不到变化，表现为模型已更新但界面不刷新。

因此，同时使用 Vue 的应用需要让构建器把 `vue` 与 `@vue/reactivity` 都解析到项目根目录的同一份实例。

::: warning 注意
- `@formvk/reactive` 必须与 `vue` 打包进同一份 `@vue/reactivity`，最终产物里只能加载一次响应式运行时代码。
- 不支持 CDN 方式引入 Vue（如 `vue.global.js` / `vue.esm-browser.js` 或 importmap 指向 CDN）后再混用 npm 安装的 `@formvk/*`：CDN 版 Vue 自带一份内联的响应式实现，与 npm 包里的 `@vue/reactivity` 不是同一个实例，模型更新不会触发组件渲染。
- 发布基于 Formvk 的组件库时，应把 `vue` 与 `@vue/reactivity` 标记为 `external`，并在 `peerDependencies` 中声明，由宿主应用保证只有一份实例。
:::

### Vite

```ts
// vite.config.ts
import { defineConfig } from 'vite'

export default defineConfig({
  resolve: {
    dedupe: ['vue', '@vue/reactivity'],
  },
  optimizeDeps: {
    // 开发阶段让 @vue/reactivity 也参与预构建，避免它和 vue 各拿一份运行时
    include: ['@vue/reactivity'],
  },
})
```

### Rsbuild

```ts
// rsbuild.config.ts
import { defineConfig } from '@rsbuild/core'

export default defineConfig({
  resolve: {
    dedupe: ['vue', '@vue/reactivity'],
  },
})
```

### 其他构建器与插件

| 构建器                  | 配置                                                       |
| ----------------------- | ---------------------------------------------------------- |
| webpack / Rspack        | `resolve.dedupe: ['vue', '@vue/reactivity']`               |
| Rollup                  | `nodeResolve({ dedupe: ['vue', '@vue/reactivity'] })`      |
| esbuild                 | `dedupe: ['vue', '@vue/reactivity']`                       |
| Nuxt 等封装 Vite 的框架 | 把同样的数组写入底层 Vite 配置，例如 `vite.resolve.dedupe` |

`@vitejs/plugin-vue`、`@rsbuild/plugin-vue` 这类插件只负责编译 SFC，不会改变模块解析，dedupe 仍需按上表配置。SSR 或直接在 Node 中运行、不经过构建器时，则通过包管理器的 overrides / resolutions 把 `@vue/reactivity` 固定为与 `vue` 相同的版本。

## 可观察状态

<<< @/snippets/reactive/observable.ts

`observable` 返回一个深度响应式代理，修改任意嵌套属性都会触发读取它的 effect。

### `observable` 与 `reactive` 的区别

两者都返回深度响应式代理，读写都会被 `autorun`、`computed` 追踪，区别在于是否带 formvk 外层代理与变更路径：

|          | `observable`                                                                                                          | `reactive`                            |
| -------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 底层实现 | Vue 深响应式 + formvk 外层代理                                                                                        | Vue 原生 `reactive`                   |
| 变更通知 | 写入会携带路径通知 `observe`                                                                                          | 无路径，不能被 `observe` 监听         |
| 处理范围 | 仅包装普通对象、数组与 Map/Set/WeakMap/WeakSet，跳过 ref、`__v_skip`、React 元素 / VNode 及 `registerSkip` 注册的类型 | 直接交给 Vue `reactive`，不做额外过滤 |
| 适用场景 | 需要按写入路径监听的模型状态                                                                                          | 只需要依赖追踪的普通状态              |

只需要“变化后重跑 effect”时优先用 `reactive`，它没有外层代理和路径传播的开销；只有需要 `observe` 精确到写入路径的通知时才用 `observable`。`observe` 只接受 `observable()` 创建的对象，传入 `reactive()` 的对象会直接报错：

```ts
import { autorun, observable, observe, reactive } from '@formvk/reactive'

const state = reactive({ count: 0 })
autorun(() => console.log(state.count)) // 正常追踪

const model = observable({ count: 0 })
observe(model, ({ path }) => console.log(path)) // ['count']
```

需要让对象始终保持原始引用时用 `markRaw`：它会打上 Vue 的 `__v_skip` 标记，之后不会再被 `reactive` / `observable` 代理，非对象入参原样返回。除了函数调用，它也支持 class / field / accessor 装饰器：class 形态标记原型（实例与子类实例都不会被代理）；field 形态只标记初始值，需要每次赋值都保持标记时用 accessor 形态：

```ts
import { markRaw } from '@formvk/reactive'

const chart = markRaw(createChart())

@markRaw
class ChartModel {}

class Model {
  @markRaw accessor options = { theme: 'light' }
}
```

## 派生与 effects

| API                   | 说明                                                     |
| --------------------- | -------------------------------------------------------- |
| `computed(fn)`        | 带缓存的派生值，只在其依赖变化时重新计算                 |
| `autorun(fn)`         | 立即执行 `fn`，并在依赖变化时自动重跑；返回 dispose 函数 |
| `observe(target, fn)` | 针对某个可观察对象的底层 watcher                         |
| `batch(fn)`           | 合并多次变更，只刷新一次 effect                          |
| `action(fn)`          | 用 `batch` 包裹一个函数                                  |
| `toJS(value)`         | 返回普通的、非可观察的快照                               |
| `untracked(fn)`       | 读取可观察值但不让当前 effect 建立订阅                   |

## 什么时候直接用这一层

表单相关包已经构建在这些原语之上。当你需要的数据不是字段时，可以直接使用它们：

| 需求                           | 原语        | 原因                                                  |
| ------------------------------ | ----------- | ----------------------------------------------------- |
| “3/5 个邀请已就绪”这类汇总     | `computed`  | 有缓存，只在读取过的值变化时重新计算                  |
| 自动保存草稿                   | `autorun`   | 立即执行并在每次被追踪的变化后重跑；返回 dispose 函数 |
| 一次性写入多个值，避免中间渲染 | `batch`     | 依赖它的 effect 只刷新一次                            |
| 把取值交给 API                 | `toJS`      | 返回普通对象与数组                                    |
| 读取值但不建立订阅             | `untracked` | 避免意外建立依赖                                      |

### 派生展示数据

<<< @/snippets/reactive/business.ts#derived

### 自动保存草稿

<<< @/snippets/reactive/business.ts#autosave

`autorun` 会追踪回调内读取的每一个可观察值，包括嵌套数组。组件卸载时要销毁它：Vue 中用 `onUnmounted(stop)`，React 中从 `useEffect` 返回 `stop`。

### 合并写入

<<< @/snippets/reactive/business.ts#batch

不使用 `batch` 时，每次 `setValuesIn` 都会单独通知依赖方；使用后，回调内的所有写入只产生一次刷新和一次渲染。

试一试 —— 下面的日志由 `autorun` 输出：

### Vue 3

<demo vue="../demos/zh/reactivity.vue" stackblitz="true" />

### React（TSX）

<demo react="../demos/react/zh/reactivity.tsx" stackblitz="true" />

## 与 Vue 组件配合

Formvk 的模型都建立在可观察对象之上，因此 Vue 模板会像对待其他响应式源一样追踪它们。表单相关包从不调用 `forceUpdate` —— 字段组件只在它读取的字段状态变化时重新渲染。

<<< @/snippets/core/model-mutation.ts

## 与 React 组件配合

React 没有自动依赖追踪，因此 React 绑定通过 `observer`（来自 `@formvk/react`，由 `@formvk/reactive-react` 基于 `useSyncExternalStore` 实现）渲染可观察状态。任何直接读取表单模型、字段或 `observable` 的组件都需要包裹 `observer`；`useField()` 等 Hook 返回的是裸值，只有被包裹的组件读取它们时才会建立响应式：

<<< @/snippets/react/name-preview.tsx

副作用原语与框架无关 —— `autorun`、`reaction` 与 `effect` 通过普通的 React effect 钩子启动与销毁。

## 快照

`toJS` 遍历可观察树，返回普通对象与数组。提交表单时内部会用到它：

<<< @/snippets/reactive/snapshots.ts

## 下一步

- [Schema 概览](/schema/) —— schema 如何编译成字段 props。
- [表单模型](/core/) —— 构建在这个响应式内核之上的模型。
- [基础表单](/vue/examples/basic-form) —— 校验与提交的实战。
