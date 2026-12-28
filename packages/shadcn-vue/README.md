# @formvk/shadcn-vue

Unstyled Vue 3 form components for `@formvk/vue`, built with Reka UI. Use the npm package for managed upgrades or copy the source with the shadcn-vue CLI:

```sh
pnpm add @formvk/vue @formvk/shadcn-vue
# Or, in an initialized shadcn-vue project:
pnpm dlx shadcn-vue@latest add https://formvk.github.io/core/r/vue/v1/basic-form.json
```

The npm package includes compiled JavaScript. The CLI copies Vue TSX source; for Vite apps, install and register `@vitejs/plugin-vue-jsx`.

Register only the components you use with `createSchemaOptions`. Style their `data-slot` and `data-state` attributes with your own CSS. See the [guide and live examples](https://formvk.github.io/core/en/guide/shadcn).

For the optional default skin, import `@formvk/shadcn-vue/styles.css` once. CLI users can add `styles.json` from the same registry and import the copied stylesheet.
