import './style.less'
import { connect, mapReadPretty } from '@formvk/vue'
import {
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from 'reka-ui'
import { defineComponent, ref, type PropType } from 'vue'

import { useControl } from '../control'
import { encode, normalize, type Option, type OptionValue } from '../options'
import { PreviewText } from '../preview'

export interface SelectProps {
  modelValue?: OptionValue
  options?: Option[]
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string
  container?: string | HTMLElement
  clearLabel?: string
  'onUpdate:modelValue'?: (value: OptionValue | undefined) => void
  onBlur?: (event: FocusEvent) => void
}

const InternalSelect = defineComponent({
  name: 'Select',
  inheritAttrs: false,
  props: {
    modelValue: { type: null as unknown as PropType<OptionValue> },
    options: Array as PropType<Option[]>,
    disabled: Boolean,
    readOnly: Boolean,
    placeholder: String,
    container: [String, Object] as PropType<string | HTMLElement>,
    clearLabel: String,
  },
  emits: ['update:modelValue', 'blur'],
  setup(props, { attrs, emit }) {
    const control = useControl()
    const open = ref(false)
    function onBlur(event: FocusEvent) {
      if (!open.value || props.readOnly || props.disabled) emit('blur', event)
    }
    return () => {
      const items = normalize(props.options ?? control.field.value?.dataSource)
      const selected = items.find(i => i.value === props.modelValue)
      return (
        <SelectRoot
          modelValue={encode(selected?.value)}
          disabled={props.disabled}
          open={!props.readOnly && !props.disabled && open.value}
          onUpdate:open={(next: boolean) => {
            open.value = next && !props.readOnly && !props.disabled
          }}
          onUpdate:modelValue={(key: unknown) => {
            const option = items.find(i => encode(i.value) === key)
            if (option && !props.readOnly && !props.disabled) emit('update:modelValue', option.value)
          }}
        >
          <SelectTrigger
            {...{ ...attrs, onBlur }}
            {...control.attrs?.value}
            data-formvk="vue"
            data-slot="control"
            aria-readonly={props.readOnly}
          >
            <SelectValue>{selected?.label ?? props.placeholder}</SelectValue>
          </SelectTrigger>
          <SelectPortal to={props.container}>
            <SelectContent position="popper" data-formvk="vue" data-slot="select-content">
              <SelectViewport>
                {items.map(i => (
                  <SelectItem
                    key={encode(i.value)}
                    value={encode(i.value)}
                    disabled={i.disabled}
                    data-formvk="vue"
                    data-slot="option"
                  >
                    <SelectItemText>{i.label}</SelectItemText>
                  </SelectItem>
                ))}
              </SelectViewport>
            </SelectContent>
          </SelectPortal>
          {props.clearLabel && (
            <button
              type="button"
              data-formvk="vue"
              data-slot="clear"
              disabled={props.disabled || props.readOnly}
              onClick={() => emit('update:modelValue', undefined)}
            >
              {props.clearLabel}
            </button>
          )}
        </SelectRoot>
      )
    }
  },
})

export const Select = connect(InternalSelect, mapReadPretty(PreviewText))
