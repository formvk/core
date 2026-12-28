# @formvk/shadcn-vue

[English](./README.en.md) | [简体中文](./README.md)

Unstyled Vue 3 form components for `@formvk/vue`, built with Reka UI. Use the npm package for managed upgrades or copy the source with the shadcn-vue CLI:

```sh
pnpm add @formvk/vue @formvk/shadcn-vue
# Or, in an initialized shadcn-vue project:
pnpm dlx shadcn-vue@latest add https://formvk.github.io/core/r/vue/v1/basic-form.json
```

The npm package includes compiled JavaScript. The CLI copies Vue TSX source; for Vite apps, install and register `@vitejs/plugin-vue-jsx`.

Register only the components you use with `createSchemaOptions`. Style their `data-slot` and `data-state` attributes with your own CSS. See the [guide and live examples](https://formvk.github.io/core/en/guide/shadcn).

Use `@formvk/shadcn-vue/input` for Input with its Less styles (`pnpm add -D less` in Vite). To load only the styles, import `@formvk/shadcn-vue/input/style.js`. Without Less, use the style-free package root and the precompiled `@formvk/shadcn-vue/input/style.css` or full `@formvk/shadcn-vue/styles.css`. The CLI copies the component's source and Less files.

`pattern: 'readPretty'` renders controls in read-pretty mode. `PreviewText`, exported from the root and the `preview` subpath, supports `value`, `options` (falling back to `field.dataSource`), `placeholder` (default `-`), `format`, and a Vue default slot for custom previews.
