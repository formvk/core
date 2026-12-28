import { useField, type Field } from '@formvk/react'
import { createContext, useContext } from 'react'
import type { AriaAttributes } from 'react'

export const ItemContext = createContext<AriaAttributes & { id?: string }>({})
export function useControl() {
  const field = useField<Field>(true)
  return { field, pretty: field?.pattern === 'readPretty', attrs: useContext(ItemContext) }
}
