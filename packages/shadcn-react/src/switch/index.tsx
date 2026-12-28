import './style.less'
import { connect, mapReadPretty, observer } from '@formvk/react'
import * as Toggle from '@radix-ui/react-switch'
import type { ButtonHTMLAttributes } from 'react'

import { useControl } from '../control'
import { PreviewText, type PreviewTextProps } from '../preview'

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'onChange'> {
  value?: boolean
  readOnly?: boolean
  onChange?: (value: boolean) => void
}

const InternalSwitch = observer<SwitchProps>(props => {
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
    <Toggle.Root {...shared}>
      {children ?? (
        <Toggle.Thumb data-formvk="react" data-slot="thumb">
          {value ? '●' : '○'}
        </Toggle.Thumb>
      )}
    </Toggle.Root>
  )
})

const PreviewBoolean = observer<PreviewTextProps>(props => (
  <PreviewText {...props} format={next => (next ? '是' : '否')} />
))

export const Switch = connect(InternalSwitch, mapReadPretty(PreviewBoolean))
