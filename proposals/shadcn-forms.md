# Formvk 无样式表单组件：React 与 Vue 技术方案

状态：提案，包名和新增 API 均为建议。本文面向内核及组件库维护者。

## 1. 架构决策

在 **core 仓库内新增两个可独立安装的组件包**：`packages/shadcn-react`（`@formvk/shadcn-react`）和 `packages/shadcn-vue`（`@formvk/shadcn-vue`）。现有 `@formvk/core`、`@formvk/react`、`@formvk/vue` 不反向依赖它们。业务只选一端；已有 Ant 项目可以按字段替换，无须更换表单实例。

首版提供两种平级入口：**安装 npm 包**，适合希望随版本升级取得修复的团队；**通过 shadcn CLI 复制组件源码**，适合希望直接调整 DOM、插槽或交互的团队。每个框架只维护一份源码，从同一版本同时构建 npm 产物和 registry 条目。两种方式均使用 Formvk 绑定，React 组合 Radix UI，Vue 组合 Reka UI，普通文本输入直接使用原生元素。

| 层             | 拥有什么                                                                                | 边界                                   |
| -------------- | --------------------------------------------------------------------------------------- | -------------------------------------- |
| 现有内核及模型 | 值、路径、校验、联动、数组操作；PopupModel、TableModel 的业务状态                       | 不认识 DOM、Radix、Reka                |
| 现有框架绑定   | `ReactiveField` 注入值和事件，`FormProvider` 提供上下文，`createSchemaOptions` 注册组件 | 不为某套 UI 特化                       |
| 新组件包       | 事件转换、控件组合、字段反馈、错误定位、稳定的样式挂点                                  | 不保存第二份字段值，不另行触发一次校验 |
| 使用方         | 布局、颜色、尺寸、图标、动效、文案和自定义渲染                                          | 可以只改 CSS，也可以替换某个注册组件   |

两端共享 Schema 名称、值语义和行为用例；DOM、事件与插槽使用各自框架惯例。首期不设公共运行时包；若值编码等纯函数确需共用，可在验证两端后抽取，不把 UI 工具塞进内核。

## 2. 对齐基线与发布范围

基线是相邻仓库 `antd/packages/components` 和 `antdv/packages/components` 的 Formvk 适配行为。它们已有 `fieldComponents`、`voidComponents`、`arrayComponents` 分类和 Form、Popup、CrudTable 容器。目标是让同类表单完成相同业务操作；不承诺 Ant 专属 props、样式 token、图标或所有字段一对一兼容。

| 场景                     | 建议交付                                                               | 行为与取舍                                                                                          |
| ------------------------ | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 基础表单（首版）         | `Form`、`FormItem`、提交/重置按钮                                      | 原生 form 支持回车；`submit`/`reset` 只调用当前 Formvk 实例；反馈来自字段；提交中防重复             |
| 普通字段（首版）         | `Input`、`Textarea`、`Checkbox`、`Switch`、`RadioGroup`、单选 `Select` | 支持初始值、清空、焦点、禁用、只读、只读展示和数据源联动                                            |
| 重复字段（首版）         | `ArrayItems`                                                           | 沿用 `ArrayField` 与 `RecursionField` 增删移动；有 `recordKey` 时保留行身份，移动后错误仍对应原记录 |
| 弹窗与分区（第二阶段）   | `Popup`、`FormTab`、`FormCollapse`、`FormStep`                         | Dialog 负责焦点与键盘交互，PopupModel 负责业务确认；跨页校验先展开或切换再定位                      |
| 可编辑表格及查询（后续） | `ArrayTable`、`CrudTable`                                              | 前者修改表单数组，后者消费 TableModel 的查询、分页等状态；分开设计与验收                            |
| 复杂输入（按需求）       | 日期/范围、上传、树选、多选搜索                                        | 单独定值类型、时区、上传生命周期或异步选项协议；不把缺少对等 primitive 的组件列为首版承诺           |

## 3. 消费方式：让现有 Schema 继续工作

以下是**首版发布后的使用命令**。本提案尚未发布 npm 包或 registry 地址。命令在对应 React 或 Vue 应用根目录执行，每个应用任选一种方式即可。

### 方式 A：安装 npm 包

```sh
# React 项目
pnpm add @formvk/react @formvk/shadcn-react

# Vue 项目
pnpm add @formvk/vue @formvk/shadcn-vue
```

从 `@formvk/shadcn-react` 或 `@formvk/shadcn-vue` 导入 `FormItem`、`Input`、`Select`。不需要 `components.json`。只想改外观时，这种方式同样支持自定义 CSS；升级组件包即可取得上游修复。

### 方式 B：用 shadcn CLI 复制源码

已有 `components.json` 的项目跳过 `init`。新项目先按对应 CLI 完成初始化；官方 `init` 可能配置项目 CSS，而 **Formvk 的 `add` 条目本身不写入主题或全局样式**。以下示例复制基础表单组合 `basic-form`（Form、FormItem、Input、Select 及其必需的辅助模块）：

```sh
# React 项目
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add https://formvk.github.io/core/r/react/v1/basic-form.json
```

```sh
# Vue 项目
pnpm dlx shadcn-vue@latest init
pnpm dlx shadcn-vue@latest add https://formvk.github.io/core/r/vue/v1/basic-form.json
```

只需要 Select 时，将命令末尾的 `basic-form.json` 换为 `select.json`。条目声明对应的 `@formvk/react` 或 `@formvk/vue` 及必要的 primitive 依赖；**不安装 `@formvk/shadcn-*` 组件包**。假设 `components.json` 的 `ui` 别名为 `@/components/ui`，基础组合从本地入口导入：

```ts
import { FormItem, Input, Select } from '@/components/ui/formvk/basic-form'
```

文件在项目中，可直接修改并提交。更新依赖不会更新这份源码；需要上游修复时，先在干净分支重新添加对应条目，查看 diff 后合并，保留本地改动。官方命令参考：[React CLI](https://ui.shadcn.com/docs/cli)、[Vue CLI](https://www.shadcn-vue.com/docs/cli)。

### 发布约定与 Schema 注册

每个框架从包内源码生成独立的 registry JSON，随文档站发布到 `/core/r/{react|vue}/v1/`。单组件条目携带实际源码，通过 `registryDependencies` 引入同一框架下的共享上下文等本地模块；组合条目引用这些单组件并生成组合入口。生成时将内部导入改为可在消费项目解析的路径，避免指向维护仓库或已发布的 UI 包。`v1` 只接收兼容更新，破坏性变化另开版本目录。

以下是 npm 方式的 React 示例。使用 CLI 方式只换第二行组件导入；Vue 使用 `@formvk/vue` 和对应的 Vue 组件入口。两种交付都沿用 `createSchemaOptions`，Schema 本身不变。

```ts
import { createSchema, createSchemaOptions } from '@formvk/react'
import { FormItem, Input, Select } from '@formvk/shadcn-react'

const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { Input, Select },
  voidComponents: { FormItem },
  defaultDecorator: 'FormItem',
})

const schema = createSchema<{ name: string; role: number }>({
  name: f.Input({ title: '姓名', required: true }),
  role: f.Select({
    title: '角色',
    componentProps: { options: [{ label: '管理员', value: 1 }] },
  }),
})
```

使用方按现有 Demo 的顺序组合 `OptionsProvider → FormProvider(form) → Form → SchemaField(schema)`。建议 `Form` 只渲染原生 `<form noValidate>` 并消费已有上下文；`noValidate` 让提交反馈由 Formvk 统一生成。`FormItem` 是装饰器，读取当前字段的 title、description、必填和校验反馈，不注册同名字段。用户想替换 `Select` 时，只需注册 `Select: MySelect`。

## 4. 先定行为契约，再包装 primitives

- **值与事件。** React 对绑定层暴露 `value/onChange`，内部适配 Radix `onValueChange` 或 `onCheckedChange`；Vue 暴露 `modelValue/update:modelValue`，内部按 Reka 控件协议适配。变化走绑定层一次，不能同时手动调用 `field.onInput`。原生复选框输出布尔值；半选是可选的展示状态，不暗中成为第三种业务值。
- **选项与清空。** `options !== undefined` 时以显式选项为准（包括 `[]`），否则读 `field.dataSource`。首版单选支持字符串、数字、布尔值；以 `undefined` 表示清空，`0`、`false`、`''` 都是合法值。给 primitive 传非空、含类型的稳定标识，回写原值；不用下标或 `String(value)` 匹配。选项异步重排不改变选择；暂缺匹配项不自动清空模型。
- **字段模式。** `disabled` 禁止操作；`readOnly` 保持值可读、可聚焦，但不可修改；`readPretty` 渲染纯展示内容，选择器展示标签。对没有原生只读属性的控件，需要在交互入口阻止写值，并提供恰当的无障碍语义。显隐和卸载沿用框架绑定，不让 UI 决定是否清除值。
- **焦点与反馈。** FormItem 将稳定的控件、说明、错误 ID 经上下文传给真实输入或 trigger；接好 label、`aria-describedby`、`aria-invalid` 及必填语义。Select 从 trigger 移入 portal 不算离开字段；离开整个组合控件才通知 blur。提交校验失败后，按界面顺序聚焦第一个可见可操作的错误控件。焦点注册按表单隔离并随卸载清理。
- **布局与皮肤。** 暴露 `data-slot`（如 `form-item`、`label`、`control`、`feedback`、`select-content`）、字段状态和 primitive 自带的 `data-state`；语义节点允许传入 class/style，Vue 用 slot、React 用渲染属性替换内容。Portal 内容自身也有挂点并允许指定挂载容器，主题不依赖表单祖先选择器。包不导入 CSS、不注入主题、不附带 Tailwind 类或图标字体；保留浏览器默认外观、焦点轮廓和 primitive 必需的定位行为。

例如使用方可以只写 `[data-slot="feedback"][data-status="error"] { color: var(--danger); }`，不必 fork FormItem。文档站可展示两套消费者样式，同一 Schema、同一组件包；示例 CSS 仍归各端 demo 目录维护。

## 5. 实施顺序与验收

1. **用一条纵向用例验证设计。** 在两端实现 `Form/FormItem/Input/Select`，用同一份用例验证必填、异步选项、清空、回车提交、失败定位和重置。参考 `docs/demos/{components,react/components}` 的 shadcn 组合与注册方式，但不复制 Tailwind 引入，也不沿用 Demo 的下标编码。通过后冻结首版的值和样式挂点契约。
2. **补齐首版并用实际消费项目检验。** 完成开关、复选、单选组和可重排数组。以相同输入序列驱动两端，断言提交值、类型、事件次数和校验结果一致；在真实浏览器验证 Tab、方向键、Esc、弹层焦点归还，以及数组移动后的错误归属。校验基于用户可观测结果，而非要求 React/Vue 的 DOM 完全一致。
3. **验收包和文档。** 使用独立的最小 React/Vue 项目分别安装打包产物，无 Tailwind、无全局 CSS 也能完成表单；只引入 Input 时构建产物不含 Dialog/Select 或另一框架。React/Vue 与对应 Formvk 绑定避免多实例；primitive 依赖由各自组件包声明，不依赖根目录的开发依赖。补两端中英文 Demo，执行仓库文档类型检查、`vp check`、包构建、文档构建与全量测试。
4. **首版通过后，再排高阶容器。** 先做 Popup 的确认、取消、异步失败保留与焦点恢复，再按实际表单需求选择分步或表格。每增加一个容器，分别列出继承的模型行为、两端可验证的交互，以及未覆盖的 Ant 能力。

首版发布门禁覆盖 **React/Vue × npm/CLI** 四种组合。npm 组安装候选 tarball；CLI 组使用预览站 registry 在干净项目中执行文档里的 `add`，分别验证只复制 Select 和复制基础组合，确认本地导入可编译、共享上下文只有一份，且未安装 Formvk UI 包。四组运行同一份选择、提交和重置用例。正式文档在包和 registry 都可访问后再开放安装入口。
