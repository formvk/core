/** @jsxImportSource vue */
import type { Form } from '@formvk/core'
import { createFragment, Schema } from '@formvk/schema'
import type { AnyComponent, ISchema, SchemaKey } from '@formvk/schema'
import { FormPath, isValid, lazyMerge } from '@formvk/shared'
import type { FormPathPattern } from '@formvk/shared'
import { computed, defineComponent, watch } from 'vue'
import type { PropType } from 'vue'

import { ExpressionScope } from '../hooks/useExpressionScope'
import { useField } from '../hooks/useField'
import { useForm } from '../hooks/useForm'
import { ProvidedSchemaOptionsProvider, useProvidedSchemaOptions } from '../hooks/useProvidedSchemaOptions'
import { SchemaOptionsProvider } from '../hooks/useSchemaOptions'
import type {
  InferArrayComponents,
  InferFieldComponents,
  InferVoidComponents,
  ISchemaFieldProps,
  ISchemaFieldRuntimeOptions,
  ISchemaFilter,
  ISchemaMapper,
  ISchemaOptionsFactoryOptions,
  SchemaOptionsFactoryResult,
  SchemaScope,
  SchemaVueComponents,
} from '../types'
import { RecursionField } from './RecursionField'

const schemaFieldProps = {
  schema: {
    type: Object as PropType<ISchema | Schema>,
    required: true as const,
  },
  components: {
    type: Object as PropType<SchemaVueComponents>,
  },
  scope: {
    type: Object as PropType<SchemaScope>,
  },
  name: [String, Number] as PropType<SchemaKey>,
  basePath: [String, Number, Array, Object, Function] as PropType<FormPathPattern>,
  hotReload: {
    type: Boolean,
    default: undefined,
  },
  onlyRenderProperties: {
    type: Boolean,
    default: undefined,
  },
  onlyRenderSelf: {
    type: Boolean,
    default: undefined,
  },
  mapProperties: {
    type: Function as PropType<ISchemaMapper>,
  },
  filterProperties: {
    type: Function as PropType<ISchemaFilter>,
  },
}

function joinPath(prefix: string, segment: SchemaKey) {
  return prefix ? `${prefix}.${segment}` : String(segment)
}

interface ISchemaPaths {
  /** 字段的绝对路径，数组元素下标使用 * 通配 */
  fields: string[]
  /** 数组子树的清理模式，覆盖任意下标 */
  arrays: string[]
}

/**
 * 收集 schema 声明的字段路径，用于热更新时定位需要销毁的字段。
 * 数组元素的下标是运行时产物，这里统一用 * 通配。
 */
function collectSchemaPaths(schema: Schema, basePath: string, name?: SchemaKey): ISchemaPaths {
  const fields: string[] = []
  const arrays: string[] = []

  const walkNode = (node: Schema, path: string) => {
    if (node.type === 'array') arrays.push(joinPath(path, '*'))
    walkChildren(node, path)
  }

  const walkChildren = (node: Schema, prefix: string) => {
    const properties = node.properties ?? {}
    Object.keys(properties).forEach(key => {
      const path = joinPath(prefix, key)
      fields.push(path)
      walkNode(properties[key], path)
    })
    const items = node.items
    if (items) {
      const itemSchemas = Array.isArray(items) ? items : [items]
      itemSchemas.forEach(item => {
        if (item) walkChildren(item, joinPath(prefix, '*'))
      })
    }
  }

  if (isValid(name)) {
    const rootPath = joinPath(basePath, String(name))
    fields.push(rootPath)
    walkNode(schema, rootPath)
  } else {
    walkChildren(schema, basePath)
  }

  return { fields, arrays }
}

function toSchema(schema: ISchema | Schema): Schema {
  return Schema.isSchemaInstance(schema) ? schema : new Schema({ type: 'object', ...schema })
}

/**
 * 热更新：销毁旧 schema 声明的字段（保留值），字段会在 fieldProps 更新后重建。
 */
function applyHotReload(form: Form, prev: Schema, next: Schema, basePath: string, name?: SchemaKey) {
  const prevPaths = collectSchemaPaths(prev, basePath, name)
  const nextPaths = collectSchemaPaths(next, basePath, name)
  const nextFields = new Set(nextPaths.fields)

  prevPaths.fields.forEach(path => {
    if (nextFields.has(path)) return
    form.deleteValuesIn(path)
    form.deleteInitialValuesIn(path)
  })

  const patterns = new Set<string>([...prevPaths.fields, ...nextPaths.fields, ...prevPaths.arrays, ...nextPaths.arrays])
  patterns.forEach(pattern => {
    form.clearFormGraph(pattern, false)
  })
}

function renderSchemaField(props: ISchemaFieldProps) {
  const schemaRef = computed(() => toSchema(props.schema))

  const form = useForm(true)
  const parent = useField(true)

  // hotReload 可能在组件存活期间切换，watcher 始终注册，回调内再判断开关
  watch(
    () => props.schema,
    (next, prev) => {
      if (!props.hotReload) return
      const currentForm = form.value
      if (!currentForm || !prev || !next) return
      const basePath = props.basePath
        ? FormPath.parse(props.basePath).toString()
        : (parent.value?.address?.toString() ?? '')
      applyHotReload(currentForm, toSchema(prev), toSchema(next), basePath, props.name)
    },
    { flush: 'pre' }
  )

  // OptionsProvider 注入默认 components 与 scope，SchemaField 自身的 props 优先级更高
  const providedOptions = useProvidedSchemaOptions(true)

  const optionsRef = computed(() => ({
    components: { ...providedOptions.value?.components, ...props.components },
    scope: lazyMerge(providedOptions.value?.scope ?? {}, props.scope ?? {}),
  }))

  const scopeRef = computed(() => optionsRef.value.scope)

  return () => (
    <SchemaOptionsProvider value={optionsRef.value}>
      <ExpressionScope value={scopeRef.value}>
        <RecursionField
          schema={schemaRef.value}
          name={props.name}
          basePath={props.basePath}
          onlyRenderProperties={props.onlyRenderProperties}
          onlyRenderSelf={props.onlyRenderSelf}
          mapProperties={props.mapProperties}
          filterProperties={props.filterProperties}
        />
      </ExpressionScope>
    </SchemaOptionsProvider>
  )
}

export const SchemaField = defineComponent({
  name: 'SchemaField',
  inheritAttrs: false,
  props: schemaFieldProps,
  setup(props) {
    return renderSchemaField(props)
  },
})

/**
 * 基于扁平组件映射与分类组件 map 创建 OptionsProvider + fragment：
 * - voidComponents / arrayComponents 只接收组件 map，分类名由工厂内部提取后传给 fragment
 * - 分类组件会自动合并进运行时组件映射，无需在 components 中重复注册
 * - 返回的 OptionsProvider 向后代 SchemaField 注入拍平后的组件与 scope，SchemaField props 可覆盖同名项
 * - fragment 包含 Field / Object / Array / Void / transform 与按组件名生成的动态构造器
 * 组件 props、字段值与 scope 类型全部自动推断，无需手写类型参数。
 */
/*#__NO_SIDE_EFFECTS__*/
export function createSchemaOptions<
  F extends SchemaVueComponents = SchemaVueComponents,
  V extends SchemaVueComponents = {},
  A extends SchemaVueComponents = {},
  Scope extends object = SchemaScope,
  Decorator extends AnyComponent<InferVoidComponents<V, A>> = AnyComponent<InferVoidComponents<V, A>>,
>(
  options: ISchemaOptionsFactoryOptions<F, V, A, Scope, Decorator> = {}
): SchemaOptionsFactoryResult<F, V, A, Scope, Decorator> {
  const voidComponents = options.voidComponents ?? {}
  const arrayComponents = options.arrayComponents ?? {}
  const flatComponents: SchemaVueComponents = {
    ...options.components,
    ...voidComponents,
    ...arrayComponents,
  }

  const fragment = createFragment<
    InferFieldComponents<F, V, A>,
    InferVoidComponents<V, A>,
    InferArrayComponents<A>,
    Scope,
    Decorator
  >({
    patches: options.patches,
    voidComponentNames: Object.keys(voidComponents),
    arrayComponentNames: Object.keys(arrayComponents),
    defaultDecorator: options.defaultDecorator,
  })

  const providerOptionsRef = computed<ISchemaFieldRuntimeOptions>(() => ({
    components: flatComponents,
    scope: options.scope,
  }))

  const OptionsProvider = defineComponent({
    name: 'SchemaOptionsProvider',
    inheritAttrs: false,
    setup(_, { slots }) {
      return () => (
        <ProvidedSchemaOptionsProvider value={providerOptionsRef.value}>
          {slots.default?.()}
        </ProvidedSchemaOptionsProvider>
      )
    },
  })

  return { OptionsProvider, fragment }
}
