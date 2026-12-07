import type { IFormProps } from '@formvk/core'
import { createForm as createCoreForm } from '@formvk/core'

/**
 * React 侧表单工厂：core 的 Form 自身管理响应式状态，
 * React 不会自动代理普通对象，无需 Vue 侧的 markRaw 处理。
 */
// oxlint-disable-next-line typescript/no-explicit-any -- 默认泛型与 core createForm 保持一致（Form<any>），收窄会破坏用户对 values 的任意读取
export function createForm<T extends object = any>(options?: IFormProps<T>) {
  return createCoreForm<T>(options)
}
