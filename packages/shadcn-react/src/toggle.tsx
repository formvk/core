import { observer } from '@formvk/react'
import * as Check from '@radix-ui/react-checkbox'
import * as Toggle from '@radix-ui/react-switch'
import type { ButtonHTMLAttributes } from 'react'

import { useControl } from './control'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'onChange'> & {
  value?: boolean
  readOnly?: boolean
  onChange?: (value: boolean) => void
}
function createToggle(switchMode: boolean) {
  return observer(function BooleanControl({ value, onChange, readOnly, children, ...props }: Props) {
    const { pretty, attrs } = useControl()
    if (pretty)
      return (
        <span data-formvk="" data-slot="preview">
          {value ? '是' : '否'}
        </span>
      )
    const shared = {
      ...props,
      ...attrs,
      'data-formvk': '',
      'data-slot': 'control',
      'aria-readonly': readOnly,
      checked: !!value,
      onCheckedChange: (next: boolean | 'indeterminate') => {
        if (!readOnly) onChange?.(next === true)
      },
    }
    return switchMode ? (
      <Toggle.Root {...shared}>
        {children ?? (
          <Toggle.Thumb data-formvk="" data-slot="thumb">
            {value ? '●' : '○'}
          </Toggle.Thumb>
        )}
      </Toggle.Root>
    ) : (
      <Check.Root {...shared}>
        {children ?? (
          <Check.Indicator data-formvk="" data-slot="indicator">
            ✓
          </Check.Indicator>
        )}
      </Check.Root>
    )
  })
}
export const Switch = createToggle(true)
export const Checkbox = createToggle(false)
