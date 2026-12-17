import { isVoidField } from '@formvk/core'
import type { GeneralField } from '@formvk/core'
import { each, FormPath, isFn, isStr, isValid } from '@formvk/shared'
import { defineComponent, h, markRaw } from 'vue'

import { useField } from '../hooks/useField'
import type { IComponentMapper, IStateMapper, VueComponent } from '../types'

/*#__NO_SIDE_EFFECTS__*/
export function mapProps<T extends VueComponent = VueComponent>(...args: IStateMapper[]) {
  function transform(input: Record<string, unknown>, field: GeneralField) {
    return args.reduce((props, mapper) => {
      if (isFn(mapper)) {
        props = Object.assign(props, mapper(props, field))
      } else {
        each(mapper, (to, extract) => {
          const extractValue = FormPath.getIn(field, extract)
          const targetValue = isStr(to) ? to : extract
          const originalValue = FormPath.getIn(props, targetValue)
          if (extract === 'value') {
            if (to !== extract) {
              delete props.value
            }
          }
          if (isValid(originalValue) && !isValid(extractValue)) return
          FormPath.setIn(props, targetValue, extractValue)
        })
      }
      return props
    }, input)
  }

  return function (target: T): T {
    return defineComponent({
      name: target.name ? `Connected${target.name}` : 'ConnectedComponent',
      inheritAttrs: false,
      setup(_, { attrs, slots }) {
        const field = useField(true)
        return () => {
          const newAttrs = field.value ? transform({ ...attrs }, field.value) : { ...attrs }
          return h(target, newAttrs, slots)
        }
      },
    }) as unknown as T
  }
}

export function mapReadPretty(component: VueComponent, readPrettyProps?: Record<string, unknown>) {
  return function <T extends VueComponent>(target: T): T {
    return defineComponent({
      name: target.name ? `Read${target.name}` : 'ReadComponent',
      inheritAttrs: false,
      setup(_, { attrs, slots }) {
        const fieldRef = useField(true)
        return () => {
          const field = fieldRef.value
          const Current = field && !isVoidField(field) && field.pattern === 'readPretty' ? component : target
          return h(Current, { ...readPrettyProps, ...attrs }, slots)
        }
      },
    }) as unknown as T
  }
}

/**
 * 把组件的双向绑定协议从 `modelValue` 转换为指定 prop。
 * 适用于只支持 `v-model:value`（`value` / `update:value`）等写法的组件库：
 *
 * ```ts
 * const ValueInput = connect(SomeInput, mapModelValue('value'))
 * ```
 *
 * - 表单内优先使用内核注入的 `modelValue`，未提供时回退到调用方的同名 prop；
 * - 值变更时同时派发 `update:<prop>` 与 `update:modelValue`，脱离表单时仍可按原协议使用。
 */
/*#__NO_SIDE_EFFECTS__*/
export function mapModelValue(prop = 'value') {
  const updateProp = `onUpdate:${prop}`
  return function <T extends VueComponent>(target: T): T {
    return defineComponent({
      name: target.name ? `ModelValue${target.name}` : 'ModelValueComponent',
      inheritAttrs: false,
      setup(_, { attrs, slots }) {
        return () => {
          const { modelValue, 'onUpdate:modelValue': onUpdateModelValue, ...rest } = attrs
          const onUpdate = (value: unknown) => {
            if (isFn(onUpdateModelValue)) onUpdateModelValue(value)
            if (isFn(rest[updateProp])) rest[updateProp](value)
          }
          return h(
            target,
            {
              ...rest,
              [prop]: modelValue !== undefined ? modelValue : rest[prop],
              [updateProp]: onUpdate,
            },
            slots
          )
        }
      },
    }) as unknown as T
  }
}

/*#__NO_SIDE_EFFECTS__*/
export function connect<T extends VueComponent>(target: T, ...args: IComponentMapper[]): T {
  const Component = args.reduce((current: VueComponent, mapper) => mapper(current), target as VueComponent)
  return markRaw(
    defineComponent({
      name: target.name,
      inheritAttrs: false,
      setup(_, { attrs, slots }) {
        return () => h(Component, attrs, slots)
      },
    })
  ) as unknown as T
}
