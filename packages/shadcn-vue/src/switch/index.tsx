import './style.less'
import { connect, mapReadPretty } from '@formvk/vue'
import { SwitchRoot, SwitchThumb } from 'reka-ui'
import { defineComponent, h } from 'vue'

import { useControl } from '../control'
import { PreviewText } from '../preview'

export interface SwitchProps {
  modelValue?: boolean
  readOnly?: boolean
  disabled?: boolean
  'onUpdate:modelValue'?: (value: boolean) => void
}

const InternalSwitch = defineComponent({
  name: 'Switch',
  inheritAttrs: false,
  props: { modelValue: Boolean, readOnly: Boolean, disabled: Boolean },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit, slots }) {
    const control = useControl()
    return () => {
      const bindings = {
        ...attrs,
        ...control.attrs?.value,
        'data-formvk': 'vue',
        'data-slot': 'control',
        'aria-readonly': props.readOnly,
        modelValue: props.modelValue,
        disabled: props.disabled,
        'onUpdate:modelValue': (v: unknown) => {
          if (!props.readOnly) emit('update:modelValue', v === true)
        },
      }
      return (
        <SwitchRoot {...bindings}>
          {slots.default?.() ?? (
            <SwitchThumb data-formvk="vue" data-slot="thumb">
              {props.modelValue ? '●' : '○'}
            </SwitchThumb>
          )}
        </SwitchRoot>
      )
    }
  },
})

const PreviewBoolean = defineComponent({
  name: 'PreviewBoolean',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => h(PreviewText, { ...attrs, format: (value: unknown) => (value ? '是' : '否') }, slots)
  },
})

export const Switch = connect(InternalSwitch, mapReadPretty(PreviewBoolean))
