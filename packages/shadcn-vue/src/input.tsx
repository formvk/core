import { computed, defineComponent } from 'vue'

import { useControl } from './control'
function textControl(tag: 'input' | 'textarea') {
  return defineComponent({
    name: tag === 'input' ? 'Input' : 'Textarea',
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
          emit(
            'update:modelValue',
            tag === 'input' && props.type === 'number' ? (value === '' ? undefined : Number(value)) : value
          ),
      })
      return () => {
        if (control.pretty.value)
          return (
            <span data-formvk="" data-slot="preview">
              {props.modelValue}
            </span>
          )
        const bindings = {
          ...attrs,
          ...control.attrs?.value,
          placeholder: props.placeholder,
          disabled: props.disabled,
          readonly: props.readOnly,
          'data-formvk': '',
          'data-slot': 'control',
        }
        return tag === 'input' ? (
          <input {...bindings} type={props.type} v-model={model.value} />
        ) : (
          <textarea {...bindings} rows={props.rows} v-model={model.value} />
        )
      }
    },
  })
}
export const Input = textControl('input')
export const Textarea = textControl('textarea')
