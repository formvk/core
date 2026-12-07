import { createFragment } from '@formvk/schema'

// #region maps
interface FieldComponents {
  Input: (props: { placeholder?: string }) => unknown
}
interface VoidComponents {
  Card: (props: { title?: string }) => unknown
}
interface ArrayComponents {
  ArrayItems: (props: { maxItems?: number }) => unknown
}
// #endregion

// #region creators
const f = createFragment<FieldComponents, VoidComponents, ArrayComponents>({
  arrayComponentNames: ['ArrayItems'],
})

f.Input({ componentProps: { placeholder: 'Name' } })
// equivalent to f.Field({ component: 'Input', componentProps: { placeholder: 'Name' } })

f.ArrayItems(f.Field())
// type: 'array' with component: 'ArrayItems'
// #endregion
