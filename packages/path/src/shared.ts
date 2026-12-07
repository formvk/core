function isType<T>(type: string) {
  return (obj: unknown): obj is T => Object.prototype.toString.call(obj) === `[object ${type}]`
}
export const isFn = isType<(...args: unknown[]) => unknown>('Function')
export const isArr = Array.isArray || isType<unknown[]>('Array')
export const isPlainObj = isType<object>('Object')
export const isStr = isType<string>('String')
export const isBool = isType<boolean>('Boolean')
export const isNum = isType<number>('Number')
export function isObj(val: unknown): val is object {
  return typeof val === 'object'
}
export const isRegExp = isType<RegExp>('RegExp')
export function isNumberLike(t: unknown) {
  return isNum(t) || /^(\d+)(\.\d+)?$/.test(String(t))
}
const isArray = isArr
const keyList = Object.keys

export function toArr<T>(val: T | T[]): T[] {
  return Array.isArray(val) ? val : val !== undefined ? [val] : []
}
export function isAssignable(val: unknown): boolean {
  return typeof val === 'object' || typeof val === 'function'
}
export function isEqual(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const arrA = isArray(a)
    const arrB = isArray(b)
    let i
    let length
    let key

    if (arrA && arrB) {
      const arrayA = a as unknown[]
      const arrayB = b as unknown[]
      length = arrayA.length
      if (length !== arrayB.length) {
        return false
      }
      for (i = length; i-- !== 0;) {
        if (!isEqual(arrayA[i], arrayB[i])) {
          return false
        }
      }
      return true
    }

    if (arrA !== arrB) {
      return false
    }

    const objectA = a as Record<string, unknown>
    const objectB = b as Record<string, unknown>
    const keys = keyList(objectA)
    length = keys.length

    if (length !== keyList(objectB).length) {
      return false
    }

    for (i = length; i-- !== 0;) {
      if (!Object.prototype.hasOwnProperty.call(objectB, keys[i])) {
        return false
      }
    }
    for (i = length; i-- !== 0;) {
      key = keys[i]
      if (!isEqual(objectA[key], objectB[key])) {
        return false
      }
    }

    return true
  }
  return a !== a && b !== b
}
export function isSegmentEqual(a: unknown, b: unknown) {
  const left = typeof a === 'symbol' ? a : String(a)
  const right = typeof b === 'symbol' ? b : String(b)
  return left === right
}
