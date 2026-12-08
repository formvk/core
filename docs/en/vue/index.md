# Vue Bindings

`@formvk/vue` re-exports `@formvk/schema` and `@formvk/core`, so a single import gives you the form engine, the schema DSL, components and hooks. This page covers `createForm`, `createSchemaOptions` and the rendering components; hooks and component helpers live in [Hooks](/en/vue/hooks), and complete runnable forms in [Examples](/en/vue/examples/basic-form).

> Related references: [Schema](/en/schema/) — the schema model, DSL and expressions; [Core](/en/core/) — `createForm`, field models, paths and lifecycle hooks (imported from `@formvk/vue`); [Validation](/en/core/validation) — rules, formats and message localization.

```ts
import {
  createForm,
  createFragment,
  createSchema,
  createSchemaOptions,
  createExpression,
  Schema,
  FormProvider,
  SchemaField,
  RecursionField,
  useExpressionScope,
} from '@formvk/vue'
```

## `createForm`

```ts
function createForm<T extends object = any>(options?: IFormProps<T>): Form<T>
```

Creates a form model. The `Form` class is marked with `@markRaw`, so Vue never turns it into a reactive proxy.

Common form methods:

| Method                           | Description                                                   |
| -------------------------------- | ------------------------------------------------------------- |
| `form.values`                    | Observable values object                                      |
| `form.submit(onSubmit?)`         | Validates, then resolves with values (or rejects with errors) |
| `form.validate(pattern?)`        | Validates fields, rejects with errors when invalid            |
| `form.reset(pattern?, options?)` | Resets fields to their initial values                         |
| `form.submitting`                | `true` while a submit is pending                              |
| `form.invalid` / `form.errors`   | Current validity flag and error list                          |

## Components

### `FormProvider`

| Prop   | Type   | Description                            |
| ------ | ------ | -------------------------------------- |
| `form` | `Form` | The form model provided to descendants |

Provides the form through nested providers and resets the field / schema / scope / options contexts, so nested `FormProvider` trees never leak injections.

### `FormConsumer`

Render-slot component that receives the form:

```vue
<FormConsumer v-slot="{ form }">
  {{ JSON.stringify(form.values) }}
</FormConsumer>
```

### `SchemaField`

Renders a schema tree. `components` is a flat `name → component` map. `SchemaField` reads the components and `scope` injected by `OptionsProvider`, while its own props take precedence; pass `components` yourself only when the field is used standalone without a provider.

| Prop                   | Type                               | Description                                                     |
| ---------------------- | ---------------------------------- | --------------------------------------------------------------- |
| `schema`               | `ISchema \| Schema`                | Schema to render; plain objects get `type: 'object'` by default |
| `components`           | flat `name → component` map        | Component map for `component: 'Input'` and friends              |
| `scope`                | `Record<string, any>`              | Extra scope values for expressions                              |
| `name`                 | `string \| number`                 | Field name when rendering a subtree                             |
| `basePath`             | `FormPathPattern`                  | Base path used to resolve field addresses                       |
| `onlyRenderProperties` | `boolean`                          | Render children only, without the node itself                   |
| `onlyRenderSelf`       | `boolean`                          | Render the node only, without children                          |
| `mapProperties`        | `(schema, name) => Schema \| void` | Transform child schemas before rendering                        |
| `filterProperties`     | `(schema, name) => boolean`        | Return `false` to skip a child                                  |
| `hotReload`            | `boolean`                          | Rebuild fields when the `schema` reference changes (dev only)   |

### `createSchemaOptions`

`createSchemaOptions(options)` returns an object with two members:

- `OptionsProvider` — provides the factory's component map and `scope` to descendants; `SchemaField` reads and merges them. Merge precedence, lowest to highest, is `OptionsProvider` → `SchemaField` props.
- `fragment` — the schema builder: the base creators `Field` / `Object` / `Array` / `Void` / `transform`, plus one shorthand creator per component name (for example `Input`, `ArrayItems`).

`components` is a flat `name → component` map; names not listed in a category are treated as field components. `voidComponents` / `arrayComponents` are component maps that classify layout and array components; the factory merges them into the runtime component map automatically, so no duplicate registration is needed. All types are inferred from the options — no type arguments and no hand-written component maps:

<<< @/snippets/vue/schema-field.ts#full

Inject `OptionsProvider` once at the outermost layer of the app; every `SchemaField` in the subtree shares the same default components and `scope`, so there is no need to wrap each render site:

```vue
<OptionsProvider>
  <FormProvider :form="form">
    <SchemaField :schema="schema" />
  </FormProvider>
</OptionsProvider>
```

The `components` / `scope` props of `SchemaField` can still override individual entries per instance.

| Option             | Type                        | Description                                                                                                           |
| ------------------ | --------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `components`       | flat `name → component` map | Every component the schema references; unclassified names default to field components.                                |
| `voidComponents`   | component map               | Void / layout components; merged into the runtime component map automatically.                                        |
| `arrayComponents`  | component map               | Array components, with the same map-only input form.                                                                  |
| `scope`            | `Record<string, any>`       | Extra scope values; the object's shape is inferred and flows into every creator's `reactions` typing.                 |
| `defaultDecorator` | `string \| component`       | Same semantics as the `createFragment` option; its type is inferred so `decoratorProps` is checked against its props. |
| `patches`          | patch \| patch[]            | Patches applied to every schema the fragment produces.                                                                |

> **Name collisions are merged by fixed precedence.** The three maps are flattened in the order `components` → `voidComponents` → `arrayComponents`; when the same component name appears in more than one map, the higher-priority entry wins — `arrayComponents` overrides `voidComponents`, which in turn overrides `components`. The fragment's dynamic creator follows the same priority, so `f.Name()` emits an `array` / `void` / `string` node for the winning category, while the lower-priority component becomes unreachable at runtime. In development, a name declared in both `voidComponents` and `arrayComponents` logs one `console.warn` (the warning is stripped from production builds); the array classification still wins, and a clash with `components` is not reported. Keep names unique across the three maps if every entry needs to stay available.

The returned creators are the same fragment API documented in the [Schema reference](/en/schema/reference#field-level-type-parameters), including parent-to-child type inference:

<<< @/snippets/vue/schema-field.ts#inference

`createFragment` remains available for framework-agnostic schema code that is not tied to a Vue component map.

### `RecursionField`

The building block inside `SchemaField`. Use it when you write your own layout components, for example array items:

| Prop                   | Type                               | Description                              |
| ---------------------- | ---------------------------------- | ---------------------------------------- |
| `schema`               | `ISchema \| Schema`                | The node to render                       |
| `name`                 | `string \| number`                 | Field name                               |
| `basePath`             | `FormPathPattern`                  | Parent path                              |
| `onlyRenderProperties` | `boolean`                          | Render children only, without the node   |
| `onlyRenderSelf`       | `boolean`                          | Render the node only, without children   |
| `mapProperties`        | `(schema, name) => Schema \| void` | Transform child schemas before rendering |
| `filterProperties`     | `(schema, name) => boolean`        | Return `false` to skip a child           |

### `ExpressionScope`

Adds values to the scope used by <code v-pre>{{ ... }}</code> expressions for its subtree; nested scopes merge lazily with the outer scope, and inner variables win on name collisions.

```vue
<ExpressionScope :value="{ $locale: 'en' }">
  <SchemaField :schema="schema" />
</ExpressionScope>
```

## Next steps

- [Hooks & component helpers](/en/vue/hooks) — `useField`, `useForm`, `connect` and friends.
- [Custom components](/en/vue/custom-components) — build field and array components against the field model.
- [Examples](/en/vue/examples/basic-form) — complete forms with validation, reactions and repeatable groups.
