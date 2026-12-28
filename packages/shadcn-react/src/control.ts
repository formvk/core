import { useField, type Field } from '@formvk/react'
import { createContext, useContext } from 'react'
import type { AriaAttributes } from 'react'

export const ItemContext = createContext<AriaAttributes & { id?: string }>({})
export function useControl() {
  return { field: useField<Field>(true), attrs: useContext(ItemContext) }
}
