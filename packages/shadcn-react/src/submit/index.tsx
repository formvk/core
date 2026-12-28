import './style.less'
import { observer, useForm } from '@formvk/react'
import type { ButtonHTMLAttributes } from 'react'

import { Button } from '../button'
export const Submit = observer(function Submit(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const form = useForm()
  return (
    <Button {...props} type="submit" disabled={props.disabled || form.submitting}>
      {props.children ?? '提交'}
    </Button>
  )
})
