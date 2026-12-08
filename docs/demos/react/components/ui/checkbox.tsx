import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { CheckIcon } from 'lucide-react'
import type { ComponentProps } from 'react'

import { cn } from './utils'

export function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      data-demo-ui
      className={cn(
        'peer size-4 shrink-0 rounded-[4px] border border-input bg-transparent shadow-none transition-[border-color,background-color,box-shadow] outline-none hover:border-[#4096ff] focus-visible:border-[#4096ff] focus-visible:shadow-[0_0_0_2px_rgba(5,145,255,0.1)] data-[state=checked]:border-[#1677ff] data-[state=checked]:bg-[#1677ff] data-[state=checked]:text-white disabled:cursor-not-allowed disabled:border-[#d9d9d9] disabled:bg-black/[0.04] disabled:opacity-100 dark:border-[#424242] dark:hover:border-[#4096ff] dark:focus-visible:border-[#4096ff] dark:focus-visible:shadow-[0_0_0_2px_rgba(22,119,255,0.2)] dark:data-[state=checked]:border-[#1677ff] dark:data-[state=checked]:bg-[#1677ff] dark:disabled:border-[#424242] dark:disabled:bg-white/[0.08]',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current transition-none"
      >
        <CheckIcon className="size-3 stroke-[3]" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}
