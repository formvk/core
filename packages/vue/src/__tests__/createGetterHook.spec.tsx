import { PopupModel, TableModel } from '@formvk/models'
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick, shallowRef } from 'vue'
import type { ComputedRef } from 'vue'

import { PopupContextProvider, TableContextProvider, usePopup, useTable } from '../shared/context'
import { createGetterHook } from '../shared/createGetterHook'

interface CounterState {
  count: number
  label: string
}

const [CounterProvider, useCounter] = createGetterHook<CounterState>('Counter')

describe('createGetterHook', () => {
  test('返回 [Provider, useXxx]，支持完整状态 / key / selector 读取', () => {
    const Probe = defineComponent({
      setup() {
        const state = useCounter()
        const count = useCounter('count')
        const label = useCounter(value => value.label)
        return () => <div class="probe">{`${state.value.count}:${count.value}:${label.value}`}</div>
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () => (
            <CounterProvider value={{ count: 1, label: 'one' }}>
              <Probe />
            </CounterProvider>
          )
        },
      })
    )

    expect(wrapper.find('.probe').text()).toBe('1:1:one')
  })

  test('Provider 值替换后 ComputedRef 同步更新', async () => {
    const stateRef = shallowRef<CounterState>({ count: 1, label: 'one' })

    const Probe = defineComponent({
      setup() {
        const count = useCounter('count')
        return () => <div class="probe">{String(count.value)}</div>
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () => (
            <CounterProvider value={stateRef.value}>
              <Probe />
            </CounterProvider>
          )
        },
      })
    )
    expect(wrapper.find('.probe').text()).toBe('1')

    stateRef.value = { count: 2, label: 'two' }
    await nextTick()
    expect(wrapper.find('.probe').text()).toBe('2')
  })

  test('缺少 Provider 时安全读取返回 undefined，且不执行 selector', () => {
    const selector = vi.fn((state: CounterState) => state.count)

    const Probe = defineComponent({
      setup() {
        const state = useCounter(true)
        const key = useCounter('count', true)
        const value = useCounter(selector, true)
        return () => (
          <div class="probe">
            {String(state.value === undefined && key.value === undefined && value.value === undefined)}
          </div>
        )
      },
    })

    const wrapper = mount(Probe)

    expect(wrapper.find('.probe').text()).toBe('true')
    expect(selector).not.toHaveBeenCalled()
  })

  test('缺少 Provider 时非安全读取在取值时抛错并指明 Provider 名称', () => {
    const Probe = defineComponent({
      setup() {
        const state = useCounter()
        return () => <div>{String(state.value.count)}</div>
      },
    })

    expect(() => mount(Probe)).toThrow(
      '[formvk] Counter context is not available. Wrap the component with CounterProvider'
    )
  })

  test('Provider 未传 value 时等同于未注入', () => {
    const Probe = defineComponent({
      setup() {
        const state = useCounter()
        return () => <div>{String(state.value.count)}</div>
      },
    })

    expect(() =>
      mount(
        defineComponent({
          setup() {
            return () => (
              <CounterProvider>
                <Probe />
              </CounterProvider>
            )
          },
        })
      )
    ).toThrow('[formvk] Counter context is not available')
  })

  test('不同 createGetterHook 的上下文互相隔离', () => {
    const [, useOther] = createGetterHook<CounterState>('Other')

    const Probe = defineComponent({
      setup() {
        const state = useOther()
        return () => <div>{String(state.value.count)}</div>
      },
    })

    expect(() =>
      mount(
        defineComponent({
          setup() {
            return () => (
              <CounterProvider value={{ count: 1, label: 'one' }}>
                <Probe />
              </CounterProvider>
            )
          },
        })
      )
    ).toThrow('[formvk] Other context is not available')
  })

  describe('deep 合并', () => {
    interface ScopeState {
      theme?: { color?: string; size?: string }
      tags?: string[]
      locale?: string
    }

    const [DeepScopeProvider, useDeepScope] = createGetterHook<ScopeState>('DeepScope', true)
    const [ReplaceScopeProvider, useReplaceScope] = createGetterHook<ScopeState>('ReplaceScope')

    test('deep: true 时嵌套 Provider 惰性合并，内层同名键优先', () => {
      const Probe = defineComponent({
        setup() {
          const scope = useDeepScope()
          return () => <div class="probe">{JSON.stringify(scope.value)}</div>
        },
      })

      const wrapper = mount(
        defineComponent({
          setup() {
            return () => (
              <DeepScopeProvider value={{ theme: { color: 'red', size: 'large' }, tags: ['outer'], locale: 'zh' }}>
                <DeepScopeProvider value={{ theme: { size: 'small' }, tags: ['inner'] }}>
                  <Probe />
                </DeepScopeProvider>
              </DeepScopeProvider>
            )
          },
        })
      )

      expect(JSON.parse(wrapper.find('.probe').text())).toEqual({
        theme: { size: 'small' },
        tags: ['inner'],
        locale: 'zh',
      })
    })

    test('未开启 deep 时内层 Provider 整体替换', () => {
      const Probe = defineComponent({
        setup() {
          const scope = useReplaceScope()
          return () => <div class="probe">{JSON.stringify(scope.value)}</div>
        },
      })

      const wrapper = mount(
        defineComponent({
          setup() {
            return () => (
              <ReplaceScopeProvider value={{ theme: { color: 'red' } }}>
                <ReplaceScopeProvider value={{ theme: { size: 'small' } }}>
                  <Probe />
                </ReplaceScopeProvider>
              </ReplaceScopeProvider>
            )
          },
        })
      )

      expect(JSON.parse(wrapper.find('.probe').text())).toEqual({
        theme: { size: 'small' },
      })
    })

    test('deep: true 时内层未传 value 会重置上下文', () => {
      const Probe = defineComponent({
        setup() {
          const scope = useDeepScope(true)
          return () => <div class="probe">{String(scope.value === undefined)}</div>
        },
      })

      const wrapper = mount(
        defineComponent({
          setup() {
            return () => (
              <DeepScopeProvider value={{ theme: { color: 'red' } }}>
                <DeepScopeProvider>
                  <Probe />
                </DeepScopeProvider>
              </DeepScopeProvider>
            )
          },
        })
      )

      expect(wrapper.find('.probe').text()).toBe('true')
    })

    test('deep: true 时外层值变化会同步到合并结果', async () => {
      const outerRef = shallowRef<ScopeState>({ theme: { color: 'red' } })
      const Probe = defineComponent({
        setup() {
          const scope = useDeepScope()
          return () => <div class="probe">{scope.value.theme?.color}</div>
        },
      })

      const wrapper = mount(
        defineComponent({
          setup() {
            return () => (
              <DeepScopeProvider value={outerRef.value}>
                <DeepScopeProvider value={{ locale: 'zh' }}>
                  <Probe />
                </DeepScopeProvider>
              </DeepScopeProvider>
            )
          },
        })
      )
      expect(wrapper.find('.probe').text()).toBe('red')

      outerRef.value = { theme: { color: 'blue' } }
      await nextTick()
      expect(wrapper.find('.probe').text()).toBe('blue')
    })
  })
})

describe('createGetterHook types', () => {
  interface BaseState {
    name: string
    tags: string[]
  }
  interface NarrowState extends BaseState {
    extra: number
  }

  const [TypedProvider, useTyped] = createGetterHook<BaseState>('Typed')

  test('读取重载返回 ComputedRef', () => {
    const TypeProbe = defineComponent({
      setup() {
        expectTypeOf(useTyped()).toEqualTypeOf<ComputedRef<BaseState>>()
        expectTypeOf(useTyped(true)).toEqualTypeOf<ComputedRef<BaseState | undefined>>()
        expectTypeOf(useTyped('name')).toEqualTypeOf<ComputedRef<string>>()
        expectTypeOf(useTyped('name', true)).toEqualTypeOf<ComputedRef<string | undefined>>()
        expectTypeOf(useTyped(state => state.tags.length)).toEqualTypeOf<ComputedRef<number>>()
        expectTypeOf(useTyped(state => state.tags.length, true)).toEqualTypeOf<ComputedRef<number | undefined>>()
        expectTypeOf(useTyped<NarrowState>()).toEqualTypeOf<ComputedRef<NarrowState>>()
        expectTypeOf(useTyped<NarrowState>(true)).toEqualTypeOf<ComputedRef<NarrowState | undefined>>()
        return () => null
      },
    })

    mount(
      defineComponent({
        setup() {
          return () => (
            <TypedProvider value={{ name: 'Ada', tags: [] }}>
              <TypeProbe />
            </TypedProvider>
          )
        },
      })
    )
  })

  test('Provider 的 value 受 State 约束', () => {
    // @ts-expect-error value 必须符合 State
    const element = <TypedProvider value={{ name: 'Ada' }} />
    expect(element).toBeTruthy()
  })

  test('非法泛型与 key 被类型系统拒绝', () => {
    const check = () => {
      // @ts-expect-error 泛型必须是 State 的子类型
      useTyped<{ other: number }>()
      // @ts-expect-error key 必须存在于 State 上
      useTyped('missing')
    }

    expect(check).toBeTypeOf('function')
  })
})

describe('内置模型上下文', () => {
  test('useTable 读取 TableModel', () => {
    const table = new TableModel({ auto: false })
    const Probe = defineComponent({
      setup() {
        const current = useTable()
        return () => <div class="probe">{current.value === table ? 'same' : 'different'}</div>
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () => (
            <TableContextProvider value={table}>
              <Probe />
            </TableContextProvider>
          )
        },
      })
    )

    expect(wrapper.find('.probe').text()).toBe('same')
  })

  test('usePopup 读取 PopupModel', () => {
    const popup = new PopupModel(async () => undefined)
    const Probe = defineComponent({
      setup() {
        const current = usePopup()
        return () => <div class="probe">{current.value === popup ? 'same' : 'different'}</div>
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () => (
            <PopupContextProvider value={popup}>
              <Probe />
            </PopupContextProvider>
          )
        },
      })
    )

    expect(wrapper.find('.probe').text()).toBe('same')
  })

  test('缺少 Provider 时非安全读取抛错', () => {
    const Probe = defineComponent({
      setup() {
        const popup = usePopup()
        return () => <div>{String(popup.value.visible)}</div>
      },
    })

    expect(() => mount(Probe)).toThrow('[formvk] Popup context is not available')
  })
})
