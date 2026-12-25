# React Compiler Compatibility

React Compiler memoizes components automatically through static analysis. It assumes a component's render output is determined only by props, state and context, whereas Formvk's reactive reads read mutable field objects directly during render (`field.value`, `field.display`, etc.) and `observer` tracks those dependencies at runtime. The two mechanisms conflict: if a component wrapped with `observer` is compiled, the compiler caches JSX based on stable references, so a field update triggers a re-render but returns the stale cache and the UI never refreshes.

Therefore:

- `@formvk/react` does not enable React Compiler in its own build; internal components keep the existing `observer` implementation.
- When an application enables React Compiler, components wrapped with `observer` must opt out of compilation.

## Which components must opt out

| Code                                                             | Needs handling                                     |
| ---------------------------------------------------------------- | -------------------------------------------------- |
| Custom components wrapped with `observer(...)`                   | Yes                                                |
| Custom hooks reading `field.value` / `form.values` during render | Yes (manual)                                       |
| Plain components driven by `SchemaField` + schema                | No                                                 |
| Built-in `@formvk/react` components                              | No (published output is outside the compile scope) |

## Option 1: add `'use no memo'` manually

React Compiler lets a single function opt out of compilation with the `'use no memo'` directive. Put it at the top of the function wrapped with `observer`:

```tsx
export const Counter = observer(function Counter() {
  'use no memo'
  return <span>{field.value}</span>
})
```

> Note: the directive must live inside the function wrapped with `observer` (or at the top of the file). Placing it outside `observer(...)` has no effect, and expression-body arrow functions must be converted to block bodies.

## Option 2: let `@formvk/plugins` inject it automatically

`@formvk/plugins` is built on [unplugin](https://unplugin.unjs.io/). It runs before React Compiler and injects `'use no memo'` into functions wrapped with `observer(...)`. It supports Vite, Rollup, Rolldown, webpack, Rspack and esbuild.

```bash
pnpm add -D @formvk/plugins
```

### Vite

```ts
import formvkPlugins from '@formvk/plugins/vite'
import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [formvkPlugins(), react(), babel({ presets: [reactCompilerPreset()] })],
})
```

The Babel-based React Compiler additionally requires `@rolldown/plugin-babel`, `@babel/core` and `babel-plugin-react-compiler`. If you use the experimental Rust compiler (`react({ compiler: true })`, which requires `oxc-transform-react`), simply keep `formvkPlugins()` before `react()` as well.

### Other bundlers

Each entry point default-exports the plugin factory for its bundler:

```ts
// webpack.config.ts
import formvkPlugins from '@formvk/plugins/webpack'

export default {
  plugins: [formvkPlugins()],
}
```

```ts
// rspack.config.ts
import formvkPlugins from '@formvk/plugins/rspack'

export default {
  plugins: [formvkPlugins()],
}
```

```ts
// rollup.config.ts / rolldown.config.ts
import formvkPlugins from '@formvk/plugins/rollup' // or '@formvk/plugins/rolldown'

export default {
  plugins: [formvkPlugins()],
}
```

```ts
// esbuild
import formvkPlugins from '@formvk/plugins/esbuild'

await build({
  plugins: [formvkPlugins()],
})
```

The plugin sets `enforce: 'pre'`, so it automatically runs before React Compiler in Vite, webpack and Rspack. esbuild executes plugins in array order, so put `formvkPlugins()` before the React Compiler plugin manually.

### Plugin behavior

- Detects `observer` imported from `@formvk/react` and `@formvk/reactive-react`, including aliased imports (`observer as track`) and namespace imports (`formvk.observer`).
- Handles block-body arrow functions, expression-body arrow functions (rewritten to block bodies), and `observer(Foo)` referencing a function declaration or function variable in the same file.
- Leaves functions that already declare `'use memo'` or `'use no memo'` untouched, and appends the new directive after existing directive prologues such as `'use strict'`.
- Skips `observer` from other sources, external identifiers whose function cannot be located, and files that fail to parse.
- Emits a source map.

### Custom hooks and render props

The plugin only handles `observer` calls automatically. React Compiler also memoizes custom hooks, so if a `useXxx` hook reads reactive state such as `field.value` or `form.values` during render, add `'use no memo'` at the top of that hook manually. Likewise, if `FormConsumer`'s render props are extracted into a named function or component that reads field state directly, add the directive there as needed.

## Without React Compiler

No plugin and no extra configuration is required — just use `observer` as described in [React Bindings](/en/react/).

## Related

- [React Bindings](/en/react/)
- [Hooks & Component Helpers](/en/react/hooks)
- [Custom Components](/en/react/custom-components)
