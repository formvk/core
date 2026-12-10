function isType<T>(type: string) {
  return (obj: unknown): obj is T => getType(obj) === `[object ${type}]`
}
export function getType(obj: unknown) {
  return Object.prototype.toString.call(obj)
}
export function isFn(val: unknown): val is Function {
  return typeof val === 'function'
}
export const isArr = Array.isArray
export const isPlainObj = isType<object>('Object')
export const isStr = isType<string>('String')
export const isBool = isType<boolean>('Boolean')
export const isNum = isType<number>('Number')
export function isMap(val: unknown): val is Map<unknown, unknown> {
  return Boolean(val) && val instanceof Map
}
export function isSet(val: unknown): val is Set<unknown> {
  return Boolean(val) && val instanceof Set
}
export function isWeakMap(val: unknown): val is WeakMap<object, unknown> {
  return Boolean(val) && val instanceof WeakMap
}
export function isWeakSet(val: unknown): val is WeakSet<object> {
  return Boolean(val) && val instanceof WeakSet
}
export function isNumberLike(index: unknown): index is number {
  return isNum(index) || /^\d+$/.test(String(index))
}
export function isObj(val: unknown): val is object {
  return typeof val === 'object' && val !== null
}
export const isRegExp = isType<RegExp>('RegExp')
export function isReactElement(obj: unknown): boolean {
  // React 19 生产构建的元素没有 _owner，只能以 $$typeof 判定
  return typeof obj === 'object' && obj !== null && '$$typeof' in obj
}
export function isHTMLElement(target: unknown): target is EventTarget {
  return Object.prototype.toString.call(target).includes('HTML')
}

export type Subscriber<S> = (payload: S) => void

export interface Subscription<S> {
  notify?: (payload: S) => void | boolean
  filter?: (payload: S) => unknown
}
