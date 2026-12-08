/** @jsxImportSource vue */
import type { Form } from '@formvk/core'
import { defineComponent, toRef } from 'vue'
import type { PropType } from 'vue'

import { useAttach } from '../hooks/useAttach'
import { ExpressionScope } from '../hooks/useExpressionScope'
import { FieldProvider } from '../hooks/useField'
import { SchemaProvider } from '../hooks/useFieldSchema'
import { FormProvider as FormContextProvider } from '../hooks/useForm'
import { SchemaOptionsProvider } from '../hooks/useSchemaOptions'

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
        <FieldProvider>
          <SchemaProvider>
            <ExpressionScope>
              <SchemaOptionsProvider>{slots.default?.()}</SchemaOptionsProvider>
            </ExpressionScope>
          </SchemaProvider>
        </FieldProvider>
      </FormContextProvider>
    )
  },
})
