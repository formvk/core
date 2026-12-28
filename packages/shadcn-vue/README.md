# @formvk/shadcn-vue

[English](./README.en.md) | [简体中文](./README.md)

基于 Reka UI 的 `@formvk/vue` 无样式 Vue 3 表单组件。需要统一升级时使用 npm 包，需要修改组件源码时使用 shadcn-vue CLI 复制：

```sh
pnpm add @formvk/vue @formvk/shadcn-vue
# 或在已初始化的 shadcn-vue 项目中：
pnpm dlx shadcn-vue@latest add https://formvk.github.io/core/r/vue/v1/basic-form.json
```

npm 包提供预编译的 JavaScript。CLI 复制的是 Vue TSX 源码；Vite 项目需安装并注册 `@vitejs/plugin-vue-jsx`。

通过 `createSchemaOptions` 只注册实际使用的组件。使用自定义 CSS 为组件的 `data-slot` 和 `data-state` 属性编写样式。参见[使用指南与在线示例](https://formvk.github.io/core/guide/shadcn)。

引入 `@formvk/shadcn-vue/input` 可同时加载 Input 及其 Less 样式（Vite 项目需安装 `pnpm add -D less`）。只需样式时，引入 `@formvk/shadcn-vue/input/style.js`。不希望通过 Less 编译时，可从无样式的包根导入组件，并自行引入预编译的 `@formvk/shadcn-vue/input/style.css` 或全量 `@formvk/shadcn-vue/styles.css`。CLI 会复制组件的源码与 Less 文件。

`pattern: 'readPretty'` 会渲染各控件的阅读态；包根与 `preview` 子路径导出的 `PreviewText` 可用于自定义阅读态展示，支持 `value`、`options`（缺省读取 `field.dataSource`）、`placeholder`（默认 `-`）、`format` 和 Vue 默认插槽。
