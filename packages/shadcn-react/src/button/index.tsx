import './style.less'
import { observer } from '@formvk/react'
import type { ButtonHTMLAttributes } from 'react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'danger'
}

export const Button = observer<ButtonProps>(props => {
  const { variant = 'default', type = 'button', ...rest } = props
  return <button {...rest} type={type} data-formvk="react" data-slot="button" data-variant={variant} />
})
