import './style.less'
import { connect, mapReadPretty } from '@formvk/vue'
import { RadioGroupRoot, RadioGroupItem, RadioGroupIndicator } from 'reka-ui'
import { defineComponent, type PropType } from 'vue'

import { useControl } from '../control'
import { encode, normalize, type Option, type OptionValue } from '../options'
import { PreviewText } from '../preview'

export interface RadioGroupProps {
  modelValue?: OptionValue
  options?: Option[]
  disabled?: boolean
  readOnly?: boolean
  'onUpdate:modelValue'?: (value: OptionValue) => void
}

const InternalRadioGroup = defineComponent({
  name: 'RadioGroup',
  inheritAttrs: false,
  props: {
    modelValue: null as unknown as PropType<OptionValue>,
    options: Array as PropType<Option[]>,
    disabled: Boolean,
    readOnly: Boolean,
  },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit }) {
    const control = useControl()
    return () => {
      const items = normalize(props.options ?? control.field.value?.dataSource)
      return (
        <RadioGroupRoot
          {...attrs}
          {...control.attrs?.value}
          data-formvk="vue"
          data-slot="control"
          aria-readonly={props.readOnly}
          disabled={props.disabled}
          modelValue={encode(props.modelValue)}
          onUpdate:modelValue={(key: unknown) => {
            const option = items.find(i => encode(i.value) === key)
            if (option && !props.readOnly) emit('update:modelValue', option.value)
          }}
        >
          {items.map(i => (
            <RadioGroupItem
              value={encode(i.value)}
              key={encode(i.value)}
              disabled={i.disabled}
              data-formvk="vue"
              data-slot="option"
            >
              <RadioGroupIndicator>●</RadioGroupIndicator>
              {i.label}
            </RadioGroupItem>
          ))}
        </RadioGroupRoot>
      )
    }
  },
})

export const RadioGroup = connect(InternalRadioGroup, mapReadPretty(PreviewText))
