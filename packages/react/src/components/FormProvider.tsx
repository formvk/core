import type { PropsWithChildren } from 'react'

import { useAttach } from '../hooks/useAttach'
import { ExpressionScope } from '../hooks/useExpressionScope'
import { FieldProvider } from '../hooks/useField'
import { SchemaProvider } from '../hooks/useFieldSchema'
import { FormProvider as FormContextProvider } from '../hooks/useForm'
import { SchemaOptionsProvider } from '../hooks/useSchemaOptions'
import type { IProviderProps } from '../types'

/**
 * 挂载表单生命周期并注入 FormContext。
 * 同时把字段 / schema / scope / options 四个上下文重置为空，
 * 等价于 Vue 侧 FormProvider 的隔离效果，嵌套 FormProvider 不会串层。
 */
export function FormProvider(props: PropsWithChildren<IProviderProps>) {
  const { form, children } = props
  useAttach(form)

  return (
    <FormContextProvider value={form}>
      <FieldProvider>
        <SchemaProvider>
          <ExpressionScope>
            <SchemaOptionsProvider>{children}</SchemaOptionsProvider>
          </ExpressionScope>
        </SchemaProvider>
      </FieldProvider>
    </FormContextProvider>
  )
}

FormProvider.displayName = 'FormProvider'
