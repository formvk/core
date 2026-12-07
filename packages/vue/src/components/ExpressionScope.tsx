/** @jsxImportSource vue */
import { lazyMerge } from '@formvk/shared'
import { computed, defineComponent } from 'vue'

import { SchemaExpressionScopeProvider, useExpressionScope } from '../shared/context'

export const ExpressionScope = defineComponent({
  name: 'ExpressionScope',
  inheritAttrs: false,
  props: ['value'],
  setup(props, { slots }) {
    const parentScope = useExpressionScope(true)
    const expressionScopeRef = computed(() => lazyMerge(parentScope.value ?? {}, props.value))

    return () => (
      <SchemaExpressionScopeProvider value={expressionScopeRef.value}>
        {slots.default?.()}
      </SchemaExpressionScopeProvider>
    )
  },
})
