import { observer, useForm } from '@formvk/react'
import { useRef, type ButtonHTMLAttributes, type FormHTMLAttributes } from 'react'

import { Button } from './button'

export function Form({
  onFinish,
  onFailed,
  ...props
}: Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'onReset'> & {
  onFinish?: (values: Record<string, unknown>) => Promise<unknown> | void
  onFailed?: (error: unknown) => void
}) {
  const form = useForm()
  const busy = useRef(false)
  return (
    <form
      {...props}
      noValidate
      data-formvk=""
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
}
export const Submit = observer(function Submit(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const form = useForm()
  return (
    <Button {...props} type="submit" disabled={props.disabled || form.submitting}>
      {props.children ?? '提交'}
    </Button>
  )
})
export function Reset(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button {...props} variant="outline" type="reset">
      {props.children ?? '重置'}
    </Button>
  )
}
