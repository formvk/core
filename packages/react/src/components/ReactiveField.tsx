import { isVoidField } from '@formvk/core'
import type { GeneralField } from '@formvk/core'
import { Tracker, toJS, untracked } from '@formvk/reactive'
import { observer } from '@formvk/reactive-react'
import { FormPath, each, isFn, isStr } from '@formvk/shared'
import { createElement, isValidElement, useEffect, useMemo, useReducer } from 'react'
import type { ReactNode } from 'react'

import { useAttach } from '../hooks/useAttach'
import { FieldProvider, useField } from '../hooks/useField'
import { useForm } from '../hooks/useForm'
import { useSchemaOptions } from '../hooks/useSchemaOptions'
import type { IReactiveFieldProps, ReactComponent } from '../types'
import { getRawComponent } from '../utils/getRawComponent'
import { toArray } from '../utils/slots'
import type { SlotMap } from '../utils/slots'

function isReactComponentLike(value: unknown): boolean {
  if (!value) return false
  if (isFn(value)) return true
  return typeof value === 'object' && ('$$typeof' in value || isFn((value as { render?: unknown }).render))
}

function renderContent(content: unknown): ReactNode {
  if (isValidElement(content) || isStr(content)) return content
  if (isReactComponentLike(content)) return createElement(content as ReactComponent)
  return content as ReactNode
}

/** 合并 RecursionField 生成的具名插槽与 schema 上的 content 声明。 */
function mergeSlots(slots: SlotMap, content: unknown): SlotMap {
  const result: SlotMap = { ...slots }

  if (!content) return result

  function appendToSlot(name: string, value: unknown) {
    const rendered = renderContent(value)
    const origin = result[name]
    result[name] = origin === undefined ? rendered : ([] as ReactNode[]).concat(toArray(origin), toArray(rendered))
  }

  if (isStr(content) || isValidElement(content) || isReactComponentLike(content)) {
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

function toReactEventProps(events: Record<string, unknown>) {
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

export const ReactiveField = observer((props: IReactiveFieldProps) => {
  const form = useForm(true)
  const parent = useField(true)
  const options = useSchemaOptions(true)

  const { fieldType = 'Field', fieldProps, slots: incomingSlots, children } = props

  const factoryProps = (fieldProps ?? {}) as NonNullable<IReactiveFieldProps['fieldProps']>
  const [, forceUpdate] = useReducer((tick: number) => tick + 1, 0)

  // 字段地址只由 basePath 与 name 决定，二者引用稳定后地址字符串也稳定
  const identifier = useMemo(
    () =>
      FormPath.parse(factoryProps.basePath ?? parent?.address)
        .concat(factoryProps.name)
        .toString(),
    [fieldProps, parent]
  )

  // 渲染期按地址取当前字段实例；读取放在 untracked 中，
  // 因为新建字段会写入 fields，不能让这次读取把自身登记成订阅者而在渲染期反向更新。
  const addressField = form ? untracked(() => form.fields[identifier]) : undefined

  // 与 Vue 侧 watch(fieldProps) 重建对齐：地址上没有实例时（首次渲染 / 新增行）才创建。
  // 创建必须保持渲染期同步：同一个 render 就要读取 value/component，子字段也要靠 form.fields 找到 parent，
  // 移到 effect 里只能拿到空态。createField 按地址幂等，StrictMode/被丢弃的渲染会复用同一实例；
  // 渲染期注册与通知对外可见（上游 Formily 同款取舍）：调用方不要在渲染期迭代/query form.fields
  // （需要时用 untracked 包裹，或放到事件/effect 中），否则同帧新建字段会反向触发本组件更新。
  const field = useMemo(() => {
    if (addressField) return addressField
    if (!form) return undefined
    const nextProps = {
      ...factoryProps,
      basePath: factoryProps.basePath ?? parent?.address,
    }
    if (fieldType === 'ObjectField') return form.createObjectField(nextProps)
    if (fieldType === 'ArrayField') return form.createArrayField(nextProps)
    if (fieldType === 'VoidField') return form.createVoidField(nextProps)
    return form.createField(nextProps)
  }, [addressField, form, fieldType, fieldProps, parent, identifier])

  // fields 是浅响应式的地址表：数组迁移会把同一地址上的字段换成另一个实例。
  // 按地址精确订阅，只有该地址上的实例被替换或删除时才重渲染，不依赖全局版本号。
  // 新建（undefined → 实例）不触发重渲染：实例就是本次渲染刚创建的；
  // hotReload 重挂载时旧订阅者仍可能收到新建通知，跳过可避免渲染期跨组件更新告警。
  useEffect(() => {
    if (!form || !identifier) return
    let last: GeneralField | undefined = form.fields[identifier]
    const tracker = new Tracker(() => {
      const next: GeneralField | undefined = form.fields[identifier]
      const isCreate = last === undefined && next !== undefined
      last = next
      if (!isCreate) forceUpdate()
    })
    tracker.track(() => form.fields[identifier])
    return () => tracker.dispose()
  }, [form, identifier])

  useAttach(field)

  let content: ReactNode = null

  if (!field) {
    content = children ?? null
  } else if (field.display !== 'visible') {
    content = null
  } else {
    const mergedSlots = mergeSlots(incomingSlots ?? {}, field.content)

    function renderDecorator(inner: ReactNode) {
      if (!field!.decoratorType) return inner
      const Decorator = getRawComponent(options?.components, field!.decoratorType)
      const { props: decoratorProps, events } = normalizeProps(getConfiguredProps(field!.decorator))
      // 与组件分支同一约定：createElement 仅凭 arguments.length 写入 children，
      // 无内容时不传第三参，避免覆盖 schema 声明的 decoratorProps.children。
      return createElement(
        Decorator,
        { ...decoratorProps, ...toReactEventProps(events) },
        ...(inner === undefined || inner === null ? [] : [inner])
      )
    }

    function renderComponent(): ReactNode {
      if (!field!.componentType) return mergedSlots.default ?? null

      const Component = getRawComponent(options?.components, field!.componentType)
      const { props: originProps, events } = normalizeProps(getConfiguredProps(field!.component))
      const originChange = events.change as ((...args: unknown[]) => void) | undefined
      const originFocus = events.focus as ((...args: unknown[]) => void) | undefined
      const originBlur = events.blur as ((...args: unknown[]) => void) | undefined
      const isFileInput = Component === 'input' && originProps.type === 'file'

      events.change = (...args: unknown[]) => {
        if (!isVoidField(field!)) void field!.onInput(...args)
        originChange?.(...args)
      }
      events.focus = (...args: unknown[]) => {
        if (!isVoidField(field!)) void field!.onFocus(...args)
        originFocus?.(...args)
      }
      events.blur = (...args: unknown[]) => {
        if (!isVoidField(field!)) void field!.onBlur(...args)
        originBlur?.(...args)
      }

      const componentProps: Record<string, unknown> = {
        ...(isVoidField(field!)
          ? {}
          : {
              disabled: field!.pattern === 'disabled' || field!.pattern === 'readPretty',
              readOnly: field!.pattern === 'readOnly',
            }),
        ...originProps,
        // 文件输入不能受控：注入 value 会让浏览器抛错，与 Vue 侧跳过 file input 对齐
        ...(isVoidField(field!) || isFileInput ? {} : { value: field!.value }),
        ...toReactEventProps(events),
      }

      if (isStr(Component)) {
        // 原生标签不接收具名 props，所有插槽内容拍平成 children
        const slotChildren = Object.keys(mergedSlots).flatMap(name => toArray(mergedSlots[name]))
        return createElement(Component, componentProps, ...slotChildren)
      }
      // React 组件：具名插槽拍平为同名 props，default 作为 children 透传，不再注入 slots prop。
      // componentProps 为显式声明通道，与插槽同名时优先于插槽。
      const { default: defaultSlot, ...namedSlots } = mergedSlots
      // 无默认插槽时不传第三参：createElement 仅凭 arguments.length 就会写入 props.children，
      // 显式传 undefined 会覆盖 componentProps.children，故仅在 default 存在时才占位。
      return createElement(
        Component,
        { ...namedSlots, ...componentProps },
        ...(defaultSlot === undefined ? [] : [defaultSlot])
      )
    }

    content = renderDecorator(renderComponent())
  }

  return <FieldProvider value={field}>{content}</FieldProvider>
})

ReactiveField.displayName = 'ReactiveField'
