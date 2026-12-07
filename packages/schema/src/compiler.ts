import { untracked } from '@formvk/reactive'
import { isArr, isFn, isPlainObj, isStr, reduce } from '@formvk/shared'

import { isNoNeedCompileObject, patchStateFormSchema, setInSegments, traverse, traverseSchema } from './shared'
import type { ISchema } from './types'

const ExpRE = /^\s*\{\{([\s\S]*)\}\}\s*$/

/** 编译结果：表达式在运行时求值，静态类型与注册编译器一致 */
type CompilerResult = ReturnType<typeof Registry.compile>

const Registry = {
  silent: false,
  compile(expression: string, scope: unknown = {}) {
    if (Registry.silent) {
      try {
        // oxlint-disable-next-line typescript/no-implied-eval -- 表达式编译器需要动态求值
        return new Function('$root', `with($root) { return (${expression}); }`)(scope)
      } catch {
        return undefined
      }
    } else {
      // oxlint-disable-next-line typescript/no-implied-eval -- 表达式编译器需要动态求值
      return new Function('$root', `with($root) { return (${expression}); }`)(scope)
    }
  },
}

export function silent(value = true) {
  Registry.silent = !!value
}

// oxlint-disable-next-line typescript/no-explicit-any -- 编译器注册是 Schema 的公开扩展点，scope 由使用方声明具体类型；收窄为 unknown 会因函数参数逆变拒绝具体 scope 类型的编译函数
export function registerCompiler(compiler: (expression: string, scope: any) => unknown) {
  if (isFn(compiler)) {
    Registry.compile = compiler
  }
}

export function shallowCompile<Source = unknown, Scope = unknown>(source: Source, scope?: Scope) {
  if (isStr(source)) {
    const matched = source.match(ExpRE)
    if (!matched) return source
    return Registry.compile(matched[1], scope)
  }
  return source
}

/**
 * 静态判断值中是否包含 `{{expression}}` 表达式。
 * 用于 demand 模式下判断 schema 补丁是否存在动态依赖，
 * 等价于 formily 的 `hasCollected`，但不需要额外的响应式收集标记。
 */
function hasExpression(source: unknown): boolean {
  if (isStr(source)) {
    return ExpRE.test(source)
  }
  if (isArr(source)) {
    return source.some(hasExpression)
  }
  if (isPlainObj(source)) {
    if (isNoNeedCompileObject(source)) return false
    return Object.keys(source).some(key => hasExpression((source as Record<string, unknown>)[key]))
  }
  return false
}

export function compile<Source = unknown, Scope = unknown>(source: Source, scope?: Scope) {
  const seenObjects: object[] = []
  function compile(source: unknown): CompilerResult {
    if (isStr(source)) {
      return shallowCompile(source, scope)
    } else if (isArr(source)) {
      return source.map(value => compile(value))
    } else if (isPlainObj(source)) {
      if (isNoNeedCompileObject(source)) return source
      if (seenObjects.includes(source)) {
        return source
      }
      const addIndex = seenObjects.length
      seenObjects.push(source)
      const results = reduce(
        source,
        (buf, value, key) => {
          buf[key] = compile(value)
          return buf
        },
        {} as Record<string, unknown>
      )
      seenObjects.splice(addIndex, 1)
      return results
    }
    return source
  }
  return compile(source)
}

export function patchCompile(targetState: object, sourceState: unknown, scope: unknown) {
  traverse(sourceState, (value, pattern) => {
    const compiled = compile(value, scope)
    if (compiled === undefined) return
    const key = pattern[0]
    // 字段状态的 title/description 等是原型链上的 accessor，因此用 in 而不是 hasOwnProperty
    if (key in targetState) {
      // 按原始 segments 写入，避免 `onUpdate:modelValue` 等键被路径语法截断
      untracked(() => setInSegments(targetState, pattern, compiled))
    }
  })
}

export function patchSchemaCompile(targetState: object, sourceSchema: ISchema, scope: unknown, demand = false) {
  traverseSchema(sourceSchema, (value, path, omitCompile) => {
    const dynamic = hasExpression(value)
    let compiled = value
    if (!omitCompile) {
      compiled = compile(value, scope)
    }
    if (compiled === undefined) return
    if (demand) {
      const initialized = 'initialized' in targetState && Boolean(targetState.initialized)
      if (dynamic || !initialized) {
        patchStateFormSchema(targetState, path, compiled)
      }
    } else {
      patchStateFormSchema(targetState, path, compiled)
    }
  })
}
