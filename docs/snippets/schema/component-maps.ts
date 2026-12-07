import { createFragment } from '@formvk/schema'

// Framework-agnostic component types: props are the first parameter of the function.
// 返回值用 unknown：fragment 只从首参提取 props，组件渲染产物跨框架无需在此约束
interface MyFieldComponents {
  Input: (props: { placeholder?: string; maxLength?: number }) => unknown
  NumberPicker: (props: { min?: number; max?: number }) => unknown
}
interface MyVoidComponents {
  Card: (props: { title?: string }) => unknown
}
interface MyArrayComponents {
  ArrayTable: (props: { columns?: string[] }) => unknown
}

// #region creators
const f = createFragment<MyFieldComponents, MyVoidComponents, MyArrayComponents>()

f.Field({ component: 'Input', componentProps: { placeholder: 'Name' } })
f.Input({ componentProps: { maxLength: 10 } })
f.Void({}, { component: 'Card' })
f.Array(f.Field(), { component: 'ArrayTable' })
// #endregion

// #region runtime-names
const f2 = createFragment<MyFieldComponents, MyVoidComponents, MyArrayComponents>({
  voidComponentNames: ['Card'],
  arrayComponentNames: ['ArrayTable'],
})

f2.Card({})
// #endregion
