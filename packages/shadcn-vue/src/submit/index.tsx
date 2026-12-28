import './style.less'
import { useForm } from '@formvk/vue'
import { defineComponent } from 'vue'

import { Button } from '../button'

export interface SubmitProps {
  disabled?: boolean
}

export const Submit = defineComponent({
  name: 'Submit',
  props: { disabled: Boolean },
  setup(props, { slots }) {
    const form = useForm()
    return () => (
      <Button type="submit" disabled={props.disabled || form.value.submitting}>
        {slots.default?.() ?? '提交'}
      </Button>
    )
  },
})
