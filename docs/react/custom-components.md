# 自定义组件

Formvk 本身不渲染任何东西。schema 只声明组件名（`component: 'Input'`），实际渲染的 React 组件由你提供并注册到 `SchemaField` 上。本指南覆盖完整流程：最小字段组件、组件注册、装饰器、严格类型、适配现有组件库以及数组组件。

## 字段组件契约

通过 `SchemaField` 渲染的组件运行在字段上下文中。调用 `useField()` 读取当前字段模型，并用 `observer` 包裹组件 —— 否则字段的响应式读取不会触发重新渲染。

<<< @/snippets/react/field-component.tsx#my-input

让一个组件能作为字段控件工作，需要做三件事：

1. **读取**：从 `field.value` 读取值（由 `form.values` 支撑的 computed）。
2. **写入**：通过 `field.onInput(event)` 写入，或使用注入的 `onChange` prop。`onChange` 既接受 DOM 事件也接受原始值，受控输入组件可以直接调用；非 DOM 更新则调用 `field.setValue(value)`。
3. **展示反馈**：使用 `field.selfErrors`、`field.validateStatus`、`field.required`、`field.title` 与 `field.description`。

在 React 中 Hook 返回的是裸值 —— 不需要解包 `.value`。字段子树之外 `useField()` 会抛错；组件需要脱离字段上下文使用时，改用 `useField(true)` 读取 `undefined`。

## 注册组件

在 `SchemaField` 上一次性注册组件（或用 `createSchemaOptions` + `OptionsProvider` 注入默认组件）。映射的键就是 `component` 中使用的名字：

<<< @/snippets/react/field-component.tsx#register-app

装饰器组件与嵌套节点也在这同一份映射中查找，因此一次注册即可覆盖整棵 schema 树。

## 装饰器

装饰器负责字段控件的布局：标签、必填标记、帮助文本与校验消息。控件本身对此一无所知 —— 它只渲染自己，装饰器通过 `children` 接收它。

<<< @/snippets/react/decorator.tsx#decorator

把装饰器注册到同一份扁平映射，并用 `decorator: 'FormItem'` 引用它。若要应用到所有带标题的字段，把 `defaultDecorator` 传给 `createSchemaOptions`，无需逐个重复声明 —— 显式的 `decorator` 仍然优先：

```ts
const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { FormItem, Input },
  defaultDecorator: 'FormItem',
})
```

`defaultDecorator` 只会为未指定 `decorator` 的 `string` 字段补充装饰器。void、object 与 array 节点本身就是布局节点，需要显式开启（`f.Array(items, { decorator: 'FormItem' })`）。

## 插槽内容：`content` 与 `children`

字段组件不会直接读取 `field.content`。schema 上的 `content` 与子节点会先经过一层插槽归一化，再以 React 熟悉的方式注入组件：

- **默认插槽映射到 `props.children`**；
- **具名插槽映射到同名 prop** —— 例如 `slot: 'header'` 的内容以 `props.header` 传入，而不是收进一个 `slots` 对象。

### 默认插槽

`content` 传字符串、React 元素或组件时统一进入 default 插槽，组件只需从 `children` 读取：

<<< @/snippets/react/slots-content.tsx#slot-card

<<< @/snippets/react/slots-content.tsx#content-default

### 具名插槽

把 `content` 写成普通对象，每个键就是一个具名插槽；其中 `default` 键仍然映射到 `children`：

<<< @/snippets/react/slots-content.tsx#content-named

### 子属性也是插槽

schema 的子 `properties` 默认进入 default 插槽；给子节点声明 `slot: 'header'`，它就进入具名插槽。容器类组件（卡片、折叠面板）因此可以用一份 schema 同时组织标题与正文，无需手写 props：

```ts
{
  type: 'void',
  component: 'Card',
  properties: {
    title: { type: 'void', slot: 'header', content: '卡片标题' },
    body: { type: 'string', content: '卡片正文' },
  },
}
```

### 与 `componentProps.children` 的关系

`componentProps` 与插槽是两条注入通道，规则如下：

1. **具名 prop 冲突时 `componentProps` 优先** —— 它是显式声明通道，同名时覆盖具名插槽。
2. **`children` 单独处理**：
   - 存在 default 插槽（`content` 或默认子节点）时，它作为 `children` 传入，会取代 `componentProps.children`；
   - 不存在 default 插槽时，内核不会注入 `children`，`componentProps.children` 被原样保留。

<<< @/snippets/react/slots-content.tsx#content-props

因此建议：子内容统一用 `content`（或子 `properties`）表达，`componentProps` 只放控件自身的配置项，不要用 `componentProps.children`，避免两条通道语义重叠。

原生标签（`component: 'div'` 这类字符串）不接收具名 prop，所有插槽都会被拍平进 `children`，差异见文末「常见问题」。

### `content` 与 `componentProps` 的区别

两者都最终变成组件的 props，但职责、在内核中的建模方式完全不同：

| 维度                | `content`                                                         | `componentProps`                                                                              |
| ------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 回答的问题          | 组件里**放什么**（UI 结构 / 子内容）                              | 组件**怎么工作**（行为与外观配置）                                                            |
| schema 字段         | `content`（`ISchemaBase` 基础字段）                               | `componentProps`（对应 Formily 的 `x-component-props`）                                       |
| 内核字段            | `field.content`                                                   | `field.componentProps`                                                                        |
| 响应式建模          | `@shallowRef`，只追踪整体引用替换                                 | `@reactive`，深度响应，可逐属性联动                                                           |
| `{{ }}` 表达式      | 不递归编译，类型为裸 `any`                                        | 任意层级叶子都会被编译，类型由组件 props 推导（`ExpressionProps`）                            |
| 渲染期处理          | `mergeSlots` 归一化为插槽：default → `children`，具名 → 同名 prop | `normalizeProps` 拆成普通 props 与事件，再合并内核注入的 `value` / `onChange` / `disabled` 等 |
| 类型约束            | 无（渲染节点形态太多：字符串、元素、组件、插槽对象）              | 严格，从注册组件的 props 自动提取                                                             |
| 没有 `component` 时 | default 插槽仍可直接渲染                                          | 无组件可挂，不产生任何输出                                                                    |
| 同名冲突            | 具名插槽会被 `componentProps` 覆盖；default 插槽提供 `children`   | 显式声明，具名 prop 优先                                                                      |

### 为什么拆成两条通道

1. **内容与配置关注点分离**。`content` 对应 React 的 `children` / Vue 的 slots，描述「放什么」；`componentProps` 对应普通 props，描述「怎么配」。混在一个对象里会让「结构」淹没在「配置」中，也无法表达具名插槽。

2. **一份 schema 跨端同构**。内核与 schema 层是框架无关的，`content` 统一抽象成「default + 具名」插槽模型：React 端拍平成 `children` 与同名 prop，Vue 端直接落到 `slots` 对象。`componentProps` 则是两端通用的普通 props，无需额外翻译。

3. **响应式粒度匹配数据形态**。`componentProps` 是结构化配置，`reactions` / 表达式经常只改其中某一个属性（如动态切换 `disabled`），因此用深度 `@reactive` 精确追踪；`content` 装的是 React 元素、组件这类**不可变渲染节点**，对它们做深度代理既无意义又会破坏节点身份，故用 `@shallowRef` 只保引用透传。

4. **让 schema 能声明 UI 结构**。子 `properties` 通过 `slot` 字段归类成具名插槽，容器组件（卡片、折叠面板）就能用纯声明式 schema 组织标题与正文，并被 schema 递归管理；若把渲染节点塞进 `componentProps`，它们既无法跨端，也脱离了 schema 的树状结构。

**选择建议**：凡是「子内容 / 插槽」一律用 `content`（或子 `properties`）；凡是控件自身的配置项（占位符、选项、事件、样式等）一律用 `componentProps`。不要用 `componentProps.children` 传递子内容。

## 标注 `componentProps` 类型

不传组件 map 时，`componentProps` 没有类型。把组件 map 传给 `createFragment` —— 前三个类型参数是相互独立的组件 map：field 组件、void / 布局组件与 array 组件。每个组件的 props 会被自动提取：

<<< @/snippets/react/component-maps.tsx#props-map

纯布局组件放在第二个 map（`V`）中，数组组件放在第三个 map（`A`）中。数组构造器还需要运行时提示 `arrayComponentNames`，因为组件分类只存在于类型层面：

<<< @/snippets/react/component-maps.tsx#void-array

### 跳过手写 map：交给 `createSchemaOptions` 推断

当 schema 与组件在同一应用内时，给 `createSchemaOptions` 传入扁平的运行时组件映射，并用 `voidComponents` / `arrayComponents` 组件 map 归类特殊组件 —— 它们会自动合并进运行时组件映射，无需重复注册。工厂返回 `{ OptionsProvider, fragment }` 并自动提取每个组件的 props —— 不用手写组件 map，也不用传类型参数：

<<< @/snippets/react/component-maps.tsx#inference

在应用根部用 `OptionsProvider` 注入一次即可，树下所有 `SchemaField` 共享这些默认组件，无需 `components` prop，也不用在每个渲染点重复包裹。完整选项列表见 [React 绑定](/react/#createschemaoptions)。

## 适配现有组件库

大多数 UI 库的组件并不认识字段模型。三个辅助函数可以在不改动组件的前提下完成桥接：

### `mapProps(...mappers)`

把字段状态映射到组件 props。对象形式的映射器以字段路径为键，写出目标 prop（值为 `true` 时保持同名）。函数形式的映射器接收 `(props, field)` 并返回新的 props。

<<< @/snippets/react/component-helpers.tsx#map-props

React 没有 `v-show` 指令 —— 把可见性映射到普通 prop（或写进函数映射器）。connect 后的组件会自动包裹 `observer`，在字段子树之外渲染时原样透传 props。

### `mapReadPretty(component, props?)`

当字段 pattern 为 `readPretty` 时切换到只读组件：

<<< @/snippets/react/component-helpers.tsx#read-pretty

### `connect(target, ...mappers)`

把多个映射器组合成一个组件。结果是一个普通 React 组件，target 的静态成员会被提升到结果上：

<<< @/snippets/react/component-helpers.tsx#connect

把 connect 后的组件注册到与 schema 中引用时相同的映射键下。

### 把 `dataSource` 映射为 `options`

schema 用 `enum` 声明字段的选项列表。运行时它存放在 `field.dataSource` 上，而大多数选择组件期望的是 `options` prop。在映射器里改名即可，组件本身不用动：

<<< @/snippets/react/component-helpers.tsx#data-source

有了这层映射，`f.Select({ enum: [...] })` 就能直接为组件的 `options` 提供数据。

## 数组组件

数组组件负责重复项的布局，并用 `RecursionField` 渲染每一项：

<<< @/snippets/react/array-list.tsx

该字段是 `ArrayField`，因此可以使用 `push`、`pop`、`insert`、`remove`、`move`、`moveUp` 与 `moveDown`。完整且带样式的实现见[数组列表示例](/react/examples/array-list)。

## 常见问题

- 在 `SchemaField` / `RecursionField` 子树之外，**`useField()` 会抛错** —— 组件必须由 schema 引用，而不是直接挂载；确实需要容错时用 `useField(true)`。
- 向 `onInput` 传入原始值时**取值不会更新**；请改用 `field.setValue(value)`，或以原始值调用注入的 `onChange(value)`。
- **组件读取了状态却不重新渲染** —— 缺少来自 `@formvk/reactive-react` 的 `observer` 包裹。
- **具名插槽 props 落到原生元素上** —— 带 `slot: 'header'` 的子节点会以普通 `header` prop（一个 React 节点）传入，而不是放在 `slots` 映射里。应显式解构插槽 props，不要把整个 props 对象展开到原生标签上。
- **`componentProps.children` 没有生效** —— 当字段存在 default 插槽（`content` 或默认子节点）时，`children` 由插槽提供，会覆盖 `componentProps.children`。请改用 `content` 表达子内容；只有在完全没有 default 插槽时，`componentProps.children` 才会被保留。
- 不传组件 map 时 **props 没有类型**；`f.Input` 这类动态构造器也不再作为有类型的符号存在。
- **pattern 标记**（`disabled`、`readOnly`、`readPretty`）会从表单与父字段继承，因此组件应从字段模型读取，而不是硬编码。

## 下一步

- [Hooks 与组件工具](/react/hooks) —— 每个 Hook 与辅助函数的签名。
- [校验](/core/validation) —— 自定义组件中的规则与错误展示。
- [Schema 参考](/schema/reference) —— 组件 map、构造器与字段 schema 字段。
- [Vue 自定义组件](/vue/custom-components) —— Vue SFC 中的同一份契约。
