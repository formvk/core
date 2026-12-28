import './style.less'
import { observer } from '@formvk/react'
import type { TextareaHTMLAttributes } from 'react'

import { useControl } from '../control'

type TextValue = { value?: string; onChange?: (value: string) => void }
export const Textarea = observer(function Textarea({
  value,
  onChange,
  ...props
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> & TextValue) {
  const { pretty, attrs } = useControl()
  return pretty ? (
    <span data-formvk="react" data-slot="preview">
      {value}
    </span>
  ) : (
    <textarea
      {...props}
      {...attrs}
      data-formvk="react"
      data-slot="control"
      value={value ?? ''}
      onChange={e => onChange?.(e.currentTarget.value)}
    />
  )
})
