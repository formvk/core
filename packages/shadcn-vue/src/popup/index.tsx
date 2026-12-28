import './style.less'
import { FormProvider, SchemaField } from '@formvk/vue'
import { defineComponent } from 'vue'

import { Button } from '../button'
import { DialogPanel } from '../dialog'
import type { PopupProps } from '../model-types'

export type { PopupProps }

export const Popup = defineComponent(
  (props: PopupProps) => () => {
    const { model, schema, title, okText = '保存', cancelText = '取消' } = props
    async function onSubmit() {
      try {
        await model.onSubmit()
      } catch {
        // Validation errors are rendered by the fields, keep the popup open
      }
    }

    return (
      <DialogPanel
        title={title ?? '表单'}
        open={model.visible}
        onUpdate:open={open => (!open ? model.close() : undefined)}
      >
        <div data-formvk="vue" data-slot="popup-body">
          <FormProvider form={model.form}>
            <SchemaField schema={schema} />
          </FormProvider>
        </div>
        <footer data-formvk="vue" data-slot="actions">
          <Button type="button" variant="outline" onClick={() => model.close()}>
            {cancelText}
          </Button>
          <Button type="button" onClick={onSubmit}>
            {okText}
          </Button>
        </footer>
      </DialogPanel>
    )
  },
  { name: 'FormvkPopup', props: ['model', 'schema', 'title', 'okText', 'cancelText'] }
)
