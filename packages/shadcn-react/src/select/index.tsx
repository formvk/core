import './style.less'
import { observer } from '@formvk/react'
import * as Primitive from '@radix-ui/react-select'
import { useRef, useState, type ButtonHTMLAttributes } from 'react'

import { useControl } from '../control'
import { encode, normalize, type Option, type OptionValue } from '../options'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> & {
  value?: OptionValue
  options?: Option[]
  placeholder?: string
  readOnly?: boolean
  onChange?: (value: OptionValue | undefined) => void
  container?: HTMLElement
  clearLabel?: string
}
export const Select = observer(function Select({
  value,
  options,
  placeholder,
  onChange,
  readOnly,
  disabled,
  container,
  clearLabel,
  onBlur,
  ...props
}: Props) {
  const { field, pretty, attrs } = useControl()
  const open = useRef(false)
  const [expanded, setExpanded] = useState(false)
  const items = normalize(options ?? field?.dataSource)
  const selected = items.find(item => item.value === value)
  if (pretty)
    return (
      <span data-formvk="react" data-slot="preview">
        {selected?.label ?? String(value ?? '')}
      </span>
    )
  return (
    <Primitive.Root
      value={encode(selected?.value)}
      disabled={disabled}
      open={!readOnly && !disabled && expanded}
      onOpenChange={next => {
        open.current = next && !readOnly && !disabled
        setExpanded(open.current)
      }}
      onValueChange={key => {
        const item = items.find(option => encode(option.value) === key)
        if (item && !readOnly && !disabled) onChange?.(item.value)
      }}
    >
      <Primitive.Trigger
        {...props}
        {...attrs}
        disabled={disabled}
        data-formvk="react"
        data-slot="control"
        aria-readonly={readOnly}
        onBlur={e => {
          if (!open.current || readOnly || disabled) onBlur?.(e)
        }}
      >
        <Primitive.Value placeholder={placeholder}>{selected?.label}</Primitive.Value>
      </Primitive.Trigger>
      <Primitive.Portal container={container}>
        <Primitive.Content data-formvk="react" data-slot="select-content" position="popper">
          <Primitive.Viewport>
            {items.map(item => (
              <Primitive.Item
                key={encode(item.value)}
                value={encode(item.value)}
                disabled={item.disabled}
                data-formvk="react"
                data-slot="option"
              >
                <Primitive.ItemText>{item.label}</Primitive.ItemText>
              </Primitive.Item>
            ))}
          </Primitive.Viewport>
        </Primitive.Content>
      </Primitive.Portal>
      {clearLabel && (
        <button
          type="button"
          data-formvk="react"
          data-slot="clear"
          disabled={disabled || readOnly}
          onClick={() => onChange?.(undefined)}
        >
          {clearLabel}
        </button>
      )}
    </Primitive.Root>
  )
})
