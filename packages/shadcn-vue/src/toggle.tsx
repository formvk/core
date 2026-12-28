import { CheckboxRoot, CheckboxIndicator, SwitchRoot, SwitchThumb } from 'reka-ui'
import { defineComponent } from 'vue'

import { useControl } from './control'
function createToggle(switchMode: boolean) {
  return defineComponent({
    name: switchMode ? 'Switch' : 'Checkbox',
    inheritAttrs: false,
    props: { modelValue: Boolean, readOnly: Boolean, disabled: Boolean },
    emits: ['update:modelValue'],
    setup(props, { attrs, emit, slots }) {
      const control = useControl()
      return () => {
        if (control.pretty.value)
          return (
            <span data-formvk="" data-slot="preview">
              {props.modelValue ? '是' : '否'}
            </span>
          )
        const bindings = {
          ...attrs,
          ...control.attrs?.value,
          'data-formvk': '',
          'data-slot': 'control',
          'aria-readonly': props.readOnly,
          modelValue: props.modelValue,
          disabled: props.disabled,
          'onUpdate:modelValue': (v: unknown) => {
            if (!props.readOnly) emit('update:modelValue', v === true)
          },
        }
        return switchMode ? (
          <SwitchRoot {...bindings}>
            {slots.default?.() ?? (
              <SwitchThumb data-formvk="" data-slot="thumb">
                {props.modelValue ? '●' : '○'}
              </SwitchThumb>
            )}
          </SwitchRoot>
        ) : (
          <CheckboxRoot {...bindings}>
            {slots.default?.() ?? (
              <CheckboxIndicator data-formvk="" data-slot="indicator">
                ✓
              </CheckboxIndicator>
            )}
          </CheckboxRoot>
        )
      }
    },
  })
}
export const Switch = createToggle(true)
export const Checkbox = createToggle(false)
