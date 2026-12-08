# Reactivity

`@formvk/reactive` is a thin layer on top of `@vue/reactivity`. It powers the form models and is also useful on its own.

## Install and a single reactivity instance

```bash
pnpm add @formvk/reactive
```

`@formvk/reactive` is built on `@vue/reactivity` 3.5 and also supports 3.6. It shares the same reactivity runtime as `vue`: if the project ends up with two copies of `@vue/reactivity`, writes to an `observable` only notify the copy that created it, while Vue render effects come from the other copy — the model updates but the UI does not re-render.

Applications that also use Vue must make the bundler resolve `vue` and `@vue/reactivity` to the same copy from the project root.

::: warning Note
- `@formvk/reactive` and `vue` must be bundled onto a single copy of `@vue/reactivity` — the reactivity runtime should load only once in the final output.
- Loading Vue from a CDN (for example `vue.global.js`, `vue.esm-browser.js`, or an import map pointing at a CDN) while using npm-installed `@formvk/*` packages is not supported: the CDN build embeds its own copy of the reactivity runtime, which is a different instance from the npm `@vue/reactivity`, so model updates will not trigger component renders.
- When publishing a component library built on Formvk, mark `vue` and `@vue/reactivity` as `external` and declare them in `peerDependencies`, leaving the host app to guarantee a single copy.
:::

### Vite

```ts
// vite.config.ts
import { defineConfig } from 'vite'

export default defineConfig({
  resolve: {
    dedupe: ['vue', '@vue/reactivity'],
  },
  optimizeDeps: {
    // Prebundle @vue/reactivity in dev so it does not get a separate runtime from vue
    include: ['@vue/reactivity'],
  },
})
```

### Rsbuild

```ts
// rsbuild.config.ts
import { defineConfig } from '@rsbuild/core'

export default defineConfig({
  resolve: {
    dedupe: ['vue', '@vue/reactivity'],
  },
})
```

### Other bundlers and plugins

| Bundler                      | Configuration                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------- |
| webpack / Rspack             | `resolve.dedupe: ['vue', '@vue/reactivity']`                                  |
| Rollup                       | `nodeResolve({ dedupe: ['vue', '@vue/reactivity'] })`                         |
| esbuild                      | `dedupe: ['vue', '@vue/reactivity']`                                          |
| Nuxt and other Vite wrappers | Pass the same array to the underlying Vite config, e.g. `vite.resolve.dedupe` |

Plugins such as `@vitejs/plugin-vue` and `@rsbuild/plugin-vue` only compile SFCs and do not change module resolution, so dedupe still belongs in the bundler configuration above. For SSR or plain Node without a bundler, pin `@vue/reactivity` to the same version as `vue` through your package manager's overrides / resolutions.

## Observable state

<<< @/snippets/reactive/observable.ts

`observable` returns a deeply reactive proxy. Mutating any nested property triggers the effects that read it.

### `observable` vs `reactive`

Both return deeply reactive proxies, and reads/writes are tracked by `autorun` and `computed`. They differ in the formvk outer proxy and write-path notifications:

|                     | `observable`                                                                                                                                          | `reactive`                                                |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Underlying          | Vue deep reactivity plus a formvk outer proxy                                                                                                         | Vue's native `reactive`                                   |
| Change notification | Writes notify `observe` with a path                                                                                                                   | No path; cannot be watched by `observe`                   |
| Coverage            | Wraps only plain objects, arrays and Map/Set/WeakMap/WeakSet; skips refs, `__v_skip`, React elements / VNodes and types registered via `registerSkip` | Passed straight to Vue `reactive` with no extra filtering |
| Use when            | Model state needs path-level write notifications                                                                                                      | Plain state only needs dependency tracking                |

Prefer `reactive` when you only need effects to re-run on change — it avoids the outer proxy and path propagation. Reach for `observable` only when you need `observe` notifications down to the write path. `observe` only accepts objects created by `observable()`; passing a `reactive()` object throws:

```ts
import { autorun, observable, observe, reactive } from '@formvk/reactive'

const state = reactive({ count: 0 })
autorun(() => console.log(state.count)) // tracked

const model = observable({ count: 0 })
observe(model, ({ path }) => console.log(path)) // ['count']
```

Use `markRaw` when an object must keep its raw reference: it sets Vue's `__v_skip` flag so the object is never wrapped by `reactive` / `observable`; non-object inputs are returned as is. Besides calling it directly, it also works as a class / field / accessor decorator — the class form marks the prototype (instances and subclass instances are never proxied), the field form marks only the initial value, and the accessor form keeps the mark on every assignment:

```ts
import { markRaw } from '@formvk/reactive'

const chart = markRaw(createChart())

@markRaw
class ChartModel {}

class Model {
  @markRaw accessor options = { theme: 'light' }
}
```

## Derivations and effects

| API                   | Description                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| `computed(fn)`        | Cached derivation, recomputed only when its dependencies change                                |
| `autorun(fn)`         | Runs `fn` immediately and re-runs it whenever a dependency changes; returns a dispose function |
| `observe(target, fn)` | Low-level watcher for a specific observable object                                             |
| `batch(fn)`           | Groups mutations and flushes effects once                                                      |
| `action(fn)`          | Wraps a function in `batch`                                                                    |
| `toJS(value)`         | Returns a plain, non-observable snapshot                                                       |
| `untracked(fn)`       | Reads observables without subscribing the current effect                                       |

## When to reach for this layer

The form packages already run on these primitives. Use them directly when the data you need is not a field:

| Need                                              | Primitive   | Why                                                         |
| ------------------------------------------------- | ----------- | ----------------------------------------------------------- |
| A summary such as "3/5 invitations ready"         | `computed`  | Cached; recomputes only when a value it read changes        |
| Autosave a draft                                  | `autorun`   | Runs now and after every tracked change; returns a disposer |
| Write several values without intermediate renders | `batch`     | Dependent effects flush once                                |
| Send values to an API                             | `toJS`      | Returns plain objects and arrays                            |
| Read a value without subscribing                  | `untracked` | Avoids accidental dependencies                              |

### Deriving display data

<<< @/snippets/reactive/business.ts#derived

### Autosaving a draft

<<< @/snippets/reactive/business.ts#autosave

`autorun` tracks every observable read inside the callback, including nested arrays. Dispose it when the component unmounts — `onUnmounted(stop)` in Vue, or returning `stop` from a `useEffect` in React.

### Grouping writes

<<< @/snippets/reactive/business.ts#batch

Without `batch`, each `setValuesIn` notifies dependents separately; with it, all writes in the callback produce one flush and one render.

Try it — the log below is produced by `autorun`:

### Vue 3

<demo vue="../../demos/reactivity.vue" stackblitz="true" />

### React (TSX)

<demo react="../../demos/react/reactivity.tsx" stackblitz="true" />

## Working with Vue components

Formvk models are built from observable objects, so Vue templates track them like any other reactive source. The form packages never call `forceUpdate` — a field component re-renders only when the field state it reads changes.

<<< @/snippets/core/model-mutation.ts

## Working with React components

React has no automatic dependency tracking, so the React binding renders observable state through `observer` (from `@formvk/react`, implemented by `@formvk/reactive-react` on top of `useSyncExternalStore`). Wrap any component that reads a form model, a field or an `observable` directly; hooks such as `useField()` return bare values, and reactivity starts when the wrapped component reads them:

<<< @/snippets/react/name-preview.tsx

Side-effect primitives stay framework-free — `autorun`, `reaction` and `effect` are started and disposed with ordinary React effect hooks.

## Snapshots

`toJS` walks an observable tree and returns plain objects and arrays. It is used internally when submitting a form:

<<< @/snippets/reactive/snapshots.ts

## Next steps

- [Schema overview](/en/schema/) — how schemas compile into field props.
- [Form model](/en/core/) — the models built on this reactive core.
- [Basic Form](/en/vue/examples/basic-form) — validation and submit in practice.
