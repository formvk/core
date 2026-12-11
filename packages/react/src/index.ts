export * from '@formvk/core'
export * from '@formvk/schema'
// 与 Vue barrel 对齐：透出框架无关的响应式 API。
// `Observer` 在 @formvk/reactive 里是变更回调类型、在 @formvk/reactive-react 里是组件，
// 重名会让 `export *` 触发 TS2308，因此显式列出 reactive 的导出，类型侧改名为 ReactiveObserver。
export {
  action,
  autorun,
  batch,
  computed,
  contains,
  isObservable,
  isReactive,
  markRaw,
  observable,
  observe,
  reactive,
  registerSkip,
  shallow,
  shallowRef,
  toJS,
  Tracker,
  untracked,
} from '@formvk/reactive'
export type {
  BindFunction,
  Boundary,
  DataChange,
  Dispose,
  IAction,
  IBatch,
  IChange,
  IReactionOptions,
  Observer as ReactiveObserver,
  ShallowRef,
  SkipMatcher,
} from '@formvk/reactive'
export * from '@formvk/reactive-react'
export * from './components'
export * from './hocs'
export * from './hooks'
export * from './types'
