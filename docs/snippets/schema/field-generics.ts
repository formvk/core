import { createFragment } from '@formvk/schema'

interface MyFieldComponents {
  Input: (props: { placeholder?: string }) => unknown
}
interface MyVoidComponents {
  FormLayout: (props: Record<string, never>) => unknown
}
type MyArrayComponents = {}

interface MyScope {
  $moment: (value: string) => string
}

const f = createFragment<MyFieldComponents, MyVoidComponents, MyArrayComponents, MyScope>()

f.Object<{ name: string; age: number }>({
  name: f.Field({
    required: true,
    reactions: (field, scope) => {
      void field.value // string | undefined
      void scope.$record // { name: string; age: number } & { $lookup: any; $index: number }
      void scope.$moment // (value: string) => string
    },
  }),
  // No generic needed: the value type comes from the parent record
  age: f.Field({ required: true }),
  layout: f.FormLayout(),
})

// @ts-expect-error keys not declared on the parent record only accept void nodes
f.Object<{ name: string; age: number }>({ name: f.Field(), age: f.Field(), extra: f.Field() })
