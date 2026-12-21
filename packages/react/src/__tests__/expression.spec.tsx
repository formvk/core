import { reactive } from '@formvk/reactive'
import { act, cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'

import { ExpressionScope, SchemaField, createForm, useExpressionScope } from '..'
import { Input, mountWithForm } from './shared'

/** 与 Vue 侧一致：value 在组件闭包中捕获，组件本身只负责把 scope 注入上下文并透传子节点 */
function createScopeWrapper(value: Record<string, unknown>) {
  function ScopeWrapper(props: { children?: ReactNode }) {
    return <ExpressionScope value={value}>{props.children}</ExpressionScope>
  }
  ScopeWrapper.displayName = 'ScopeWrapper'
  return ScopeWrapper
}

function scopeSchema(expression: string) {
  return {
    type: 'object',
    properties: {
      v: {
        type: 'void',
        component: 'ScopeWrapper',
        properties: {
          target: {
            type: 'string',
            component: 'Input',
            componentProps: { placeholder: expression },
          },
        },
      },
    },
  }
}

afterEach(cleanup)

describe('ExpressionScope', () => {
  test('内层 scope 与外层 SchemaField scope 叠加', () => {
    const form = createForm()
    const ScopeWrapper = createScopeWrapper({ $inner: 'inner' })
    const view = mountWithForm(
      form,
      <SchemaField
        components={{ Input, ScopeWrapper }}
        scope={{ $outer: 'outer' }}
        schema={scopeSchema('{{$inner + "-" + $outer}}')}
      />
    )

    expect(view.container.querySelector('[data-testid="target"]')!.getAttribute('placeholder')).toBe('inner-outer')
  })

  test('内外层同名变量时内层优先', () => {
    const form = createForm()
    const ScopeWrapper = createScopeWrapper({ $shared: 'inner' })
    const view = mountWithForm(
      form,
      <SchemaField
        components={{ Input, ScopeWrapper }}
        scope={{ $shared: 'outer' }}
        schema={scopeSchema('{{$shared}}')}
      />
    )

    expect(view.container.querySelector('[data-testid="target"]')!.getAttribute('placeholder')).toBe('inner')
  })

  test('ExpressionScope 值变化后表达式重新编译', async () => {
    const form = createForm()
    const innerScope = reactive({ $inner: 'v1' })
    const ScopeWrapper = createScopeWrapper(innerScope)
    const view = mountWithForm(
      form,
      <SchemaField components={{ Input, ScopeWrapper }} schema={scopeSchema('{{$inner}}')} />
    )

    expect(view.container.querySelector('[data-testid="target"]')!.getAttribute('placeholder')).toBe('v1')

    await act(async () => {
      innerScope.$inner = 'v2'
    })

    expect(view.container.querySelector('[data-testid="target"]')!.getAttribute('placeholder')).toBe('v2')
  })

  test('SchemaField scope 懒合并：响应式 scope 属性变化会更新表达式', async () => {
    const form = createForm()
    const scope = reactive({ $label: 'v1' })
    const view = mountWithForm(
      form,
      <SchemaField
        components={{ Input }}
        scope={scope}
        schema={{
          type: 'object',
          properties: {
            target: {
              type: 'string',
              component: 'Input',
              componentProps: { placeholder: '{{$label}}' },
            },
          },
        }}
      />
    )

    expect(view.container.querySelector('[data-testid="target"]')!.getAttribute('placeholder')).toBe('v1')

    await act(async () => {
      scope.$label = 'v2'
    })

    expect(view.container.querySelector('[data-testid="target"]')!.getAttribute('placeholder')).toBe('v2')
  })

  test('useExpressionScope 读取当前作用域', () => {
    function ScopeReader() {
      const scope = useExpressionScope()
      return <span data-testid="scope">{String(scope.$inner)}</span>
    }

    const view = render(
      <ExpressionScope value={{ $inner: 'inner' }}>
        <ScopeReader />
      </ExpressionScope>
    )

    expect(view.container.querySelector('[data-testid="scope"]')!.textContent).toBe('inner')
  })

  test('useExpressionScope 在作用域外非安全读取抛错，安全读取返回 undefined', () => {
    function UnsafeScopeReader() {
      useExpressionScope()
      return null
    }
    expect(() => render(<UnsafeScopeReader />)).toThrow('[formvk] ExpressionScope context is not available')

    function SafeScopeReader() {
      const scope = useExpressionScope(true)
      return <span data-testid="scope">{String(scope === undefined)}</span>
    }

    const view = render(<SafeScopeReader />)

    expect(view.container.querySelector('[data-testid="scope"]')!.textContent).toBe('true')
  })
})
