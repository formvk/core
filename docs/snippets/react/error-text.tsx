import { useField, observer, type Field } from '@formvk/react'

export const ErrorText = observer(() => {
  const field = useField<Field>()
  return field?.selfErrors?.length ? <span className="error">{field.selfErrors[0]}</span> : null
})
