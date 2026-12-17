import { lazyMerge } from '@formvk/shared'
import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'

/**
 * 上下文读取 hook 的统一签名：
 * - 不传参数返回完整状态；
 * - 传 selector / key 读取派生值；
 * - 第二个参数传 true 时按安全模式读取：上下文缺失返回 undefined，而不是抛错；
 * - 泛型 S 可把读取结果收窄为 State 的子类型。
 */
export interface ContextHook<State> {
  <S extends State>(): S
  <S extends State>(safe: true): S | undefined
  <S extends State, T = unknown>(selector: (state: S) => T): T
  <S extends State, T = unknown>(selector: (state: S) => T, safe: true): T | undefined
  <S extends State, Key extends keyof S>(key: Key): S[Key]
  <S extends State, Key extends keyof S>(key: Key, safe: true): S[Key] | undefined
}

export interface IContextProviderProps<State> {
  value?: State
  children?: ReactNode
}

export type ContextProvider<State> = (props: IContextProviderProps<State>) => ReactNode

function readState<State, Target>(state: State, target: Target) {
  if (target === undefined) return state
  if (typeof target === 'function') return (target as (state: State) => unknown)(state)
  return (state as Record<PropertyKey, unknown>)[target as PropertyKey]
}

/**
 * deep 模式下与外层上下文惰性合并：内层同名键优先，读取时才访问内外层对象，保持响应式读取可被追踪。
 * value 为 undefined 视为显式重置，不继承外层，保留 Provider 的隔离语义。
 */
function mergeState<State>(parent: State | undefined, value: State | undefined): State | undefined {
  if (value === undefined) return undefined
  if (parent === undefined) return value
  return lazyMerge(parent as object, value as object) as State
}

/**
 * 创建一个 Provider + useXxx 的组合，Provider 负责注入状态，useXxx 按 ContextHook 签名读取：
 *
 * ```ts
 * const [FooProvider, useFoo] = createContextHook<Foo>('Foo')
 * ```
 *
 * 非安全模式在 Provider 缺失时抛错，避免把未注入状态误当作合法空值向下游传递；
 * 确实可能脱离 Provider 使用时，显式传 `true` 读取。
 *
 * @param name Provider 显示名与错误信息中使用的名称
 * @param deep 为 true 时 Provider 与外层同上下文的值惰性合并（内层同名键优先），否则整体替换
 */
/*#__NO_SIDE_EFFECTS__*/
export function createContextHook<State>(
  name: string,
  deep?: boolean
): readonly [ContextProvider<State>, ContextHook<State>] {
  const Context = createContext<State | undefined>(undefined)

  function Provider(props: IContextProviderProps<State>) {
    const parent = useContext(Context)
    const value = useMemo(() => (deep ? mergeState(parent, props.value) : props.value), [deep, parent, props.value])

    return <Context.Provider value={value}>{props.children}</Context.Provider>
  }
  Provider.displayName = `${name}Provider`

  function useContextValue(...args: [target?: unknown, safe?: true]) {
    const state = useContext(Context)
    // safe 既可能作为唯一参数（useXxx(true)），也可能跟在 selector / key 之后
    const [first, second] = args
    const safe = first === true || second === true
    const target = first === true ? undefined : first

    if (state === undefined) {
      if (safe) return undefined
      throw new Error(
        `[formvk] ${name} context is not available. Wrap the component with ${name}Provider, ` +
          `or read safely by passing true as the second argument.`
      )
    }

    return readState(state, target)
  }

  return [Provider, useContextValue as ContextHook<State>] as const
}
