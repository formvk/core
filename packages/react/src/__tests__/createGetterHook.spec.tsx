import { PopupModel, TableModel } from '@formvk/models'
import { cleanup, render } from '@testing-library/react'

import { PopupContextProvider, TableContextProvider, usePopup, useTable } from '../shared/context'
import { createGetterHook } from '../shared/createGetterHook'

interface CounterState {
  count: number
  label: string
}

const [CounterProvider, useCounter] = createGetterHook<CounterState>('Counter')

afterEach(cleanup)

describe('createGetterHook', () => {
  test('返回 [Provider, useXxx]，支持完整状态 / key / selector 读取', () => {
    function Probe() {
      const state = useCounter()
      const count = useCounter('count')
      const label = useCounter(value => value.label)
      return <div className="probe">{`${state.count}:${count}:${label}`}</div>
    }

    const view = render(
      <CounterProvider value={{ count: 1, label: 'one' }}>
        <Probe />
      </CounterProvider>
    )

    expect(view.container.querySelector('.probe')!.textContent).toBe('1:1:one')
  })

  test('Provider 值更新后读取结果同步更新', () => {
    function Probe() {
      const count = useCounter('count')
      return <div className="probe">{String(count)}</div>
    }

    const view = render(
      <CounterProvider value={{ count: 1, label: 'one' }}>
        <Probe />
      </CounterProvider>
    )
    expect(view.container.querySelector('.probe')!.textContent).toBe('1')

    view.rerender(
      <CounterProvider value={{ count: 2, label: 'two' }}>
        <Probe />
      </CounterProvider>
    )
    expect(view.container.querySelector('.probe')!.textContent).toBe('2')
  })

  test('缺少 Provider 时安全读取返回 undefined，且不执行 selector', () => {
    const selector = vi.fn((state: CounterState) => state.count)

    function Probe() {
      const state = useCounter(true)
      const key = useCounter('count', true)
      const value = useCounter(selector, true)
      const empty = state === undefined && key === undefined && value === undefined
      return <div className="probe">{String(empty)}</div>
    }

    const view = render(<Probe />)

    expect(view.container.querySelector('.probe')!.textContent).toBe('true')
    expect(selector).not.toHaveBeenCalled()
  })

  test('缺少 Provider 时非安全读取抛错并指明 Provider 名称', () => {
    function Probe() {
      useCounter()
      return null
    }

    expect(() => render(<Probe />)).toThrow(
      '[formvk] Counter context is not available. Wrap the component with CounterProvider'
    )
  })

  test('Provider 未传 value 时等同于未注入', () => {
    function Probe() {
      useCounter()
      return null
    }

    expect(() =>
      render(
        <CounterProvider>
          <Probe />
        </CounterProvider>
      )
    ).toThrow('[formvk] Counter context is not available')
  })

  test('不同 createGetterHook 的上下文互相隔离', () => {
    const [, useOther] = createGetterHook<CounterState>('Other')

    function Probe() {
      useOther()
      return null
    }

    expect(() =>
      render(
        <CounterProvider value={{ count: 1, label: 'one' }}>
          <Probe />
        </CounterProvider>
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
      function Probe() {
        const scope = useDeepScope()
        return <div className="probe">{JSON.stringify(scope)}</div>
      }

      const view = render(
        <DeepScopeProvider value={{ theme: { color: 'red', size: 'large' }, tags: ['outer'], locale: 'zh' }}>
          <DeepScopeProvider value={{ theme: { size: 'small' }, tags: ['inner'] }}>
            <Probe />
          </DeepScopeProvider>
        </DeepScopeProvider>
      )

      expect(JSON.parse(view.container.querySelector('.probe')!.textContent!)).toEqual({
        theme: { size: 'small' },
        tags: ['inner'],
        locale: 'zh',
      })
    })

    test('未开启 deep 时内层 Provider 整体替换', () => {
      function Probe() {
        const scope = useReplaceScope()
        return <div className="probe">{JSON.stringify(scope)}</div>
      }

      const view = render(
        <ReplaceScopeProvider value={{ theme: { color: 'red' } }}>
          <ReplaceScopeProvider value={{ theme: { size: 'small' } }}>
            <Probe />
          </ReplaceScopeProvider>
        </ReplaceScopeProvider>
      )

      expect(JSON.parse(view.container.querySelector('.probe')!.textContent!)).toEqual({
        theme: { size: 'small' },
      })
    })

    test('deep: true 时内层未传 value 会重置上下文', () => {
      function Probe() {
        const scope = useDeepScope(true)
        return <div className="probe">{String(scope === undefined)}</div>
      }

      const view = render(
        <DeepScopeProvider value={{ theme: { color: 'red' } }}>
          <DeepScopeProvider>
            <Probe />
          </DeepScopeProvider>
        </DeepScopeProvider>
      )

      expect(view.container.querySelector('.probe')!.textContent).toBe('true')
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

  test('读取重载的返回类型', () => {
    function TypeProbe() {
      expectTypeOf(useTyped()).toEqualTypeOf<BaseState>()
      expectTypeOf(useTyped(true)).toEqualTypeOf<BaseState | undefined>()
      expectTypeOf(useTyped('name')).toEqualTypeOf<string>()
      expectTypeOf(useTyped('name', true)).toEqualTypeOf<string | undefined>()
      expectTypeOf(useTyped(state => state.tags.length)).toEqualTypeOf<number>()
      expectTypeOf(useTyped(state => state.tags.length, true)).toEqualTypeOf<number | undefined>()
      expectTypeOf(useTyped<NarrowState>()).toEqualTypeOf<NarrowState>()
      expectTypeOf(useTyped<NarrowState>(true)).toEqualTypeOf<NarrowState | undefined>()
      return null
    }

    render(
      <TypedProvider value={{ name: 'Ada', tags: [] }}>
        <TypeProbe />
      </TypedProvider>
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

    function Probe() {
      return <div className="probe">{useTable() === table ? 'same' : 'different'}</div>
    }

    const view = render(
      <TableContextProvider value={table}>
        <Probe />
      </TableContextProvider>
    )

    expect(view.container.querySelector('.probe')?.textContent).toBe('same')
  })

  test('usePopup 读取 PopupModel', () => {
    const popup = new PopupModel(async () => undefined)

    function Probe() {
      return <div className="probe">{usePopup() === popup ? 'same' : 'different'}</div>
    }

    const view = render(
      <PopupContextProvider value={popup}>
        <Probe />
      </PopupContextProvider>
    )

    expect(view.container.querySelector('.probe')?.textContent).toBe('same')
  })

  test('缺少 Provider 时非安全读取抛错', () => {
    function Probe() {
      usePopup()
      return null
    }

    expect(() => render(<Probe />)).toThrow('[formvk] Popup context is not available')
  })
})
