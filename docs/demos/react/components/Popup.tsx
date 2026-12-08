import type { Form } from '@formvk/core'
import type { PopupModel } from '@formvk/models'
import { createSchemaOptions, FormProvider, type ISchema, SchemaField } from '@formvk/react'
import { observer } from '@formvk/reactive-react'

import { ArrayItems, components, FormItem } from './index'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog'

import './dr-popup.css'

const { OptionsProvider } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { ArrayItems },
  defaultDecorator: 'FormItem',
})

/**
 * 弹窗渲染实际依赖的最小结构：只含响应式可见态、form 与提交/关闭方法，
 * 不含 open/submit 这类带 IValues 逆变的成员，因此任意具体 PopupModel<IValues> 都可结构化赋值。
 */
interface PopupLike {
  readonly visible: boolean
  readonly form: Form
  onSubmit(): Promise<boolean | void>
  close(): void
}

interface PopupViewProps {
  model: PopupLike
  schema: ISchema
  title?: string
  okText?: string
  cancelText?: string
}

// 响应式读取（visible/form）放在 observer 内层，保证可见态变化时组件重渲染
const PopupView = observer(({ model, schema, title, okText = '保存', cancelText = '取消' }: PopupViewProps) => {
  async function onSubmit() {
    try {
      await model.onSubmit()
    } catch {
      // Validation errors are rendered by the fields, keep the popup open
    }
  }

  return (
    <OptionsProvider>
      <Dialog open={model.visible} onOpenChange={open => (!open ? model.close() : undefined)}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle className={title ? undefined : 'sr-only'}>{title ?? '表单'}</DialogTitle>
            <DialogDescription className="sr-only">{title ?? '表单'}</DialogDescription>
          </DialogHeader>
          <div className="dr-popup">
            <FormProvider form={model.form}>
              <SchemaField schema={schema} />
            </FormProvider>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => model.close()}>
              {cancelText}
            </Button>
            <Button type="button" onClick={onSubmit}>
              {okText}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OptionsProvider>
  )
})

PopupView.displayName = 'PopupView'

export interface PopupProps<IValues extends object> {
  model: PopupModel<IValues>
  schema: ISchema
  title?: string
  okText?: string
  cancelText?: string
}

// 泛型外壳保留调用方具体表单值类型；model 向内层只按 PopupLike 结构传递，无需 any 或断言
export function Popup<IValues extends object>(props: PopupProps<IValues>) {
  return <PopupView {...props} />
}

Popup.displayName = 'Popup'
