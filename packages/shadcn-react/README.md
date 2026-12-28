# @formvk/shadcn-react

Unstyled React form components for `@formvk/react`, built with Radix UI. Use the npm package for managed upgrades or copy the source with the shadcn CLI:

```sh
pnpm add @formvk/react @formvk/shadcn-react
# Or, in an initialized shadcn project:
pnpm dlx shadcn@latest add https://formvk.github.io/core/r/react/v1/basic-form.json
```

Register only the components you use with `createSchemaOptions`. Style their `data-slot` and `data-state` attributes with your own CSS. See the [guide and live examples](https://formvk.github.io/core/en/guide/shadcn).

Import `@formvk/shadcn-react/input` for Input with its compiled CSS, or use the style-free root and import `@formvk/shadcn-react/input/style.css` separately. `@formvk/shadcn-react/styles.css` includes the full skin. The CLI copies each component folder with its Less source and installs `less` as a development dependency.
