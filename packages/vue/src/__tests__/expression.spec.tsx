import { defineComponent, nextTick, reactive } from 'vue'

import { ExpressionScope, SchemaField, createForm, useExpressionScope } from '..'
import { Input, mountWithForm } from './shared'

function createScopeWrapper(value: Record<string, unknown>) {
  return defineComponent({
    name: 'ScopeWrapper',
    setup(_, { slots }) {
      return () => <ExpressionScope value={value}>{slots.default?.()}</ExpressionScope>
    },
  })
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

describe('ExpressionScope', () => {
  test('内层 scope 与外层 SchemaField scope 叠加', () => {
    const form = createForm()
    const ScopeWrapper = createScopeWrapper({ $inner: 'inner' })
    const wrapper = mountWithForm(form, () => (
      <SchemaField
        components={{ Input, ScopeWrapper }}
        scope={{ $outer: 'outer' }}
        schema={scopeSchema('{{$inner + "-" + $outer}}')}
      />
    ))

    expect(wrapper.find('[data-testid="target"]').attributes('placeholder')).toBe('inner-outer')
  })

  test('内外层同名变量时内层优先', () => {
    const form = createForm()
    const ScopeWrapper = createScopeWrapper({ $shared: 'inner' })
    const wrapper = mountWithForm(form, () => (
      <SchemaField
        components={{ Input, ScopeWrapper }}
        scope={{ $shared: 'outer' }}
        schema={scopeSchema('{{$shared}}')}
      />
    ))

    expect(wrapper.find('[data-testid="target"]').attributes('placeholder')).toBe('inner')
  })

  test('ExpressionScope 值变化后表达式重新编译', async () => {
    const form = createForm()
    const innerScope = reactive({ $inner: 'v1' })
    const ScopeWrapper = createScopeWrapper(innerScope)
    const wrapper = mountWithForm(form, () => (
      <SchemaField components={{ Input, ScopeWrapper }} schema={scopeSchema('{{$inner}}')} />
    ))

    expect(wrapper.find('[data-testid="target"]').attributes('placeholder')).toBe('v1')

    innerScope.$inner = 'v2'
    await nextTick()

    expect(wrapper.find('[data-testid="target"]').attributes('placeholder')).toBe('v2')
  })

  test('SchemaField scope 懒合并：响应式 scope 属性变化会更新表达式', async () => {
    const form = createForm()
    const scope = reactive({ $label: 'v1' })
    const wrapper = mountWithForm(form, () => (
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
    ))

    expect(wrapper.find('[data-testid="target"]').attributes('placeholder')).toBe('v1')

    scope.$label = 'v2'
    await nextTick()

    expect(wrapper.find('[data-testid="target"]').attributes('placeholder')).toBe('v2')
  })

  test('useExpressionScope 读取当前作用域', () => {
    const ScopeReader = defineComponent({
      setup() {
        const scope = useExpressionScope()
        return () => <span data-testid="scope">{String(scope.value.$inner)}</span>
      },
    })

    const wrapper = mountWithForm(createForm(), () => (
      <ExpressionScope value={{ $inner: 'inner' }}>
        <ScopeReader />
      </ExpressionScope>
    ))

    expect(wrapper.find('[data-testid="scope"]').text()).toBe('inner')
  })
})
