import { isObservable, untracked } from '@formvk/reactive'
import { each, isArr, isFn, isNum, isPlainObj, isStr, toArr } from '@formvk/shared'

import type { ISchema, SchemaExpression } from './types'

const REVA_ACTIONS_KEY = Symbol.for('__REVA_ACTIONS')

const ExpressionRE = /^\s*\{\{[\s\S]*\}\}\s*$/

/** 判断 schema 中的值是否为尚未编译的整串 `{{...}}` 表达式 */
export function isSchemaExpression(value: unknown): value is SchemaExpression {
  return isStr(value) && ExpressionRE.test(value)
}

/** 递归过滤对象 / 数组中的表达式，WeakMap 兜底循环引用 */
function filterSchemaValue(value: unknown, cache: WeakMap<object, unknown>): unknown {
  if (isArr(value)) {
    const cached = cache.get(value)
    if (cached) return cached
    const result: unknown[] = []
    // 先写入缓存，自引用数组不会无限递归
    cache.set(value, result)
    value.forEach(item => {
      if (isSchemaExpression(item)) return
      result.push(filterSchemaValue(item, cache))
    })
    return result
  }
  if (!isPlainObj(value)) return value
  const cached = cache.get(value)
  if (cached) return cached
  const result: Record<string, unknown> = {}
  // 先写入缓存，循环引用会直接复用同一份结果
  cache.set(value, result)
  Object.keys(value).forEach(key => {
    const item = (value as Record<string, unknown>)[key]
    if (isSchemaExpression(item)) return
    result[key] = filterSchemaValue(item, cache)
  })
  return result
}

/**
 * 读取 schema 上的配置值（`title`、`description`、`componentProps` 等）。
 * `{{...}}` 表达式需要字段挂载后由内核编译，直接读取只会拿到原始表达式字符串，
 * 因此标量表达式返回 undefined；对象与数组会递归过滤表达式属性 / 元素，并兼容循环引用。
 */
export function getSchemaValue<T>(value: T): T | undefined {
  if (isSchemaExpression(value)) return undefined
  if (value === null || typeof value !== 'object') return value
  return filterSchemaValue(value, new WeakMap()) as T
}

/** 自定义扩展 key：xKey 形式（x + 大驼峰） */
export function isExtensionKey(key: string) {
  return /^x[A-Z]/.test(key)
}

/**
 * 值本身可以是函数的 schema key。
 * 这些 key 在编译/序列化/遍历时不能被当作 Schema 内部方法丢弃。
 */
export const SchemaFunctionKeys: Record<string, boolean> = {
  component: true,
  decorator: true,
  componentProps: true,
  decoratorProps: true,
  validator: true,
  reactions: true,
  recordKey: true,
}

export function isFunctionKey(key: string) {
  return isExtensionKey(key) || !!SchemaFunctionKeys[key]
}

export const SchemaNestedMap: Record<string, boolean> = {
  parent: true,
  root: true,
  properties: true,
  patternProperties: true,
  additionalProperties: true,
  items: true,
  additionalItems: true,
  reactions: true,
}

/** schema key -> 字段状态 key */
export const SchemaStateMap: Record<string, string> = {
  title: 'title',
  description: 'description',
  default: 'initialValue',
  enum: 'dataSource',
  readOnly: 'readOnly',
  writeOnly: 'editable',
  content: 'content',
  data: 'data',
  value: 'value',
  editable: 'editable',
  disabled: 'disabled',
  readPretty: 'readPretty',
  visible: 'visible',
  hidden: 'hidden',
  display: 'display',
  pattern: 'pattern',
  validator: 'validator',
  decorator: 'decoratorType',
  component: 'componentType',
  decoratorProps: 'decoratorProps',
  componentProps: 'componentProps',
  recordKey: 'recordKey',
}

/** schema key -> 校验规则 key */
export const SchemaValidatorMap: Record<string, boolean> = {
  required: true,
  format: true,
  maxItems: true,
  minItems: true,
  maxLength: true,
  minLength: true,
  maximum: true,
  minimum: true,
  exclusiveMaximum: true,
  exclusiveMinimum: true,
  const: true,
  multipleOf: true,
  maxProperties: true,
  minProperties: true,
  uniqueItems: true,
}

export const SchemaNormalKeys = Object.keys(SchemaStateMap)

export const SchemaValidatorKeys = Object.keys(SchemaValidatorMap)

export function traverse(target: unknown, visitor: (value: unknown, path: Array<string | number>) => void) {
  const seenObjects: object[] = []
  const root = target
  function traverse(target: unknown, path: Array<string | number> = []) {
    if (isPlainObj(target)) {
      if (seenObjects.includes(target)) {
        return
      }
      const addIndex = seenObjects.length
      seenObjects.push(target)
      if (isNoNeedCompileObject(target) && root !== target) {
        visitor(target, path)
        return
      }
      each(target, (value, key) => {
        traverse(value, path.concat(key))
      })
      seenObjects.splice(addIndex, 1)
    } else {
      visitor(target, path)
    }
  }
  traverse(target)
}

export function traverseSchema(
  schema: ISchema,
  visitor: (value: unknown, path: Array<string | number>, omitCompile?: boolean) => void
) {
  if (schema['validator'] !== undefined) {
    visitor(schema['validator'], ['validator'], schema['compileOmitted']?.includes('validator'))
  }
  const seenObjects: object[] = []
  const root = schema
  function traverse(target: unknown, path: Array<string | number> = []) {
    if (
      path[0] === 'compileOmitted' ||
      path[0] === 'validator' ||
      path[0] === 'version' ||
      path[0] === '_isJSONSchemaObject'
    )
      return
    if (isFn(target) && !isFunctionKey(String(path[0]))) return
    if (SchemaNestedMap[path[0]]) return
    if (schema['compileOmitted']?.includes(path[0] as string) ?? false) {
      visitor(target, path, true)
      return
    }
    if (isPlainObj(target)) {
      if (path[0] === 'default' || path[0] === 'value') {
        visitor(target, path)
        return
      }
      if (seenObjects.includes(target)) {
        return
      }
      const addIndex = seenObjects.length
      seenObjects.push(target)
      if (isNoNeedCompileObject(target) && root !== target) {
        visitor(target, path)
        return
      }
      each(target, (value, key) => {
        traverse(value, path.concat(key))
      })
      seenObjects.splice(addIndex, 1)
    } else {
      visitor(target, path)
    }
  }
  traverse(schema)
}

export function isNoNeedCompileObject(source: unknown) {
  if (source === null || (typeof source !== 'object' && typeof source !== 'function')) return false
  const record = source as Record<PropertyKey, unknown>
  // React 19 生产构建的元素没有 _owner，只能以 $$typeof 判定
  if ('$$typeof' in source) {
    return true
  }
  // Vue VNode / markRaw 对象：内部存在循环引用，且必须保持原始引用
  if (record['__v_isVNode'] || record['__v_skip']) {
    return true
  }
  if (record['_isAMomentObject']) {
    return true
  }
  // 使用实例标记判定，避免与 schema.ts 形成循环依赖
  if (record['_isJSONSchemaObject']) {
    return true
  }
  if (record[REVA_ACTIONS_KEY]) {
    return true
  }
  if (isFn(record['toJS'])) {
    return true
  }
  if (isFn(record['toJSON'])) {
    return true
  }
  if (isObservable(source)) {
    return true
  }
  return false
}

export function createDataSource(source: unknown[]) {
  return toArr(source).map(item => {
    if (typeof item === 'object') {
      return item
    } else {
      return {
        label: item,
        value: item,
      }
    }
  })
}

/**
 * 按原始 segments 写入状态，不经过 FormPath 的路径解析。
 * 字段状态里会出现 `onUpdate:modelValue` 这类键：`:` 在路径语法中是语法字符，
 * 经 path 解析会被截断成 `onUpdate`，因此这里直接按 segment 逐层赋值。
 */
export function setInSegments(source: unknown, segments: (string | number)[], value: unknown) {
  let target = source
  for (let i = 0; i < segments.length; i++) {
    const key = segments[i]
    if (target === undefined || target === null) return
    if (typeof target !== 'object' && typeof target !== 'function') return
    const record = target as Record<string | number, unknown>
    if (isArr(record) && !(typeof key === 'number' || /^\d+$/.test(String(key)))) return
    if (record[key] === undefined || record[key] === null) {
      if (value === undefined) {
        if (record[key] === null) record[key] = value
        return
      }
      if (i < segments.length - 1) {
        record[key] = isNum(segments[i + 1]) ? [] : {}
      }
    }
    if (i === segments.length - 1) {
      record[key] = value
    }
    target = record[key]
  }
}

export function patchStateFormSchema(targetState: object, pattern: (string | number)[], compiled: unknown) {
  untracked(() => {
    const key = pattern[0]
    const isEnum = key === 'enum' && isArr(compiled)
    const schemaMapKey = SchemaStateMap[key]
    if (schemaMapKey) {
      setInSegments(
        targetState,
        ([schemaMapKey] as Array<string | number>).concat(pattern.slice(1)),
        isEnum ? createDataSource(compiled as unknown[]) : compiled
      )
    } else {
      const isValidatorKey = SchemaValidatorMap[key]
      if (isValidatorKey) {
        const setValidatorRule = (
          targetState as {
            setValidatorRule?: (name: string | number, value: unknown) => void
          }
        ).setValidatorRule
        setValidatorRule?.(key, compiled)
      }
    }
  })
}
