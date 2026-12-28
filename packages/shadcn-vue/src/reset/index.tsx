import './style.less'
import { defineComponent } from 'vue'

import { Button } from '../button'

export type ResetProps = Record<string, never>

export const Reset = defineComponent({
  name: 'Reset',
  setup(_, { slots }) {
    return () => (
      <Button variant="outline" type="reset">
        {slots.default?.() ?? '重置'}
      </Button>
    )
  },
})
