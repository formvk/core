import './style.less'
import { observer, useForm } from '@formvk/react'
import { useRef, type FormHTMLAttributes } from 'react'

export interface FormProps extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'onReset'> {
  onFinish?: (values: Record<string, unknown>) => Promise<unknown> | void
  onFailed?: (error: unknown) => void
}

export const Form = observer<FormProps>(props => {
  const { onFinish, onFailed, ...rest } = props
  const form = useForm()
  const busy = useRef(false)
  return (
    <form
      {...rest}
      noValidate
      data-formvk="react"
      data-slot="form"
      onSubmit={async event => {
        event.preventDefault()
        if (busy.current) return
        busy.current = true
        const el = event.currentTarget
        try {
          await form.submit(onFinish)
        } catch (error) {
          requestAnimationFrame(() => el.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')?.focus())
          onFailed?.(error)
        } finally {
          busy.current = false
        }
      }}
      onReset={event => {
        event.preventDefault()
        void form.reset()
      }}
    />
  )
})
