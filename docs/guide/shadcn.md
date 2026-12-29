# 无样式表单组件

需要统一升级时选 npm 包；需要修改组件源码时选 CLI。两种方式使用同一份 Schema，无需 Tailwind；npm 根入口不引入样式，CLI 组件源码自带 Less 导入。以下正式地址在对应版本发布后可用。

| 项目  | 安装组件包                                    |
| ----- | --------------------------------------------- |
| React | `pnpm add @formvk/react @formvk/shadcn-react` |
| Vue   | `pnpm add @formvk/vue @formvk/shadcn-vue`     |

**复制源码到项目：** 在应用根目录执行对应命令。已有 `components.json` 时跳过 `init`。官方 CLI 初始化可能配置样式；Formvk 条目还会将 `less` 安装为开发依赖。

```sh
# React
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add https://formvk.github.io/core/r/react/v1/basic-form.json

# Vue
pnpm dlx shadcn-vue@latest init
pnpm dlx shadcn-vue@latest add https://formvk.github.io/core/r/vue/v1/basic-form.json
```

`basic-form` 包含 `Form`、`FormItem`、`Input`、`Select`、`Submit`、`Reset`。按需添加时，把 URL 最后一段换为 `select.json`、`radio-group.json`、`toggle.json`（Checkbox、Switch）、`input.json`、`textarea.json`、`array-items.json`或 `preview.json`（PreviewText）。CLI 会一并复制依赖模块；不需要安装 `@formvk/shadcn-*`。组件复制到 `@/forms/components`（存在 `src` 目录时为 `src/forms/components`），从 `@/forms/components/basic-form` 导入基础组件，单组件从同目录对应模块导入。更新已改过的文件时，在独立分支查看 diff 再合并。

发布前可在本仓库本地验证 CLI：运行 `FORMVK_REGISTRY_URL=http://localhost:5190/r pnpm docs:dev --port 5190`，再将 `add` 命令中的 `https://formvk.github.io/core/r` 换为 `http://localhost:5190/r`。每次修改组件源码后，使用相同的环境变量重新运行 `pnpm registry:build`。

Vue 的 CLI 条目提供 `.tsx` 组件源码。Vite 项目若尚未支持 Vue JSX，执行 `pnpm add -D @vitejs/plugin-vue-jsx`，然后在现有 `vite.config.ts` 中导入 `vueJsx` 并注册 `plugins: [vue(), vueJsx()]`。应用的 tsconfig 使用 `"jsx": "preserve"` 和 `"jsxImportSource": "vue"`。npm 包已经编译，直接使用不需要此插件。如果之前复制过同名 `.ts` 组件，请先合并本地修改，再删除已被 `.tsx` 替代的旧文件。

## 默认样式

除字段组件外，包还导出 `Button`、`DialogPanel`、`Search`、`Table` 和 `Popup`。`Search` 和 `Popup` 在调用方的 `OptionsProvider` 下渲染 Schema；[表格模型示例](/models/)展示搜索、分页和编辑弹窗的完整组合。

**npm 按组件引入：** 从组件子路径导入时，`style.js` 会引入该组件的 `style.less` 和它用到的子组件样式，由应用打包器编译。Vite 项目先执行 `pnpm add -D less`。

```ts
import { Input } from '@formvk/shadcn-react/input'
import { Select } from '@formvk/shadcn-vue/select'
```

若从包根导入组件，可单独 `import '@formvk/shadcn-vue/input/style.js'` 加载 Less。未配置 Less 的项目可以改用预编译的 `@formvk/shadcn-vue/input/style.css` 或全量 `@formvk/shadcn-vue/styles.css`。包根入口本身不加载样式，React 用法相同。

**CLI 复制源码：** `add` 会复制对应的 `组件名/index.tsx`、`组件名/style.less` 和依赖（含该框架的 `theme.less`）。组件源码直接 `import './style.less'`，复制后即可编辑；无需再添加 `styles.json`。从旧版平铺文件升级时，先合并本地改动，再移除同名旧 `.ts` / `.tsx` 文件，避免它们遮蔽新目录。

可在 `:root` 设置 `--formvk-accent`、`--formvk-radius`、`--formvk-surface`、`--formvk-text`、`--formvk-border` 等变量；根节点的 `.dark` 或 `data-theme="dark"` 会切换默认色板。根节点上的设置也适用于渲染到 body 的下拉层与弹窗。局部主题下，Select 的 `container` 应指向主题容器。

## React

<demo react="../demos/react/zh/shadcn-form.tsx" />

## Vue

<demo vue="../demos/zh/shadcn-form.vue" />

`Form` 使用上层 `FormProvider` 的表单实例。提交成功调用 `onFinish(values)`，失败调用 `onFailed(error)`（Vue 对应 `@finish`、`@failed`）。`Select` 的 `options` 优先于字段的 `dataSource`；设置 `clearLabel` 可显示清空按钮，清空写入 `undefined`。用 `container` 指定下拉层挂载位置。

## 阅读态

将表单或字段设为 `pattern: 'readPretty'` 后，`Input`、`Textarea`、`Select`、`RadioGroup`、`Checkbox`、`Switch` 与 `ArrayItems` 会渲染纯展示内容，不渲染输入控件或增删排序按钮，子字段会继承该模式。`Select` / `RadioGroup` 在未传 `options` 时从 `field.dataSource` 解析选项标签，`Checkbox` / `Switch` 显示「是 / 否」。

```ts
f.Select({ title: '角色', enum: roleOptions, pattern: 'readPretty' })
```

包根和 `preview` 子路径还导出 `PreviewText`，可用于独立展示或配合 `mapReadPretty` 自定义阅读态。`value` 为空时显示 `placeholder`（默认 `-`），未传 `options` 时读取 `field.dataSource`，支持 `format` 以及 React `children` / Vue 默认插槽。

```tsx
<PreviewText value={role} options={roleOptions} placeholder="-" format={value => String(value)} />
```

样式可通过 `data-slot="control"`、`label`、`preview`、`feedback`、`select-content` 等语义节点和 Radix/Reka 的 `data-state` 定制。比如：

```css
[data-slot='feedback'][data-status='error'] {
  color: var(--error-color);
}
[data-slot='control'][aria-invalid='true'] {
  outline: 2px solid var(--error-color);
}
```
