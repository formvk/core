import { useField, type Field } from '@formvk/vue'
import { computed, inject, type ComputedRef, type InjectionKey, type AriaAttributes } from 'vue'
export const itemKey: InjectionKey<ComputedRef<AriaAttributes & { id: string }>> = Symbol('FormItem')
export function useControl() {
  const field = useField<Field>(true)
  return { field, pretty: computed(() => field.value?.pattern === 'readPretty'), attrs: inject(itemKey, undefined) }
}
