import './style.less'
import { computed, defineComponent } from 'vue'

import { useControl } from '../control'
export const Textarea = defineComponent({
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
      if (control.pretty.value)
        return (
          <span data-formvk="vue" data-slot="preview">
            {props.modelValue}
          </span>
        )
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
