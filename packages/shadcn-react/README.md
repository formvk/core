# @formvk/shadcn-react

Unstyled React form components for `@formvk/react`, built with Radix UI. Use the npm package for managed upgrades or copy the source with the shadcn CLI:

```sh
pnpm add @formvk/react @formvk/shadcn-react
# Or, in an initialized shadcn project:
pnpm dlx shadcn@latest add https://formvk.github.io/core/r/react/v1/basic-form.json
```

Register only the components you use with `createSchemaOptions`. Style their `data-slot` and `data-state` attributes with your own CSS. See the [guide and live examples](https://formvk.github.io/core/en/guide/shadcn).

For the optional default skin, import `@formvk/shadcn-react/styles.css` once. CLI users can add `styles.json` from the same registry and import the copied stylesheet.
