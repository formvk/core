import './style.less'
import { connect, mapReadPretty, observer } from '@formvk/react'
import type { TextareaHTMLAttributes } from 'react'

import { useControl } from '../control'
import { PreviewText } from '../preview'

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> {
  value?: string
  onChange?: (value: string) => void
}

const InternalTextarea = observer<TextareaProps>(props => {
  const { value, onChange, ...rest } = props
  const { attrs } = useControl()
  return (
    <textarea
      {...rest}
      {...attrs}
      data-formvk="react"
      data-slot="control"
      value={value ?? ''}
      onChange={event => onChange?.(event.currentTarget.value)}
    />
  )
})

export const Textarea = connect(InternalTextarea, mapReadPretty(PreviewText))
