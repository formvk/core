import type { Field } from '@formvk/core'
import { useField } from '@formvk/react'
import { observer } from '@formvk/reactive-react'
import type { FocusEvent } from 'react'

import { Select as SelectPrimitive, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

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
  onFocus?: (event: FocusEvent<HTMLElement>) => void
  onBlur?: (event: FocusEvent<HTMLElement>) => void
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
  const { value, options, placeholder, disabled, readOnly, onChange, onFocus, onBlur } = props

  const resolvedOptions = options?.length ? options : normalize(field?.dataSource)
  // Radix Select 的 value 必须是字符串，这里用下标做稳定映射，选项值保持原类型
  const selectedIndex = resolvedOptions.findIndex(option => String(option.value) === String(value))

  function handleChange(next: string) {
    onChange?.(resolvedOptions[Number(next)]?.value)
  }

  return (
    <SelectPrimitive
      value={selectedIndex >= 0 ? String(selectedIndex) : undefined}
      disabled={disabled || readOnly}
      onValueChange={handleChange}
    >
      <SelectTrigger className="dr-select" onFocus={onFocus} onBlur={onBlur}>
        <SelectValue placeholder={placeholder ?? '请选择'} />
      </SelectTrigger>
      <SelectContent>
        {resolvedOptions.map((option, index) => (
          <SelectItem key={`${String(option.value)}-${index}`} value={String(index)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </SelectPrimitive>
  )
})

Select.displayName = 'Select'
