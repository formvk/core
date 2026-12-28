import './style.less'
import { observer } from '@formvk/react'
import * as Check from '@radix-ui/react-checkbox'
import type { ButtonHTMLAttributes } from 'react'

import { useControl } from '../control'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'onChange'> & {
  value?: boolean
  readOnly?: boolean
  onChange?: (value: boolean) => void
}
export const Checkbox = observer(function BooleanControl({ value, onChange, readOnly, children, ...props }: Props) {
  const { pretty, attrs } = useControl()
  if (pretty)
    return (
      <span data-formvk="react" data-slot="preview">
        {value ? '是' : '否'}
      </span>
    )
  const shared = {
    ...props,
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
