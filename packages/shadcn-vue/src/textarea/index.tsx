import './style.less'
import { connect, mapReadPretty } from '@formvk/vue'
import { computed, defineComponent } from 'vue'

import { useControl } from '../control'
import { PreviewText } from '../preview'

export interface TextareaProps {
  modelValue?: string | number
  readOnly?: boolean
  placeholder?: string
  rows?: number
  disabled?: boolean
  'onUpdate:modelValue'?: (value: string | number) => void
}

const InternalTextarea = defineComponent({
  name: 'Textarea',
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
      set: (value: string | number) => emit('update:modelValue', value),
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
      return <textarea {...bindings} rows={props.rows} v-model={model.value} />
    }
  },
})

export const Textarea = connect(InternalTextarea, mapReadPretty(PreviewText))
