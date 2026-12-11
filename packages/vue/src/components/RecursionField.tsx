/** @jsxImportSource vue */
import type { GeneralField } from '@formvk/core'
import { Schema } from '@formvk/schema'
import type { ISchema } from '@formvk/schema'
import { isFn, isValid, lazyMerge } from '@formvk/shared'
import { computed, defineComponent, h, markRaw, shallowRef, watch } from 'vue'
import type { VNode } from 'vue'

import { useExpressionScope } from '../hooks/useExpressionScope'
import { useField } from '../hooks/useField'
import { SchemaProvider } from '../hooks/useFieldSchema'
import { useSchemaOptions } from '../hooks/useSchemaOptions'
import type { ISchemaFilter, ISchemaMapper } from '../types'
import { ReactiveField } from './ReactiveField'

type SlotFn = (props?: Record<string, unknown>) => VNode[]

function resolveEmptySlot(slots: Record<string, SlotFn>) {
  const names = Object.keys(slots)
  if (!names.length) return null
  const children = names.reduce<VNode[]>((result, name) => {
    const value = slots[name]?.() ?? []
    return result.concat(value)
  }, [])
  return h('div', { style: { display: 'contents' } }, children)
}

export const RecursionField = defineComponent({
  name: 'RecursionField',
  inheritAttrs: false,
  props: {
    schema: {
      required: true,
    },
    name: [String, Number],
    basePath: {},
    onlyRenderProperties: {
      type: Boolean,
      default: undefined,
    },
    onlyRenderSelf: {
      type: Boolean,
      default: undefined,
    },
    mapProperties: {},
    filterProperties: {},
  },
  setup(props) {
    const parent = useField(true)
    const options = useSchemaOptions(true)
    const scope = useExpressionScope(true)

    const fieldSchemaRef = computed(() => {
      const schema = props.schema
      return markRaw(Schema.isSchemaInstance(schema) ? schema : new Schema(schema as ISchema))
    })

    function getPropsFromSchema(schema: Schema) {
      const currentOptions = options.value ?? {}
      return schema.toFieldProps({
        ...currentOptions,
        get scope() {
          return lazyMerge(currentOptions.scope ?? {}, scope.value ?? {})
        },
      })
    }

    const fieldPropsRef = shallowRef(getPropsFromSchema(fieldSchemaRef.value))
    watch([fieldSchemaRef, options], () => {
      fieldPropsRef.value = getPropsFromSchema(fieldSchemaRef.value)
    })

    // basePath 统一归一化为字符串：数组迁移会替换字段地址的 FormPath 实例（locateNode），
    // 引用变化会击穿下游 fieldProps 的稳定性，而地址字符串本身没有变化。
    function normalizeBasePath(value: unknown): string | undefined {
      if (value === undefined || value === null) return undefined
      return String(value as { toString(): string })
    }

    function getBasePath(): string | undefined {
      if (props.onlyRenderProperties) {
        return normalizeBasePath(
          props.basePath ??
            (isValid(props.name) ? (parent.value?.address ?? '').concat(String(props.name)) : parent.value?.address)
        )
      }
      return normalizeBasePath(props.basePath ?? parent.value?.address)
    }

    // fieldProps 是创建字段的关键数据，引用必须稳定：
    // 在渲染函数里每次新建对象会让下游 ReactiveField 反复重建字段，
    // 也会让 Vue 的 props 浅比较永远判定为已变更。
    const commonFieldPropsRef = computed(() => ({
      ...fieldPropsRef.value,
      name: props.name,
      basePath: getBasePath(),
    }))

    return () => {
      const schema = fieldSchemaRef.value
      if (!schema) return null

      const basePath = getBasePath()

      function generateSlotsByProperties(scoped = false) {
        if (props.onlyRenderSelf) return {}
        const properties = Schema.getOrderProperties(schema)
        if (!properties.length) return {}

        const renderMap: Record<string, ((field?: GeneralField) => VNode)[]> = {}
        function setRender(key: string, value: (field?: GeneralField) => VNode) {
          if (!renderMap[key]) renderMap[key] = []
          renderMap[key].push(value)
        }

        const mapProperties = props.mapProperties as ISchemaMapper | undefined
        const filterProperties = props.filterProperties as ISchemaFilter | undefined

        properties.forEach(({ schema: item, key: name }, index) => {
          let itemSchema = item
          if (isFn(mapProperties)) {
            const mapped = mapProperties(item, name)
            if (mapped) itemSchema = mapped as Schema
          }
          if (isFn(filterProperties)) {
            if (filterProperties(itemSchema, name) === false) return
          }
          setRender(itemSchema.slot ?? 'default', (field?: GeneralField) =>
            h(RecursionField, {
              key: `${index}-${name}`,
              schema: itemSchema,
              name,
              // 同上：地址以字符串透传，避免 FormPath 实例替换造成的引用抖动
              basePath: field?.address != null ? String(field.address) : basePath,
            })
          )
        })

        const slots: Record<string, SlotFn> = {}
        Object.keys(renderMap).forEach(key => {
          const renderFns = renderMap[key]
          slots[key] = scoped
            ? ({ field }: { field?: GeneralField } = {}) => renderFns.map(renderFn => renderFn(field))
            : () => renderFns.map(renderFn => renderFn())
        })
        return slots
      }

      const commonFieldProps = commonFieldPropsRef.value
      let content: VNode | VNode[] | null

      if (!isValid(props.name)) {
        content = resolveEmptySlot(generateSlotsByProperties())
      } else if (schema.type === 'object') {
        content = props.onlyRenderProperties
          ? resolveEmptySlot(generateSlotsByProperties())
          : h(
              ReactiveField,
              { fieldType: 'ObjectField', fieldProps: commonFieldProps },
              generateSlotsByProperties(true)
            )
      } else if (schema.type === 'array') {
        content = props.onlyRenderProperties
          ? resolveEmptySlot(generateSlotsByProperties())
          : h(ReactiveField, { fieldType: 'ArrayField', fieldProps: commonFieldProps })
      } else if (schema.type === 'void') {
        content = props.onlyRenderProperties
          ? resolveEmptySlot(generateSlotsByProperties())
          : h(ReactiveField, { fieldType: 'VoidField', fieldProps: commonFieldProps }, generateSlotsByProperties(true))
      } else {
        content = h(ReactiveField, { fieldType: 'Field', fieldProps: commonFieldProps })
      }

      return <SchemaProvider value={schema}>{content}</SchemaProvider>
    }
  },
})
