import { lazyMerge } from '@formvk/shared'
import { useMemo } from 'react'
import type { PropsWithChildren } from 'react'

import { SchemaExpressionScopeProvider, useExpressionScope } from '../shared/context'
import type { IExpressionScopeProps } from '../types'

/** 表达式作用域：与外层 scope 惰性合并，内层同名变量优先，Provider 天然隔离兄弟分支。 */
export function ExpressionScope(props: PropsWithChildren<IExpressionScopeProps>) {
  const parentScope = useExpressionScope(true)
  const merged = useMemo(() => lazyMerge(parentScope ?? {}, props.value), [parentScope, props.value])

  return <SchemaExpressionScopeProvider value={merged}>{props.children}</SchemaExpressionScopeProvider>
}

ExpressionScope.displayName = 'ExpressionScope'
