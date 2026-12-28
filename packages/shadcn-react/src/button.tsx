import type { ButtonHTMLAttributes } from 'react'

export function Button({
  variant = 'default',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'outline' | 'danger' }) {
  return <button {...props} type={type} data-formvk="" data-slot="button" data-variant={variant} />
}
