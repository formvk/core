import type { Form, IFormProps } from '@formvk/core'
import { createForm as createCoreForm } from '@formvk/core'
import { markRaw } from 'vue'

// oxlint-disable-next-line typescript/no-explicit-any -- 默认泛型与 core createForm 保持一致（Form<any>），收窄会破坏用户对 values 的任意读取
export function createForm<T extends object = any>(options?: IFormProps<T>): Form<T> {
  return markRaw(createCoreForm<T>(options)) as Form<T>
}
