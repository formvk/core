import type { Form, ISchema } from '@formvk/react'
export interface SearchProps {
  model: { form: Form; onSearch(): Promise<unknown>; resetSearch(): Promise<unknown> }
  schema: ISchema
  searchText?: string
  resetText?: string
}
export interface PopupProps {
  model: { form: Form; readonly visible: boolean; onSubmit(): Promise<unknown>; close(): void }
  schema: ISchema
  title?: string
  okText?: string
  cancelText?: string
}
