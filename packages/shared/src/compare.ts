/* oxlint-disable typescript/no-explicit-any -- fast-deep-equal 移植：深比较需对任意类型入参动态读取 Date/RegExp/Map 等内置属性，入参只能以 any 表达 */
import { isArr } from './checkers'
import { instOf } from './instanceof'
const isArray = isArr
const keyList = Object.keys

/** React 元素判定：React 19 生产构建的元素同样带 $$typeof */
const isReactElement = (value: unknown) =>
  Boolean(value) && typeof value === 'object' && '$$typeof' in (value as object)

/* eslint-disable */
function equal(a: any, b: any) {
  // fast-deep-equal index.js 2.0.1
  if (a === b) {
    return true
  }

  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const arrA = isArray(a)
    const arrB = isArray(b)
    let i: number
    let length: number
    let key: string | number

    if (arrA && arrB) {
      length = a.length
      if (length !== b.length) {
        return false
      }
      for (i = length; i-- !== 0;) {
        if (!equal(a[i], b[i])) {
          return false
        }
      }
      return true
    }

    if (arrA !== arrB) {
      return false
    }
    const momentA = a && a._isAMomentObject
    const momentB = b && b._isAMomentObject
    if (momentA !== momentB) return false
    if (momentA && momentB) return a.isSame(b)
    const immutableA = a && a.toJS
    const immutableB = b && b.toJS
    if (immutableA !== immutableB) return false
    if (immutableA) return a.is ? a.is(b) : a === b
    const dateA = instOf(a, 'Date')
    const dateB = instOf(b, 'Date')
    if (dateA !== dateB) {
      return false
    }
    if (dateA && dateB) {
      return a.getTime() === b.getTime()
    }
    const regexpA = instOf(a, 'RegExp')
    const regexpB = instOf(b, 'RegExp')
    if (regexpA !== regexpB) {
      return false
    }
    if (regexpA && regexpB) {
      return a.toString() === b.toString()
    }
    const urlA = instOf(a, 'URL')
    const urlB = instOf(b, 'URL')

    if (urlA !== urlB) {
      return false
    }

    if (urlA && urlB) {
      return a.href === b.href
    }

    const schemaA = a && a.toJSON
    const schemaB = b && b.toJSON
    if (schemaA !== schemaB) return false
    if (schemaA && schemaB) return equal(a.toJSON(), b.toJSON())

    const keys = keyList(a)
    length = keys.length

    if (length !== keyList(b).length) {
      return false
    }

    for (i = length; i-- !== 0;) {
      if (!Object.prototype.hasOwnProperty.call(b, keys[i])) {
        return false
      }
    }
    // end fast-deep-equal

    // React 元素：React 18 的 _owner 含循环引用且与元素本身语义无关，比较时跳过；
    // React 19 已移除 _owner，$$typeof 仍是元素判定依据
    for (i = length; i-- !== 0;) {
      key = keys[i]

      if (key === '_owner' && isReactElement(a)) {
        continue
      }
      // all other properties should be traversed as usual
      if (!equal(a[key], b[key])) {
        return false
      }
    }

    // fast-deep-equal index.js 2.0.1
    return true
  }

  return a !== a && b !== b
}
// end fast-deep-equal

export const isEqual = function exportedEqual(a: any, b: any) {
  try {
    return equal(a, b)
  } catch (error) {
    const err = error as { message?: string; number?: number; name?: string }
    /* istanbul ignore next */
    if ((err.message && err.message.match(/stack|recursion/i)) || err.number === -2146828260) {
      // warn on circular references, don't crash
      // browsers give this different errors name and messages:
      // chrome/safari: "RangeError", "Maximum call stack size exceeded"
      // firefox: "InternalError", too much recursion"
      // edge: "Error", "Out of stack space"
      console.warn('Warning: react-fast-compare does not handle circular references.', err.name, err.message)
      return false
    }
    // some other error. we should definitely know about these
    /* istanbul ignore next */
    throw error
  }
}
