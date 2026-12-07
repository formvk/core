import type { Field } from '@formvk/core'
import { useField } from '@formvk/react'
import { observer } from '@formvk/reactive-react'
import type { ChangeEvent, FocusEvent } from 'react'

export interface SelectOption {
  label: string
  value: unknown
}

export interface SelectProps {
  value?: unknown
  options?: SelectOption[]
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  onChange?: (value: unknown) => void
  onFocus?: (event: FocusEvent<HTMLSelectElement>) => void
  onBlur?: (event: FocusEvent<HTMLSelectElement>) => void
}

function toLabel(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function normalize(source: unknown): SelectOption[] {
  if (!Array.isArray(source)) return []
  return source.map(item => {
    if (item && typeof item === 'object') {
      const option = item as Record<string, unknown>
      return {
        label: toLabel(option.label ?? option.title ?? option.value ?? option.key),
        value: option.value ?? option.key,
      }
    }
    return { label: String(item), value: item }
  })
}

export const Select = observer((props: SelectProps) => {
  const field = useField<Field>()
  const { value, options, placeholder, disabled, onChange, onFocus, onBlur, ...rest } = props

  const resolvedOptions = options?.length ? options : normalize(field?.dataSource)

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    onChange?.(event.target.value)
  }

  return (
    <select
      {...rest}
      className="dr-select"
      value={(value as string) ?? ''}
      disabled={disabled}
      onChange={handleChange}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <option value="" disabled>
        {placeholder ?? '请选择'}
      </option>
      {resolvedOptions.map(option => (
        <option key={String(option.value)} value={option.value as string}>
          {option.label}
        </option>
      ))}
    </select>
  )
})

Select.displayName = 'Select'
