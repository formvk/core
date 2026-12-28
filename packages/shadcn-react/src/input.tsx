import { observer } from '@formvk/react'
import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'

import { useControl } from './control'

type TextValue = { value?: string; onChange?: (value: string) => void }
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
    <span data-formvk="" data-slot="preview">
      {value}
    </span>
  ) : (
    <input
      {...props}
      {...attrs}
      data-formvk=""
      data-slot="control"
      value={value ?? ''}
      onChange={e => {
        const el = e.currentTarget
        onChange?.(el.type === 'number' ? (el.value === '' ? undefined : el.valueAsNumber) : el.value)
      }}
    />
  )
})
export const Textarea = observer(function Textarea({
  value,
  onChange,
  ...props
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> & TextValue) {
  const { pretty, attrs } = useControl()
  return pretty ? (
    <span data-formvk="" data-slot="preview">
      {value}
    </span>
  ) : (
    <textarea
      {...props}
      {...attrs}
      data-formvk=""
      data-slot="control"
      value={value ?? ''}
      onChange={e => onChange?.(e.currentTarget.value)}
    />
  )
})
