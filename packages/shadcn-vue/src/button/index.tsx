import './style.less'
import { defineComponent, type PropType } from 'vue'

export interface ButtonProps {
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  variant?: 'default' | 'outline' | 'danger'
}

export const Button = defineComponent({
  name: 'FormvkButton',
  props: {
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
    disabled: Boolean,
    variant: { type: String as PropType<'default' | 'outline' | 'danger'>, default: 'default' },
  },
  emits: { click: (_event: MouseEvent) => true },
  setup(props, { slots, emit }) {
    return () => (
      <button
        type={props.type}
        disabled={props.disabled}
        onClick={event => emit('click', event)}
        data-formvk="vue"
        data-slot="button"
        data-variant={props.variant}
      >
        {slots.default?.()}
      </button>
    )
  },
})
