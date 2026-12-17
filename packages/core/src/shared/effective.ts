/* oxlint-disable typescript/no-explicit-any -- createEffectContext 的泛型默认值需保持 any：effect 上下文由调用方在运行时注入，未显式指定泛型时 consume 返回任意类型以兼容既有调用 */
import { isFn, isValid } from '@formvk/shared'

import type { Form } from '../models'
import { LifeCycle } from '../models'
import type { AnyFunction } from '../types'
import { isForm } from './checkers'
import { GlobalState } from './constants'

/*#__NO_SIDE_EFFECTS__*/
export function createEffectHook<Payload, Context, HookResult extends AnyFunction>(
  type: string,
  callback?: (payload: Payload, context: Context, ...ctxs: unknown[]) => HookResult
) {
  return (...args: Parameters<HookResult>) => {
    if (GlobalState.effectStart) {
      GlobalState.lifecycles.push(
        new LifeCycle(type, (payload: unknown, ctx: unknown) => {
          if (isFn(callback)) {
            callback(payload as Payload, ctx as Context, ...GlobalState.context)(...args)
          }
        })
      )
    } else {
      throw new Error('Effect hooks cannot be used in asynchronous function body')
    }
  }
}

/*#__NO_SIDE_EFFECTS__*/
export function createEffectContext<T = any>(defaultValue?: T) {
  let index: number
  return {
    provide(value?: T) {
      if (GlobalState.effectStart) {
        index = GlobalState.context.length
        GlobalState.context[index] = isValid(value) ? value : defaultValue
      } else {
        throw new Error('Provide method cannot be used in asynchronous function body')
      }
    },
    consume(): T {
      if (!GlobalState.effectStart) {
        throw new Error('Consume method cannot be used in asynchronous function body')
      }
      return GlobalState.context[index] as T
    },
  }
}

const FormEffectContext = createEffectContext<Form>()

export const useEffectForm = () => FormEffectContext.consume()

export function runEffects<Context>(
  context?: Context,
  ...args: (((context: Context) => void) | undefined)[]
): LifeCycle[] {
  GlobalState.lifecycles = []
  GlobalState.context = []
  GlobalState.effectStart = true
  GlobalState.effectEnd = false
  if (isForm(context)) {
    FormEffectContext.provide(context)
  }
  args.forEach(effects => {
    if (isFn(effects)) {
      effects(context as Context)
    }
  })
  GlobalState.context = []
  GlobalState.effectStart = false
  GlobalState.effectEnd = true
  return GlobalState.lifecycles
}
