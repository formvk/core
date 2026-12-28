import './style.less'
import { observer } from '@formvk/react'
import * as Radio from '@radix-ui/react-radio-group'
import type { ComponentProps } from 'react'

import { useControl } from '../control'
import { encode, normalize, type Option, type OptionValue } from '../options'

export const RadioGroup = observer(function RadioGroup({
  value,
  options,
  readOnly,
  disabled,
  onChange,
  ...rest
}: Omit<ComponentProps<typeof Radio.Root>, 'value' | 'onChange' | 'onValueChange'> & {
  value?: OptionValue
  options?: Option[]
  readOnly?: boolean
  disabled?: boolean
  onChange?: (v: OptionValue) => void
}) {
  const { field, pretty, attrs } = useControl()
  const items = normalize(options ?? field?.dataSource)
  if (pretty)
    return (
      <span data-formvk="react" data-slot="preview">
        {items.find(i => i.value === value)?.label}
      </span>
    )
  return (
    <Radio.Root
      {...rest}
      {...attrs}
      tabIndex={-1}
      data-formvk="react"
      data-slot="control"
      aria-readonly={readOnly}
      disabled={disabled}
      value={encode(value)}
      onValueChange={key => {
        const option = items.find(i => encode(i.value) === key)
        if (option && !readOnly) onChange?.(option.value)
      }}
    >
      {items.map(i => (
        <Radio.Item
          key={encode(i.value)}
          value={encode(i.value)}
          disabled={i.disabled}
          data-formvk="react"
          data-slot="option"
        >
          <Radio.Indicator>●</Radio.Indicator>
          {i.label}
        </Radio.Item>
      ))}
    </Radio.Root>
  )
})
