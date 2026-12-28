# @formvk/shadcn-react

[English](./README.en.md) | [简体中文](./README.md)

Unstyled React form components for `@formvk/react`, built with Radix UI. Use the npm package for managed upgrades or copy the source with the shadcn CLI:

```sh
pnpm add @formvk/react @formvk/shadcn-react
# Or, in an initialized shadcn project:
pnpm dlx shadcn@latest add https://formvk.github.io/core/r/react/v1/basic-form.json
```

Register only the components you use with `createSchemaOptions`. Style their `data-slot` and `data-state` attributes with your own CSS. See the [guide and live examples](https://formvk.github.io/core/en/guide/shadcn).

Use `@formvk/shadcn-react/input` for Input with its Less styles (`pnpm add -D less` in Vite). To load only the styles, import `@formvk/shadcn-react/input/style.js`. Without Less, use the style-free package root and the precompiled `@formvk/shadcn-react/input/style.css` or full `@formvk/shadcn-react/styles.css`. The CLI copies the component's source and Less files.

`pattern: 'readPretty'` renders controls in read-pretty mode. `PreviewText`, exported from the root and the `preview` subpath, supports `value`, `options` (falling back to `field.dataSource`), `placeholder` (default `-`), `format`, and React `children` for custom previews.
