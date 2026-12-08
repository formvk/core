import { useField, observer, type Field } from '@formvk/react'

export const NamePreview = observer(() => {
  const field = useField<Field>()
  return <span>{field?.value as string}</span>
})
