import { useEffect, useLayoutEffect } from 'react'

// SSR 下没有 layout 阶段，退回 useEffect 避免 React 的 SSR 告警
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect
