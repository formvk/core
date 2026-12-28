import './style.less'
import * as Dialog from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'

export function DialogPanel({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children?: ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay data-formvk="react" data-slot="dialog-overlay" />
        <Dialog.Content aria-describedby={undefined} data-formvk="react" data-slot="dialog-content">
          <Dialog.Title data-slot="dialog-title">{title}</Dialog.Title>
          <Dialog.Close data-slot="dialog-close" aria-label="关闭">
            ×
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
