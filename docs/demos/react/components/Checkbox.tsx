import { observer } from '@formvk/react'
import type { FocusEvent } from 'react'

import { Checkbox as CheckboxPrimitive } from './ui/checkbox'

import './dr-checkbox.css'

export interface CheckboxProps {
  value?: unknown
  disabled?: boolean
  readOnly?: boolean
  onChange?: (value: boolean) => void
  onFocus?: (event: FocusEvent<HTMLButtonElement>) => void
  onBlur?: (event: FocusEvent<HTMLButtonElement>) => void
}

export const Checkbox = observer((props: CheckboxProps) => {
  const { value, disabled, readOnly, onChange, onFocus, onBlur } = props

  return (
    <CheckboxPrimitive
      className="dr-checkbox"
      checked={!!value}
      disabled={disabled || readOnly}
      onCheckedChange={checked => onChange?.(checked === true)}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  )
})

Checkbox.displayName = 'Checkbox'
