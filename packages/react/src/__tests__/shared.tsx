import type { Form } from '@formvk/core'
import { render } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import type { InputHTMLAttributes, ReactNode } from 'react'

import { FormProvider, useField } from '..'

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const field = useField()
  const { value, onChange, onFocus, onBlur, ...rest } = props
  return (
    <input
      {...rest}
      className="input"
      data-testid={field?.path?.toString()}
      value={value ?? ''}
      onChange={event => onChange?.(event)}
      onFocus={event => onFocus?.(event)}
      onBlur={event => onBlur?.(event)}
    />
  )
}
Input.displayName = 'Input'

export function Decorator(props: { label?: ReactNode; children?: ReactNode }) {
  return (
    <div className="decorator">
      {props.label}
      {props.children}
    </div>
  )
}
Decorator.displayName = 'Decorator'

export function Container(props: { children?: ReactNode }) {
  return <div className="container">{props.children}</div>
}
Container.displayName = 'Container'

export function mountWithForm(form: Form, ui: ReactNode): RenderResult {
  return render(<FormProvider form={form}>{ui}</FormProvider>)
}
