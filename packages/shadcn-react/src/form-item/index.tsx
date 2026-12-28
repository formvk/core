import './style.less'
import { observer, useField, type Field } from '@formvk/react'
import { useId, type HTMLAttributes, type ReactNode } from 'react'

import { ItemContext } from '../control'

export interface FormItemProps extends HTMLAttributes<HTMLDivElement> {
  label?: ReactNode
  description?: ReactNode
}

export const FormItem = observer<FormItemProps>(props => {
  const { label, description, children, ...rest } = props
  const field = useField<Field>(true)
  const id = useId()
  const title = label ?? field?.title
  const tip = description ?? field?.description
  const errors = field?.selfErrors ?? []
  return (
    <ItemContext.Provider
      value={{
        id,
        'aria-labelledby': title ? `${id}-label` : undefined,
        'aria-describedby':
          [tip && `${id}-tip`, errors.length > 0 && `${id}-error`].filter(Boolean).join(' ') || undefined,
        'aria-invalid': errors.length > 0 || undefined,
        'aria-required': field?.required || undefined,
      }}
    >
      <div data-formvk="react" data-slot="form-item" {...rest}>
        {title && (
          <label data-formvk="react" data-slot="label" htmlFor={id} id={`${id}-label`}>
            {title}
            {field?.required && <span aria-hidden="true">*</span>}
          </label>
        )}
        {children}
        {tip && (
          <div data-formvk="react" data-slot="description" id={`${id}-tip`}>
            {tip}
          </div>
        )}
        {errors.length > 0 && (
          <div role="alert" data-formvk="react" data-slot="feedback" data-status="error" id={`${id}-error`}>
            {errors.join('; ')}
          </div>
        )}
      </div>
    </ItemContext.Provider>
  )
})
