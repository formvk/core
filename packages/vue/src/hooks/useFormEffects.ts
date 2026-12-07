import type { Form } from '@formvk/core'
import { uid } from '@formvk/shared'
import { onBeforeUnmount, watchEffect } from 'vue'

import { useForm } from './useForm'

export function useFormEffects(effects?: (form: Form) => void): void {
  const form = useForm(true)

  const stop = watchEffect(onCleanup => {
    const currentForm = form.value
    if (!currentForm) return
    const id = uid()
    currentForm.addEffects(id, effects)

    onCleanup(() => {
      // 捕获注册时的 form，避免 form 替换后清理到了新实例上
      currentForm.removeEffects(id)
    })
  })

  onBeforeUnmount(() => stop())
}
