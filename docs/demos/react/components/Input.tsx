import { observer } from '@formvk/react'
import type { ChangeEvent, FocusEvent } from 'react'

import { Input as InputPrimitive } from './ui/input'

export interface InputProps {
  value?: unknown
  type?: string
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  onChange?: (value: unknown) => void
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  /** 透传到原生 input，供 RowMemo 记录挂载时的数据 seed */
  'data-memo-seed'?: string
}

export const Input = observer((props: InputProps) => {
  const { value, type, placeholder, disabled, readOnly, onChange, onFocus, onBlur, ...rest } = props

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value
    onChange?.(type === 'number' ? (raw === '' ? undefined : Number(raw)) : raw)
  }

  // 原生 input 只接受字符串：仅转换可安全展示的原始类型，其余回退为空串
  const text =
    typeof value === 'string' ? value : typeof value === 'number' || typeof value === 'boolean' ? String(value) : ''

  return (
    <InputPrimitive
      {...rest}
      className="dr-input"
      type={type ?? 'text'}
      value={text}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      onChange={handleChange}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  )
})

Input.displayName = 'Input'
