import { useContext } from 'react'

import { SchemaExpressionScopeContext } from '../shared/context'

/** 读取当前子树由 ExpressionScope / SchemaField 注入的表达式作用域；不在作用域内时返回空对象 */
export function useExpressionScope(): Record<string, any> {
  return useContext(SchemaExpressionScopeContext) ?? {}
}
