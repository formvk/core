import './style.less'
import { observer } from '@formvk/react'
import * as Dialog from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'

export interface DialogPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children?: ReactNode
}

export const DialogPanel = observer<DialogPanelProps>(props => {
  const { open, onOpenChange, title, children } = props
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
})
