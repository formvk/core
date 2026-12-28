import './style.less'
import { CheckboxRoot, CheckboxIndicator } from 'reka-ui'
import { defineComponent } from 'vue'

import { useControl } from '../control'
export const Checkbox = defineComponent({
  name: 'Checkbox',
  inheritAttrs: false,
  props: { modelValue: Boolean, readOnly: Boolean, disabled: Boolean },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit, slots }) {
    const control = useControl()
    return () => {
      if (control.pretty.value)
        return (
          <span data-formvk="vue" data-slot="preview">
            {props.modelValue ? '是' : '否'}
          </span>
        )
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
        <CheckboxRoot {...bindings}>
          {slots.default?.() ?? (
            <CheckboxIndicator data-formvk="vue" data-slot="indicator">
              ✓
            </CheckboxIndicator>
          )}
        </CheckboxRoot>
      )
    }
  },
})
