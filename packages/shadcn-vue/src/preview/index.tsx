import './style.less'
import { useField, type Field } from '@formvk/vue'
import { computed, defineComponent, type PropType } from 'vue'

import { normalize, type Option } from '../options'

export interface PreviewTextProps {
  value?: unknown
  modelValue?: unknown
  options?: Option[]
  placeholder?: string
  format?: (value: unknown, field?: Field) => unknown
}

function displayValue(value: unknown, options: Option[]): string {
  if (Array.isArray(value)) return value.map(item => displayValue(item, options)).join(', ')
  if (value !== null && typeof value === 'object') return JSON.stringify(value)
  const option = options.find(item => item.value === value)
  return option ? option.label : String(value)
}

const spanAttributes = ['class', 'style', 'id', 'title', 'role', 'tabindex', 'lang', 'dir']

function spanAttrs(attrs: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(attrs).filter(
      ([key]) => spanAttributes.includes(key.toLowerCase()) || key.startsWith('data-') || key.startsWith('aria-')
    )
  )
}

export const PreviewText = defineComponent({
  name: 'PreviewText',
  inheritAttrs: false,
  props: {
    value: { type: null as unknown as PropType<unknown> },
    modelValue: { type: null as unknown as PropType<unknown> },
    options: Array as PropType<Option[]>,
    placeholder: { type: String, default: '-' },
    format: Function as PropType<(value: unknown, field?: Field) => unknown>,
  },
  setup(props, { attrs, slots }) {
    const field = useField<Field>(true)
    const items = computed(() => normalize(props.options ?? field.value?.dataSource))
    return () => {
      const raw =
        props.value !== undefined ? props.value : props.modelValue !== undefined ? props.modelValue : field.value?.value
      const formatted = props.format ? props.format(raw, field.value) : undefined
      const slot = slots.default?.({ value: raw, field: field.value })
      const content = slot?.length
        ? slot
        : props.format
          ? (formatted ?? props.placeholder)
          : raw === undefined || raw === null || raw === ''
            ? props.placeholder
            : displayValue(raw, items.value)
      return (
        <span {...spanAttrs(attrs)} data-formvk="vue" data-slot="preview">
          {content}
        </span>
      )
    }
  },
})
