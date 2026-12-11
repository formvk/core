import type { Form } from '@formvk/core'
import { uid } from '@formvk/shared'
import { useEffect, useLayoutEffect, useRef } from 'react'

import { useForm } from './useForm'

// SSR 下没有 layout 阶段，退回 useEffect 避免 React 的 SSR 告警
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export function useFormEffects(effects?: (form: Form) => void): void {
  const form = useForm(true)
  // effects 是挂载期工厂：用 ref 持有最新引用，
  // 内联箭头函数不再导致每次渲染都 removeEffects + addEffects
  const effectsRef = useRef(effects)
  effectsRef.current = effects

  // 字段在 useAttach 的 useEffect 中挂载，layout 阶段先注册才能收到首屏的 onFieldMount
  useIsomorphicLayoutEffect(() => {
    if (!form || !effectsRef.current) return
    const id = uid()
    form.addEffects(id, target => effectsRef.current?.(target))
    return () => {
      // 捕获注册时的 form，避免 form 替换后清理到了新实例上
      form.removeEffects(id)
    }
  }, [form])
}
