import './style.less'
import { DialogRoot, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogClose } from 'reka-ui'
import { defineComponent } from 'vue'

export const DialogPanel = defineComponent({
  name: 'FormvkDialogPanel',
  props: { open: Boolean, title: { type: String, required: true } },
  emits: ['update:open'],
  setup(props, { emit, slots }) {
    return () => (
      <DialogRoot open={props.open} onUpdate:open={(open: boolean) => emit('update:open', open)}>
        <DialogPortal>
          <DialogOverlay data-formvk="vue" data-slot="dialog-overlay" />
          <DialogContent aria-describedby={undefined} data-formvk="vue" data-slot="dialog-content">
            <DialogTitle data-slot="dialog-title">{props.title}</DialogTitle>
            <DialogClose data-slot="dialog-close" aria-label="关闭">
              ×
            </DialogClose>
            {slots.default?.()}
          </DialogContent>
        </DialogPortal>
      </DialogRoot>
    )
  },
})
