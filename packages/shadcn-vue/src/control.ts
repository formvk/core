import { useField, type Field } from '@formvk/vue'
import { inject, type ComputedRef, type InjectionKey, type AriaAttributes } from 'vue'

export const itemKey: InjectionKey<ComputedRef<AriaAttributes & { id: string }>> = Symbol('FormItem')
export function useControl() {
  return { field: useField<Field>(true), attrs: inject(itemKey, undefined) }
}
