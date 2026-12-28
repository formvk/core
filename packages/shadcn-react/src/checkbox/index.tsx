import './style.less'
import { connect, mapReadPretty, observer } from '@formvk/react'
import * as Check from '@radix-ui/react-checkbox'
import type { ButtonHTMLAttributes } from 'react'

import { useControl } from '../control'
import { PreviewText, type PreviewTextProps } from '../preview'

export interface CheckboxProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'onChange'> {
  value?: boolean
  readOnly?: boolean
  onChange?: (value: boolean) => void
}

const InternalCheckbox = observer<CheckboxProps>(props => {
  const { value, onChange, readOnly, children, ...rest } = props
  const { attrs } = useControl()
  const shared = {
    ...rest,
    ...attrs,
    'data-formvk': 'react',
    'data-slot': 'control',
    'aria-readonly': readOnly,
    checked: !!value,
    onCheckedChange: (next: boolean | 'indeterminate') => {
      if (!readOnly) onChange?.(next === true)
    },
  }
  return (
    <Check.Root {...shared}>
      {children ?? (
        <Check.Indicator data-formvk="react" data-slot="indicator">
          ✓
        </Check.Indicator>
      )}
    </Check.Root>
  )
})

const PreviewBoolean = observer<PreviewTextProps>(props => (
  <PreviewText {...props} format={next => (next ? '是' : '否')} />
))

export const Checkbox = connect(InternalCheckbox, mapReadPretty(PreviewBoolean))
