/* oxlint-disable typescript/no-explicit-any -- 解构规则解析与按规则读写任意嵌套源对象：key 可为 string|number，源对象结构无法静态建模，且 Mutators 需与 path 主模块的任意结构读写实现互操作 */
import { isNum } from './shared'
import type { DestructorRules, Node, Segments } from './types'
import { isArrayPattern, isDestructorExpression, isIdentifier, isObjectPattern } from './types'

type Mutators = {
  getIn: (segments: Segments, source: any) => any
  setIn: (segments: Segments, source: any, value: any) => void
  deleteIn?: (segments: Segments, source: any) => any
  existIn?: (segments: Segments, source: any, start: number) => boolean
}

const DestructorCache = new Map()
const CACHE_LIMIT = 1000

function isValid(val: any) {
  return val !== undefined && val !== null
}

export function getDestructor(source: string) {
  return DestructorCache.get(source)
}

export function setDestructor(source: string, rules: DestructorRules) {
  // 与 Path 主缓存一致：解构表达式可按内容动态生成，缓存需要有上限
  if (DestructorCache.size >= CACHE_LIMIT && !DestructorCache.has(source)) {
    const oldest = DestructorCache.keys().next().value
    if (oldest !== undefined) DestructorCache.delete(oldest)
  }
  DestructorCache.set(source, rules)
}

export function parseDestructorRules(node?: Node): DestructorRules {
  const rules: any[] = []
  if (isObjectPattern(node)) {
    let index = 0
    node.properties.forEach(child => {
      rules[index] = {
        path: [],
      }
      rules[index].key = child.key.value
      rules[index].path.push(child.key.value)
      if (isIdentifier(child.value)) {
        rules[index].key = child.value.value
      }
      const basePath = rules[index].path
      const childRules = parseDestructorRules(child.value as Node)
      let k = index
      childRules.forEach(rule => {
        if (rules[k]) {
          rules[k].key = rule.key
          rules[k].path = basePath.concat(rule.path)
        } else {
          rules[k] = {
            key: rule.key,
            path: basePath.concat(rule.path),
          }
        }
        k++
      })
      if (k > index) {
        index = k
      } else {
        index++
      }
    })
    return rules
  } else if (isArrayPattern(node)) {
    let index = 0
    node.elements.forEach((child, key) => {
      rules[index] = {
        path: [],
      }
      rules[index].key = key
      rules[index].path.push(key)
      if (isIdentifier(child)) {
        rules[index].key = child.value
      }
      const basePath = rules[index].path
      const childRules = parseDestructorRules(child as Node)
      let k = index
      childRules.forEach(rule => {
        if (rules[k]) {
          rules[k].key = rule.key
          rules[k].path = basePath.concat(rule.path)
        } else {
          rules[k] = {
            key: rule.key,
            path: basePath.concat(rule.path),
          }
        }
        k++
      })
      if (k > index) {
        index = k
      } else {
        index++
      }
    })
    return rules
  }
  if (isDestructorExpression(node)) {
    return parseDestructorRules(node.value)
  }
  return rules
}

export function setInByDestructor(source: any, rules: DestructorRules, value: any, mutators: Mutators) {
  rules.forEach(({ key, path }) => {
    mutators.setIn([key], source, mutators.getIn(path, value))
  })
}

export function getInByDestructor(source: any, rules: DestructorRules, mutators: Mutators) {
  let response = {}
  if (rules.length) {
    if (isNum(rules[0].path[0])) {
      response = []
    }
  }
  source = isValid(source) ? source : {}
  rules.forEach(({ key, path }) => {
    mutators.setIn(path, response, source[key])
  })
  return response
}

export function deleteInByDestructor(source: any, rules: DestructorRules, mutators: Mutators) {
  rules.forEach(({ key }) => {
    mutators.deleteIn?.([key], source)
  })
}

export function existInByDestructor(source: any, rules: DestructorRules, start: number, mutators: Mutators) {
  return rules.every(({ key }) => {
    return mutators.existIn?.([key], source, start)
  })
}
