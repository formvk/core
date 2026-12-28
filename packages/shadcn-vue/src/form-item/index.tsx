import './style.less'
import { useField, type Field } from '@formvk/vue'
import { computed, defineComponent, provide, useId } from 'vue'

import { itemKey } from '../control'

export interface FormItemProps {
  label?: string
  description?: string
}

export const FormItem = defineComponent({
  name: 'FormItem',
  props: { label: String, description: String },
  setup(props, { slots }) {
    const field = useField<Field>(true)
    const id = useId()
    const title = computed(() => props.label ?? field.value?.title)
    const tip = computed(() => props.description ?? field.value?.description)
    const errors = computed(() => field.value?.selfErrors ?? [])
    provide(
      itemKey,
      computed(() => ({
        id,
        'aria-labelledby': title.value ? `${id}-label` : undefined,
        'aria-describedby':
          [tip.value && `${id}-tip`, errors.value.length > 0 && `${id}-error`].filter(Boolean).join(' ') || undefined,
        'aria-invalid': errors.value.length > 0 || undefined,
        'aria-required': field.value?.required || undefined,
      }))
    )
    return () => (
      <div data-formvk="vue" data-slot="form-item">
        {title.value && (
          <label for={id} id={`${id}-label`} data-formvk="vue" data-slot="label">
            {title.value}
            {field.value?.required && <span aria-hidden="true">*</span>}
          </label>
        )}
        {slots.default?.()}
        {tip.value && (
          <div id={`${id}-tip`} data-formvk="vue" data-slot="description">
            {tip.value}
          </div>
        )}
        {errors.value.length > 0 && (
          <div id={`${id}-error`} role="alert" data-formvk="vue" data-slot="feedback" data-status="error">
            {errors.value.join('; ')}
          </div>
        )}
      </div>
    )
  },
})
