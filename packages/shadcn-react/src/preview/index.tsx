import './style.less'
import { observer, useField, type Field } from '@formvk/react'
import type { HTMLAttributes, ReactNode } from 'react'

import { normalize, type Option } from '../options'

export interface PreviewTextProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  value?: unknown
  options?: Option[]
  placeholder?: string
  format?: (value: unknown, field?: Field) => ReactNode
  children?: ReactNode
}

function displayValue(value: unknown, options: Option[]): string {
  if (Array.isArray(value)) return value.map(item => displayValue(item, options)).join(', ')
  if (value !== null && typeof value === 'object') return JSON.stringify(value)
  const option = options.find(item => item.value === value)
  return option ? option.label : String(value)
}

const spanAttributes = ['className', 'style', 'id', 'title', 'role', 'tabIndex', 'lang', 'dir']

function spanProps(attrs: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(attrs).filter(
      ([key]) => spanAttributes.includes(key) || key.startsWith('data-') || key.startsWith('aria-')
    )
  )
}

export const PreviewText = observer<PreviewTextProps>(props => {
  const { value, options, placeholder = '-', format, children, ...rest } = props
  const field = useField<Field>(true)
  const raw = value !== undefined ? value : field?.value
  const items = normalize(options ?? field?.dataSource)
  const formatted = format ? format(raw, field) : undefined
  const content =
    children ??
    (format
      ? (formatted ?? placeholder)
      : raw === undefined || raw === null || raw === ''
        ? placeholder
        : displayValue(raw, items))
  return (
    <span {...spanProps(rest as Record<string, unknown>)} data-formvk="react" data-slot="preview">
      {content}
    </span>
  )
})
