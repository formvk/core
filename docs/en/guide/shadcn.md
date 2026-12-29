# Unstyled form components

Use the npm package to receive upgrades as dependencies, or copy editable source with the CLI. Both use the same schema and require no Tailwind. The public commands below apply once the corresponding release is available.

```sh
# React package
pnpm add @formvk/react @formvk/shadcn-react
# Vue package
pnpm add @formvk/vue @formvk/shadcn-vue
```

To copy the source instead, run the commands for your framework from the application root. Skip `init` if you already have `components.json`. CLI initialization can configure project styles; the Formvk items include the source files and install `less` as a development dependency.

```sh
# React
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add https://formvk.github.io/core/r/react/v1/basic-form.json
# Vue
pnpm dlx shadcn-vue@latest init
pnpm dlx shadcn-vue@latest add https://formvk.github.io/core/r/vue/v1/basic-form.json
```

`basic-form` provides Form, FormItem, Input, Select, Submit, and Reset. Import these from `@/forms/components/basic-form`. To install individual modules, replace the last URL segment with `select.json`, `input.json`, `textarea.json`, `toggle.json` (Checkbox and Switch), `radio-group.json`, `array-items.json`, or `preview.json` (PreviewText). Import from the corresponding local file. The CLI installs the Formvk binding and primitive dependencies; it does not require the Formvk UI package. Components are copied to `@/forms/components` (`src/forms/components` when the project has a `src` directory). Reconcile upstream updates with your local edits on a separate branch.

Before publication, run `FORMVK_REGISTRY_URL=http://localhost:5190/r pnpm docs:dev --port 5190` in this repository and replace `https://formvk.github.io/core/r` with `http://localhost:5190/r` in the `add` commands. Regenerate edited registry sources with `pnpm registry:build` using the same environment variable.

The Vue CLI copies `.tsx` components. If your Vite app does not yet support Vue JSX, run `pnpm add -D @vitejs/plugin-vue-jsx`, import `vueJsx` from that package, and register `plugins: [vue(), vueJsx()]` in your Vite config. Set `"jsx": "preserve"` and `"jsxImportSource": "vue"` in the app tsconfig. The precompiled npm package needs no JSX plugin. If upgrading previously copied `.ts` components, merge your edits and remove the old files replaced by `.tsx` components.

## Default styles

Both packages also export `Button`, `DialogPanel`, `Search`, `Table`, and `Popup`. Render Search and Popup inside your schema's OptionsProvider. The [table model examples](/en/models/) combine these components for search, pagination, and editing.

**npm:** A component subpath loads its `style.js`, which imports `style.less` and the style entries of the components it uses. In Vite, run `pnpm add -D less` to compile these files.

```ts
import { Input } from '@formvk/shadcn-react/input'
import { Select } from '@formvk/shadcn-vue/select'
```

The root is style-free. Pair it with `@formvk/shadcn-vue/input/style.js` for Less, or use the precompiled `@formvk/shadcn-vue/input/style.css` or full `@formvk/shadcn-vue/styles.css` without a Less compiler. React uses the same conventions.

**CLI:** `add` copies each component's `index.tsx` and `style.less`, plus its dependencies and framework-local `theme.less`. The source imports `./style.less` directly; there is no separate `styles.json` step. When upgrading from the old flat layout, reconcile local edits and remove old same-name `.ts` or `.tsx` files before using the new directories.

Customize `--formvk-accent`, `--formvk-radius`, `--formvk-surface`, `--formvk-text`, and `--formvk-border` on the document root so portals inherit them too. The default palette supports `.dark` and `data-theme="dark"`.

## React

<demo react="../../demos/react/shadcn-form.tsx" />

## Vue

<demo vue="../../demos/shadcn-form.vue" />

Form consumes the surrounding FormProvider and calls `onFinish(values)` or `onFailed(error)` (`@finish` and `@failed` in Vue). Select prefers explicit `options` over `field.dataSource`, preserves value types, and clears to `undefined` when a `clearLabel` button is provided. Set `container` to choose the portal destination. Style semantic parts such as `[data-slot='feedback'][data-status='error']` or `[data-slot='select-content']` in your own stylesheet.

## Read-pretty mode

Set `pattern: 'readPretty'` on a form or field to render Input, Textarea, Select, RadioGroup, Checkbox, Switch, and ArrayItems as plain display content without inputs or add/remove/reorder buttons; child fields inherit the mode. Select and RadioGroup resolve option labels from `field.dataSource` when `options` is omitted, and Checkbox / Switch display `是` / `否`.

```ts
f.Select({ title: 'Role', enum: roleOptions, pattern: 'readPretty' })
```

The package root and the `preview` subpath also export `PreviewText` for standalone display or custom `mapReadPretty` previews. It displays `placeholder` (default `-`) for empty values, falls back to `field.dataSource` when `options` is omitted, and supports `format` plus React `children` or a Vue default slot.

```tsx
<PreviewText value={role} options={roleOptions} placeholder="-" format={value => String(value)} />
```

Use the semantic `data-slot` attributes (`control`, `label`, `preview`, `feedback`, `select-content`, and so on) with Radix/Reka `data-state` for your own styles.
