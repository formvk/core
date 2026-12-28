import './style.less'
import { connect, mapReadPretty } from '@formvk/vue'
import { computed, defineComponent } from 'vue'

import { useControl } from '../control'
import { PreviewText } from '../preview'

export interface InputProps {
  modelValue?: string | number
  readOnly?: boolean
  type?: string
  placeholder?: string
  rows?: number
  disabled?: boolean
  'onUpdate:modelValue'?: (value: string | number | undefined) => void
}

const InternalInput = defineComponent({
  name: 'Input',
  inheritAttrs: false,
  props: {
    modelValue: [String, Number],
    readOnly: Boolean,
    type: String,
    placeholder: String,
    rows: Number,
    disabled: Boolean,
  },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit }) {
    const control = useControl()
    const model = computed({
      get: () => String(props.modelValue ?? ''),
      set: (value: string | number) =>
        emit('update:modelValue', props.type === 'number' ? (value === '' ? undefined : Number(value)) : value),
    })
    return () => {
      const bindings = {
        ...attrs,
        ...control.attrs?.value,
        placeholder: props.placeholder,
        disabled: props.disabled,
        readonly: props.readOnly,
        'data-formvk': 'vue',
        'data-slot': 'control',
      }
      return <input {...bindings} type={props.type} v-model={model.value} />
    }
  },
})

export const Input = connect(InternalInput, mapReadPretty(PreviewText))
