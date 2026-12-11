/** @jsxImportSource vue */
import { isVoidField } from '@formvk/core'
import type { GeneralField } from '@formvk/core'
import { toJS } from '@formvk/reactive'
import { FormPath, each, isFn, isStr } from '@formvk/shared'
import { Fragment, computed, defineComponent, h, isVNode, shallowRef, vModelDynamic, watch, withDirectives } from 'vue'
import type { Directive, Ref, Slots, VNode } from 'vue'

import { useAttach } from '../hooks/useAttach'
import { FieldProvider, useField } from '../hooks/useField'
import { useForm } from '../hooks/useForm'
import { useSchemaOptions } from '../hooks/useSchemaOptions'
import type { IReactiveFieldProps, VueComponent } from '../types'
import { getRawComponent } from '../utils/getRawComponent'

type SlotFn = (props?: Record<string, unknown>) => VNode[]

function isVueComponentLike(value: unknown): boolean {
  if (!value) return false
  if (isFn(value)) return true
  const component = value as { setup?: unknown; render?: unknown; template?: unknown }
  return typeof value === 'object' && (isFn(component.setup) || isFn(component.render) || isStr(component.template))
}

function toArray(value: unknown): VNode[] {
  if (Array.isArray(value)) return value as VNode[]
  return value === undefined || value === null ? [] : [value as VNode]
}

function wrapFragment(child: VNode | VNode[] | null): VNode | VNode[] | null {
  if (Array.isArray(child)) {
    if (child.length > 1) return h(Fragment, null, child)
    return child[0] ?? null
  }
  return child
}

function renderContent(content: unknown): unknown {
  if (isVNode(content) || isStr(content)) return content
  if (isVueComponentLike(content)) return h(content as VueComponent)
  return content
}

function mergeSlots(field: GeneralField, slots: Slots, content: unknown): Record<string, SlotFn> {
  const result: Record<string, SlotFn> = {}
  Object.keys(slots).forEach(name => {
    result[name] = (slotProps?: Record<string, unknown>) =>
      slots[name]?.({ field, form: field.form, ...slotProps }) ?? []
  })

  if (!content) return result

  function appendToSlot(name: string, value: unknown) {
    const origin = result[name]
    result[name] = (slotProps?: Record<string, unknown>) => [
      ...toArray(origin?.(slotProps)),
      ...toArray(renderContent(value)),
    ]
  }

  if (isStr(content) || isVNode(content) || isVueComponentLike(content)) {
    appendToSlot('default', content)
  } else if (typeof content === 'object') {
    // 普通对象视为具名插槽内容映射
    each(content, (value, key) => {
      appendToSlot(key, value)
    })
  }

  return result
}

function normalizeProps(origin: Record<string, unknown>) {
  const props: Record<string, unknown> = {}
  const events: Record<string, unknown> = {}
  each(origin, (value, key) => {
    if (key.startsWith('on')) {
      const eventName = `${key[2].toLowerCase()}${key.slice(3)}`
      events[eventName] = events[eventName] ?? value
    } else if (key.startsWith('@')) {
      events[key.slice(1)] = value
    } else {
      props[key] = value
    }
  })
  return { props, events }
}

function toVueEventProps(events: Record<string, unknown>) {
  const props: Record<string, unknown> = {}
  each(events, (handler, name) => {
    props[`on${name.slice(0, 1).toUpperCase()}${name.slice(1)}`] = handler
  })
  return props
}

/** 组件 / 装饰器配置既可以是 [组件, props] 元组，也可能是布尔或数组形态；仅元组第二项视为 props。 */
function getConfiguredProps(configuration: unknown): Record<string, unknown> {
  const props = Array.isArray(configuration) ? toJS(configuration[1]) : undefined
  return (props as Record<string, unknown> | undefined) ?? {}
}

// 原生标签没有组件的 props/emits，v-model 需要手动挂运行时指令，
// 才能获得 IME 拼字、type=number 转换等与模板编译一致的行为。
// vModelDynamic 会在运行时按元素标签与 type 选择对应的具体指令。
const nativeModelTags = new Set(['input', 'select', 'textarea'])

function resolveNativeModelDirective(tag: string, props: Record<string, unknown>): Directive | null {
  const normalizedTag = tag.toLowerCase()
  if (!nativeModelTags.has(normalizedTag)) return null
  // file input 的 value 只读：Vue 编译器直接禁止 v-model，运行时挂指令会在赋值时抛错
  if (normalizedTag === 'input' && props.type === 'file') return null
  return vModelDynamic as Directive
}

export const ReactiveField = defineComponent({
  name: 'ReactiveField',
  inheritAttrs: false,
  props: {
    fieldType: {
      type: String,
      default: 'Field',
    },
    fieldProps: {
      type: Object,
      default: () => ({}),
    },
  },
  setup(props, { slots }) {
    const form = useForm(true)
    const parent = useField(true)
    const options = useSchemaOptions(true)

    function getFieldProps() {
      return ((props as IReactiveFieldProps).fieldProps ?? {}) as NonNullable<IReactiveFieldProps['fieldProps']>
    }

    function createField(): GeneralField {
      const fieldType = (props as IReactiveFieldProps).fieldType ?? 'Field'
      const fieldProps = getFieldProps()
      const currentForm = form.value
      const nextProps = {
        ...fieldProps,
        basePath: fieldProps.basePath ?? parent.value?.address,
      }
      if (!currentForm) return undefined as unknown as GeneralField
      const created =
        fieldType === 'ObjectField'
          ? currentForm.createObjectField(nextProps)
          : fieldType === 'ArrayField'
            ? currentForm.createArrayField(nextProps)
            : fieldType === 'VoidField'
              ? currentForm.createVoidField(nextProps)
              : currentForm.createField(nextProps)
      return created as GeneralField
    }

    function resolveFieldAddress() {
      const fieldProps = getFieldProps()
      return FormPath.parse(fieldProps.basePath ?? parent.value?.address)
        .concat(fieldProps.name)
        .toString()
    }

    const addressRef = computed(resolveFieldAddress)

    const fieldRef = shallowRef(createField()) as Ref<GeneralField>
    watch(
      () => props.fieldProps,
      () => {
        fieldRef.value = createField()
      }
    )
    // fields 是浅响应式的地址表：数组迁移会把同一地址上的字段换成另一个实例（字段实例随行移动，被删行销毁）。
    // 这里只负责兜底重建；实例替换不再回写 fieldRef，由下方派生 computed 在渲染期直接读取。
    watch(
      () => form.value?.fields[addressRef.value],
      next => {
        if (!next) fieldRef.value = createField()
      },
      { flush: 'post' }
    )
    // 渲染与生命周期使用派生实例：读地址表会让渲染 effect 自然订阅该地址键，
    // 实例被替换时第一趟渲染就拿到新实例，省掉 post watcher 纠正的第二趟。
    // 地址上没有实例时才回退到 fieldRef（创建字段有副作用，不能放进 computed）。
    const currentFieldRef = computed(() => form.value?.fields[addressRef.value] ?? fieldRef.value)
    useAttach(currentFieldRef)

    // v-model 的读写统一收口在 setup 层，渲染函数只负责把当前 schema 声明的
    // update:modelValue 处理器记录下来，供 setter 写回字段后继续调用。
    let modelUpdateHandler: ((...args: unknown[]) => void) | undefined
    const modelRef = computed({
      get: () => {
        const field = currentFieldRef.value
        return field && !isVoidField(field) ? field.value : undefined
      },
      set: value => {
        const field = currentFieldRef.value
        if (!field || isVoidField(field)) return
        void field.onInput(value)
        modelUpdateHandler?.(value)
      },
    })

    return () => {
      const field = currentFieldRef.value
      const currentOptions = options.value
      const withField = (content: VNode | VNode[] | null) => <FieldProvider value={field}>{content}</FieldProvider>
      if (!field) return withField(slots.default?.() ?? null)
      if (field.display !== 'visible') return withField(null)

      const mergedSlots = mergeSlots(field, slots, field.content)

      function renderDecorator(children: VNode | VNode[] | null) {
        if (!field.decoratorType) return wrapFragment(children)
        const Decorator = getRawComponent(currentOptions?.components, field.decoratorType)
        const { props: decoratorProps, events } = normalizeProps(getConfiguredProps(field.decorator))
        return h(
          Decorator as VueComponent,
          { ...decoratorProps, ...toVueEventProps(events) },
          { default: () => children }
        )
      }

      function renderComponent() {
        if (!field.componentType) return mergedSlots.default?.() ?? null

        const Component = getRawComponent(currentOptions?.components, field.componentType)
        const { props: originProps, events } = normalizeProps(getConfiguredProps(field.component))
        // Vue 侧统一使用 v-model 契约：modelValue + update:modelValue
        const originFocus = events.focus as ((...args: unknown[]) => void) | undefined
        const originBlur = events.blur as ((...args: unknown[]) => void) | undefined

        events.focus = (...args: unknown[]) => {
          if (!isVoidField(field)) void field.onFocus(...args)
          originFocus?.(...args)
        }
        events.blur = (...args: unknown[]) => {
          if (!isVoidField(field)) void field.onBlur(...args)
          originBlur?.(...args)
        }

        // 写回统一走 v-model 的 setter；schema 里声明的 update:modelValue 也在 setter 中触发
        const originModelUpdate = events['update:modelValue'] as ((...args: unknown[]) => void) | undefined
        delete events['update:modelValue']

        const componentProps: Record<string, unknown> = {
          ...(isVoidField(field)
            ? {}
            : {
                disabled: field.pattern === 'disabled' || field.pattern === 'readPretty',
                readOnly: field.pattern === 'readOnly',
              }),
          ...originProps,
          ...toVueEventProps(events),
        }

        // 原生标签不接收具名插槽，需要把插槽内容拍平成 children；
        // 只在字符串标签分支求值，避免 Vue 组件分支把同一插槽执行两遍。
        const renderNativeChildren = () => Object.keys(mergedSlots).map(name => mergedSlots[name]?.())

        // void 字段不绑定值，只保留 schema 声明的处理器
        if (isVoidField(field)) {
          if (originModelUpdate) componentProps['onUpdate:modelValue'] = originModelUpdate
          if (isStr(Component)) return h(Component, componentProps, renderNativeChildren())
          return h(Component as VueComponent, componentProps, mergedSlots)
        }

        // 渲染只记录当前字段的处理器，读写统一走 setup 层的 modelRef
        modelUpdateHandler = originModelUpdate

        if (isStr(Component)) {
          // 原生标签手动挂 v-model 指令，与模板编译产物保持一致
          const directive = resolveNativeModelDirective(Component, componentProps)
          if (directive) {
            const nativeProps = {
              ...componentProps,
              'onUpdate:modelValue': (value: unknown) => {
                modelRef.value = value
              },
            }
            return withDirectives(h(Component, nativeProps, renderNativeChildren()), [[directive, modelRef.value]])
          }
          // file input 的 value 只读，不注入值也不写回
          if (Component.toLowerCase() === 'input') return h(Component, componentProps, renderNativeChildren())
          // 其余字符串标签（自定义元素等）没有 v-model 语义，保留 value + change 兼容契约
          const originChange = componentProps.onChange as ((event: unknown) => void) | undefined
          componentProps.value = modelRef.value
          componentProps.onChange = (event: unknown) => {
            modelRef.value = event
            originChange?.(event)
          }
          return h(Component, componentProps, renderNativeChildren())
        }

        return h(
          Component as VueComponent,
          {
            ...componentProps,
            modelValue: modelRef.value,
            'onUpdate:modelValue': (value: unknown) => {
              modelRef.value = value
            },
          },
          mergedSlots
        )
      }

      return withField(renderDecorator(renderComponent()))
    }
  },
})
