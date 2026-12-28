import './style.less'
import { observer } from '@formvk/react'
import type { ButtonHTMLAttributes } from 'react'

import { Button } from '../button'

export type ResetProps = ButtonHTMLAttributes<HTMLButtonElement>

export const Reset = observer<ResetProps>(props => (
  <Button {...props} variant="outline" type="reset">
    {props.children ?? '重置'}
  </Button>
))
