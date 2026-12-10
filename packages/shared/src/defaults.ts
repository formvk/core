/* oxlint-disable typescript/no-explicit-any -- 递归默认值填充：遍历任意结构对象并按原类型回填，键值为动态结构，无法用固定接口建模 */
import { each } from './array'
import { getType, isArr, isPlainObj } from './checkers'
import { isEmpty, isValid } from './isEmpty'

function isUnNormalObject(value: any) {
  // React 19 生产构建的元素没有 _owner，只能以 $$typeof 判定
  if (value?.$$typeof) {
    return true
  }
  if (value?._isAMomentObject || value?._isJSONSchemaObject) {
    return true
  }
  if (value?.toJS || value?.toJSON) {
    return true
  }
}

function isEnumerableObject(val: any) {
  if (isUnNormalObject(val)) {
    return false
  }
  return typeof val === 'object'
}

/**
 *
 * @param defaults
 * @param targets
 */
export function defaults(defaults_: any, targets: any) {
  if (getType(defaults_) !== getType(targets) || !isEnumerableObject(defaults_) || !isEnumerableObject(targets)) {
    return !isEmpty(targets) ? targets : defaults_
  } else {
    const results = isArr(defaults_) ? [] : isPlainObj(defaults_) ? {} : defaults_
    each(targets, (value, key) => {
      results[key] = defaults(defaults_[key], value)
    })
    each(defaults_, (value, key) => {
      if (!isValid(results[key])) {
        results[key] = value
      }
    })
    return results
  }
}
