import type { Form } from '@formvk/core'
import { untracked } from '@formvk/reactive'
import { uid } from '@formvk/shared'
import { isRef, onBeforeUnmount, watchEffect } from 'vue'
import type { Ref } from 'vue'

import { useForm } from './useForm'

type FormEffects = (form: Form) => void

export function useFormEffects(effects?: FormEffects | Ref<FormEffects | undefined>): void {
  const form = useForm(true)

  const stop = watchEffect(onCleanup => {
    const currentForm = form.value
    if (!currentForm) return
    // 传入 Ref 时读取 value 会建立依赖：Ref 变化后重新注册并立即执行新的 effects；
    // 普通函数（含内联箭头函数）不是响应式值，只在挂载期注册一次
    const currentEffects = isRef(effects) ? effects.value : effects
    const id = uid()
    // effects 在注册时会同步执行，其中的响应式读取属于用户逻辑；
    // 若进入 watchEffect 依赖，字段创建或值变化都会重跑工厂并重复注册
    untracked(() => {
      currentForm.addEffects(id, currentEffects)
    })

    onCleanup(() => {
      // 捕获注册时的 form，避免 form 替换后清理到了新实例上
      currentForm.removeEffects(id)
    })
  })

  onBeforeUnmount(() => stop())
}
