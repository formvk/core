import { inject, ref } from 'vue'
import type { Ref } from 'vue'

import { SchemaExpressionScopeSymbol } from '../shared/context'
import type { SchemaScope } from '../types'

/** 读取当前子树由 ExpressionScope / SchemaField 注入的表达式作用域；不在作用域内时返回空对象 */
export function useExpressionScope(): Ref<SchemaScope> {
  return inject(SchemaExpressionScopeSymbol, ref({}))
}
