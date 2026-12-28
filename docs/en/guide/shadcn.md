# Unstyled form components

Use the npm package to receive upgrades as dependencies, or copy editable source with the CLI. Both use the same schema and ship without CSS. The public commands below apply once the corresponding release is available.

```sh
# React package
pnpm add @formvk/react @formvk/shadcn-react
# Vue package
pnpm add @formvk/vue @formvk/shadcn-vue
```

To copy the source instead, run the commands for your framework from the application root. Skip `init` if you already have `components.json`. CLI initialization can configure project styles; the Formvk items add only dependencies and source files.

```sh
# React
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add https://formvk.github.io/core/r/react/v1/basic-form.json
# Vue
pnpm dlx shadcn-vue@latest init
pnpm dlx shadcn-vue@latest add https://formvk.github.io/core/r/vue/v1/basic-form.json
```

`basic-form` provides Form, FormItem, Input, Select, Submit, and Reset. Import these from `@/components/ui/formvk/basic-form` with the default UI alias. To install individual modules, replace the last URL segment with `select.json`, `input.json` (Input and Textarea), `toggle.json` (Checkbox and Switch), `radio-group.json`, or `array-items.json`. Import from the corresponding local file. The CLI installs the Formvk binding and primitive dependencies; it does not require the Formvk UI package. Reconcile upstream updates with your local edits on a separate branch.

Before publication, run `FORMVK_REGISTRY_URL=http://localhost:5190/r pnpm docs:dev --port 5190` in this repository and replace `https://formvk.github.io/core/r` with `http://localhost:5190/r` in the `add` commands. Regenerate edited registry sources with `pnpm registry:build` using the same environment variable.

The Vue CLI copies `.tsx` components. If your Vite app does not yet support Vue JSX, run `pnpm add -D @vitejs/plugin-vue-jsx`, import `vueJsx` from that package, and register `plugins: [vue(), vueJsx()]` in your Vite config. Set `"jsx": "preserve"` and `"jsxImportSource": "vue"` in the app tsconfig. The precompiled npm package needs no JSX plugin. If upgrading previously copied `.ts` components, merge your edits and remove the old files replaced by `.tsx` components.

## Default styles

Both packages also export `Button`, `DialogPanel`, `Search`, `Table`, and `Popup`. Render Search and Popup inside your schema's OptionsProvider. The [table model examples](/en/models/) combine these components for search, pagination, and editing.

The demos opt into a plain CSS skin. Import `@formvk/shadcn-react/styles.css` or `@formvk/shadcn-vue/styles.css` once at your application entry. CLI users can replace `basic-form.json` with `styles.json` in the matching `add` command and import the resulting `styles/formvk.css`. Omit the stylesheet to keep the components unstyled. Customize `--formvk-accent`, `--formvk-radius`, `--formvk-surface`, `--formvk-text`, and `--formvk-border` on the document root so portals inherit them too. The default palette supports `.dark` and `data-theme="dark"`.

## React

<demo react="../../demos/react/shadcn-form.tsx" />

## Vue

<demo vue="../../demos/shadcn-form.vue" />

Form consumes the surrounding FormProvider and calls `onFinish(values)` or `onFailed(error)` (`@finish` and `@failed` in Vue). Select prefers explicit `options` over `field.dataSource`, preserves value types, and clears to `undefined` when a `clearLabel` button is provided. Set `container` to choose the portal destination. Style semantic parts such as `[data-slot='feedback'][data-status='error']` or `[data-slot='select-content']` in your own stylesheet.
