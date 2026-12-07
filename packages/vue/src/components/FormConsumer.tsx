import type { SlotsType } from 'vue'
import { defineComponent } from 'vue'

import { useForm } from '../shared/context'
import type { IFormConsumerSlotProps } from '../types'

export const FormConsumer = defineComponent({
  name: 'FormConsumer',
  inheritAttrs: false,
  slots: Object as SlotsType<{
    default: IFormConsumerSlotProps
  }>,
  setup(_, { slots }) {
    const form = useForm()
    return () => slots.default?.({ form: form.value }) ?? null
  },
})
