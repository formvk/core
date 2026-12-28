import './style.less'
import { connect, mapReadPretty, observer } from '@formvk/react'
import type { InputHTMLAttributes } from 'react'

import { useControl } from '../control'
import { PreviewText } from '../preview'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value?: string | number
  onChange?: (value: string | number | undefined) => void
}

const InternalInput = observer<InputProps>(props => {
  const { value, onChange, ...rest } = props
  const { attrs } = useControl()
  return (
    <input
      {...rest}
      {...attrs}
      data-formvk="react"
      data-slot="control"
      value={value ?? ''}
      onChange={event => {
        const el = event.currentTarget
        onChange?.(el.type === 'number' ? (el.value === '' ? undefined : el.valueAsNumber) : el.value)
      }}
    />
  )
})

export const Input = connect(InternalInput, mapReadPretty(PreviewText))
