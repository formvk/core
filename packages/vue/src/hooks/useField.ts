import type { GeneralField } from '@formvk/core'
import type { ComputedRef } from 'vue'

import { useField as useFieldBase } from '../shared/context'
import type { GetterHook } from '../shared/createGetterHook'

/** 保留 `useField<T>()` 的字段类型收窄能力，其余读取方式与 GetterHook 一致。 */
export interface FieldGetterHook extends GetterHook<GeneralField> {
  <T extends GeneralField = GeneralField>(): ComputedRef<T>
  <T extends GeneralField>(safe: true): ComputedRef<T | undefined>
}

export const useField = useFieldBase as FieldGetterHook
