import './style.less'
import { observer } from '@formvk/react'
import type { InputHTMLAttributes } from 'react'

import { useControl } from '../control'

export const Input = observer(function Input({
  value,
  onChange,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value?: string | number
  onChange?: (value: string | number | undefined) => void
}) {
  const { pretty, attrs } = useControl()
  return pretty ? (
    <span data-formvk="react" data-slot="preview">
      {value}
    </span>
  ) : (
    <input
      {...props}
      {...attrs}
      data-formvk="react"
      data-slot="control"
      value={value ?? ''}
      onChange={e => {
        const el = e.currentTarget
        onChange?.(el.type === 'number' ? (el.value === '' ? undefined : el.valueAsNumber) : el.value)
      }}
    />
  )
})
