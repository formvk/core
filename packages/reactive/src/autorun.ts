import { effect, pauseTracking, resetTracking, stop } from '@vue/reactivity'

import { scheduleReaction } from './batch'
import type { Dispose, IReactionOptions } from './types'

interface IMemoEntry {
  value: unknown
  deps: unknown[]
}

interface IEffectEntry {
  deps: unknown[]
  dispose?: Dispose
  /** 被后续重跑取代时置 true：尚在微任务队列中的回调据此 no-op，不再产生重复副作用 */
  cancelled?: boolean
}

interface IAutorunScope {
  memos: IMemoEntry[]
  effects: IEffectEntry[]
  memoCursor: number
  effectCursor: number
  disposed: boolean
}

/** 当前正在执行的 autorun 回调作用域，支持嵌套 */
const autorunScopes: IAutorunScope[] = []

function getCurrentAutorunScope() {
  return autorunScopes[autorunScopes.length - 1]
}

function hasDepsChange(deps: unknown[], oldDeps: unknown[]) {
  if (deps === oldDeps) return false
  if (deps.length !== oldDeps.length) return true
  return deps.some((value, index) => value !== oldDeps[index])
}

export interface IAutorun {
  (tracker: () => void): Dispose
  /**
   * 在 autorun 回调内缓存计算结果：deps 不变时复用上次的返回值；
   * 不传 deps 时只在首次运行时计算。
   */
  memo<T>(callback: () => T, deps?: unknown[]): T
  /**
   * 在 autorun 回调内注册副作用：deps 变化时在微任务中执行，
   * 不传 deps 时每次 autorun 重跑都会执行；回调返回的 dispose 会在
   * deps 再次变化或 autorun 销毁时调用。
   */
  effect(callback: () => void | Dispose, deps?: unknown[]): void
}

function autorunImpl(tracker: () => void): Dispose {
  const scope: IAutorunScope = {
    memos: [],
    effects: [],
    memoCursor: 0,
    effectCursor: 0,
    disposed: false,
  }
  const runner = effect(
    () => {
      scope.memoCursor = 0
      scope.effectCursor = 0
      autorunScopes.push(scope)
      try {
        tracker()
      } finally {
        autorunScopes.pop()
      }
    },
    {
      scheduler: () => scheduleReaction(runner),
    }
  )
  return () => {
    stop(runner)
    scope.disposed = true
    scope.effects.forEach(entry => entry?.dispose?.())
    scope.memos = []
    scope.effects = []
  }
}

autorunImpl.memo = <T>(callback: () => T, dependencies?: unknown[]): T => {
  const scope = getCurrentAutorunScope()
  if (!scope) throw new Error('[formvk] autorun.memo 必须在 autorun 回调内使用')
  const deps = dependencies ? dependencies.slice() : []
  const id = scope.memoCursor++
  const old = scope.memos[id]
  if (!old || hasDepsChange(deps, old.deps)) {
    const value = callback()
    scope.memos[id] = { value, deps }
    return value
  }
  // 缓存值以 unknown 保存，取出时按 memo 的泛型契约还原为 T
  return old.value as T
}

autorunImpl.effect = (callback: () => void | Dispose, dependencies?: unknown[]) => {
  const scope = getCurrentAutorunScope()
  if (!scope) throw new Error('[formvk] autorun.effect 必须在 autorun 回调内使用')
  // 不传 deps 时使用每次都会变化的占位值，等价于“每次重跑都执行”
  const deps = dependencies ? dependencies.slice() : [{}]
  const id = scope.effectCursor++
  const old = scope.effects[id]
  if (old && !hasDepsChange(deps, old.deps)) return
  if (old) {
    // 上一轮已执行则同步回收其副作用；仍在微任务队列中的标记取消，令其回调 no-op
    old.cancelled = true
    old.dispose?.()
  }
  const entry: IEffectEntry = { deps }
  scope.effects[id] = entry
  void Promise.resolve().then(() => {
    if (scope.disposed || entry.cancelled) return
    const dispose = callback()
    if (typeof dispose !== 'function') return
    if (entry.cancelled || scope.effects[id] !== entry) {
      // 回调执行期间被新一轮同步重跑取消：立即回收刚产生的副作用，避免泄漏
      dispose()
    } else {
      entry.dispose = dispose
    }
  })
}

/**
 * 自动运行：立即执行 tracker，并追踪其中读取的响应式数据，
 * 任意依赖变化都会整体重跑 tracker。
 *
 * `autorun.memo` / `autorun.effect` 只能在 tracker 内调用，提供按 deps
 * 缓存结果与注册副作用的能力，随本次 autorun 重跑定位到对应的调用位置。
 */
export const autorun: IAutorun = autorunImpl as IAutorun

/**
 * 自定义运行：tracker 只负责求值并收集依赖，
 * 依赖变化后重新求值，值发生变更才调用 subscriber。
 */
export function reaction<T>(
  tracker: () => T,
  subscriber?: (value: T, oldValue: T) => void,
  options?: IReactionOptions<T>
): Dispose {
  const equals = options?.equals ?? ((oldValue: T, newValue: T) => oldValue === newValue)
  let oldValue = undefined as T
  let firstRun = true
  const runner = effect(
    () => {
      const newValue = tracker()
      if (firstRun) {
        firstRun = false
        oldValue = newValue
        return
      }
      if (equals(oldValue, newValue)) return
      const prevValue = oldValue
      oldValue = newValue
      if (!subscriber) return
      // subscriber 中的读取不属于 tracker 依赖
      pauseTracking()
      try {
        subscriber(newValue, prevValue)
      } finally {
        resetTracking()
      }
    },
    {
      scheduler: () => scheduleReaction(runner),
    }
  )
  if (options?.fireImmediately) {
    subscriber?.(oldValue, oldValue)
  }
  return () => stop(runner)
}
