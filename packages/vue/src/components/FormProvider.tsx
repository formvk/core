/** @jsxImportSource vue */
import type { Form } from '@formvk/core'
import { defineComponent, toRef } from 'vue'
import type { PropType } from 'vue'

import { useAttach } from '../hooks/useAttach'
import {
  FieldContextProvider,
  FormContextProvider,
  SchemaContextProvider,
  SchemaExpressionScopeProvider,
  SchemaOptionsContextProvider,
} from '../shared/context'

export const FormProvider = defineComponent({
  name: 'FormProvider',
  inheritAttrs: false,
  props: {
    form: {
      type: Object as PropType<Form>,
      required: true,
    },
  },
  setup(props, { slots }) {
    const formRef = useAttach(toRef(props, 'form'))

    return () => (
      <FormContextProvider value={formRef.value}>
        <FieldContextProvider>
          <SchemaContextProvider>
            <SchemaExpressionScopeProvider>
              <SchemaOptionsContextProvider>{slots.default?.()}</SchemaOptionsContextProvider>
            </SchemaExpressionScopeProvider>
          </SchemaContextProvider>
        </FieldContextProvider>
      </FormContextProvider>
    )
  },
})
