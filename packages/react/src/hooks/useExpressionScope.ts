import { createGetterHook } from '../hocs'
import type { SchemaScope } from '../types'

/** 表达式作用域：deep 模式下与外层 scope 惰性合并，内层同名变量优先。 */
export const [ExpressionScope, useExpressionScope] = createGetterHook<SchemaScope>('ExpressionScope', true)
