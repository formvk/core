import { computed, defineComponent, inject, provide, toRef } from 'vue'
import type { ComputedRef, DefineComponent, InjectionKey, PropType, Ref } from 'vue'

/**
 * 上下文读取 hook 的统一签名（Vue 版返回 ComputedRef，保持响应式）：
 * - 不传参数返回完整状态；
 * - 传 selector / key 读取派生值；
 * - 第二个参数传 true 时按安全模式读取：上下文缺失返回 undefined，而不是抛错；
 * - 泛型 S 可把读取结果收窄为 State 的子类型。
 */
export interface GetterHook<State> {
  <S extends State>(): ComputedRef<S>
  <S extends State>(safe: true): ComputedRef<S | undefined>
  <S extends State, T = unknown>(selector: (state: S) => T): ComputedRef<T>
  <S extends State, T = unknown>(selector: (state: S) => T, safe: true): ComputedRef<T | undefined>
  <S extends State, Key extends keyof S>(key: Key): ComputedRef<S[Key]>
  <S extends State, Key extends keyof S>(key: Key, safe: true): ComputedRef<S[Key] | undefined>
}

export interface IGetterProviderProps<State> {
  value?: State
  /** JSX 子节点在运行时由 jsx-runtime 转为默认插槽，这里仅用于 JSX 类型校验 */
  children?: unknown
}

export type GetterProvider<State> = DefineComponent<{
  value: {
    type: PropType<State | undefined>
    default: undefined
  }
  children: {
    type: PropType<unknown>
  }
}>

function readState<State, Target>(state: State, target: Target) {
  if (target === undefined) return state
  if (typeof target === 'function') return (target as (state: State) => unknown)(state)
  return (state as Record<PropertyKey, unknown>)[target as PropertyKey]
}

/**
 * 创建一个 Provider + useXxx 的组合，Provider 负责注入状态，useXxx 按 GetterHook 签名读取：
 *
 * ```ts
 * const [FooProvider, useFoo] = createGetterHook<Foo>('Foo')
 * ```
 *
 * 非安全模式在 Provider 缺失时抛错，避免把未注入状态误当作合法空值向下游传递；
 * 确实可能脱离 Provider 使用时，显式传 `true` 读取。
 */
export function createGetterHook<State>(name: string): readonly [GetterProvider<State>, GetterHook<State>] {
  const key: InjectionKey<Ref<State | undefined>> = Symbol(name)

  const Provider = defineComponent({
    name: `${name}Provider`,
    props: {
      // type: null 跳过运行时类型校验，让工厂可以承载任意 State
      value: {
        type: null as unknown as PropType<State | undefined>,
        default: undefined,
      },
    },
    setup(props, { slots }) {
      provide(key, toRef(props, 'value'))
      return () => slots.default?.()
    },
  })

  function useGetter(...args: [target?: unknown, safe?: true]) {
    const stateRef = inject(key, undefined)
    // safe 既可能作为唯一参数（useXxx(true)），也可能跟在 selector / key 之后
    const [first, second] = args
    const safe = first === true || second === true
    const target = first === true ? undefined : first

    return computed(() => {
      const state = stateRef?.value
      if (state === undefined) {
        if (safe) return undefined
        throw new Error(
          `[formvk] ${name} context is not available. Wrap the component with ${name}Provider, ` +
            `or read safely by passing true as the second argument.`
        )
      }

      return readState(state, target)
    })
  }

  return [Provider as unknown as GetterProvider<State>, useGetter as GetterHook<State>] as const
}
