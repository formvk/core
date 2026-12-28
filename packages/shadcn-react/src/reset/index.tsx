import './style.less'
import type { ButtonHTMLAttributes } from 'react'

import { Button } from '../button'
export function Reset(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button {...props} variant="outline" type="reset">
      {props.children ?? '重置'}
    </Button>
  )
}
