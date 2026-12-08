import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

import { cn } from './utils'

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-transparent text-sm font-normal whitespace-nowrap transition-[color,background-color,border-color,box-shadow] outline-none focus-visible:shadow-[0_0_0_2px_rgba(5,145,255,0.1)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-[#d9d9d9] disabled:bg-black/[0.04] disabled:text-black/25 dark:focus-visible:shadow-[0_0_0_2px_rgba(22,119,255,0.2)] dark:disabled:border-[#424242] dark:disabled:bg-white/[0.08] dark:disabled:text-white/25 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'border-[#1677ff] bg-[#1677ff] text-white hover:border-[#4096ff] hover:bg-[#4096ff] active:border-[#0958d9] active:bg-[#0958d9]',
        destructive:
          'border-[#ff4d4f] bg-[#ff4d4f] text-white hover:border-[#ff7875] hover:bg-[#ff7875] active:border-[#d9363e] active:bg-[#d9363e]',
        outline:
          'border-input bg-background text-foreground hover:border-[#4096ff] hover:text-[#4096ff] active:border-[#0958d9] active:text-[#0958d9] dark:bg-transparent',
        secondary:
          'border-input bg-secondary text-secondary-foreground hover:border-[#4096ff] hover:text-[#4096ff] active:border-[#0958d9] active:text-[#0958d9] dark:bg-transparent',
        ghost: 'text-foreground hover:bg-black/[0.06] dark:hover:bg-white/[0.08]',
        link: 'text-[#1677ff] hover:text-[#4096ff] active:text-[#0958d9]',
      },
      size: {
        default: 'h-8 px-[15px]',
        sm: 'h-6 px-2',
        lg: 'h-10 px-[15px] text-base',
        icon: 'size-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp data-slot="button" data-demo-ui className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
}
