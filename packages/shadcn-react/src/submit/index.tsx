import './style.less'
import { observer, useForm } from '@formvk/react'
import type { ButtonHTMLAttributes } from 'react'

import { Button } from '../button'

export type SubmitProps = ButtonHTMLAttributes<HTMLButtonElement>

export const Submit = observer<SubmitProps>(props => {
  const form = useForm()
  return (
    <Button {...props} type="submit" disabled={props.disabled || form.submitting}>
      {props.children ?? '提交'}
    </Button>
  )
})
