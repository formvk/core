import type { Form } from '@formvk/core'
import { untracked } from '@formvk/reactive'
import { uid } from '@formvk/shared'
import { onBeforeUnmount, watchEffect } from 'vue'

import { useForm } from './useForm'

export function useFormEffects(effects?: (form: Form) => void): void {
  const form = useForm(true)

  const stop = watchEffect(onCleanup => {
    const currentForm = form.value
    if (!currentForm) return
    const id = uid()
    // effects 在注册时会同步执行，其中的响应式读取属于用户逻辑；
    // 若进入 watchEffect 依赖，字段创建或值变化都会重跑工厂并重复注册
    untracked(() => {
      currentForm.addEffects(id, effects)
    })

    onCleanup(() => {
      // 捕获注册时的 form，避免 form 替换后清理到了新实例上
      currentForm.removeEffects(id)
    })
  })

  onBeforeUnmount(() => stop())
}
