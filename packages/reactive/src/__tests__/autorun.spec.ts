import { expect, test, vi } from 'vite-plus/test'

import { autorun, reaction } from '../autorun'
import { reactive } from '../reactive'

test('autorun 立即执行并追踪依赖', () => {
  const state = reactive({ count: 0 })
  const values: number[] = []

  const dispose = autorun(() => {
    values.push(state.count)
  })

  expect(values).toEqual([0])
  state.count = 1
  expect(values).toEqual([0, 1])
  state.count = 2
  expect(values).toEqual([0, 1, 2])

  dispose()
  state.count = 3
  expect(values).toEqual([0, 1, 2])
})

test('autorun 只追踪实际读取的依赖', () => {
  const state = reactive({ a: 1, b: 1 })
  const values: number[] = []

  autorun(() => {
    values.push(state.a)
  })

  state.b = 2
  expect(values).toEqual([1])
  state.a = 2
  expect(values).toEqual([1, 2])
})

test('autorun 追踪嵌套属性', () => {
  const state = reactive({ nested: { value: 1 } })
  const values: number[] = []

  autorun(() => {
    values.push(state.nested.value)
  })

  state.nested.value = 2
  expect(values).toEqual([1, 2])
})

test('autorun 支持嵌套调用', () => {
  const state = reactive({ outer: 0, inner: 0 })
  const values: string[] = []

  autorun(() => {
    values.push(`outer:${state.outer}`)
    autorun(() => {
      values.push(`inner:${state.inner}`)
    })
  })

  expect(values).toEqual(['outer:0', 'inner:0'])
  state.inner = 1
  expect(values).toEqual(['outer:0', 'inner:0', 'inner:1'])
})

test('reaction 首次只执行 tracker', () => {
  const state = reactive({ count: 0 })
  const tracker = vi.fn(() => state.count)
  const subscriber = vi.fn()

  reaction(tracker, subscriber)

  expect(tracker).toHaveBeenCalledTimes(1)
  expect(subscriber).not.toHaveBeenCalled()
})

test('reaction 值变化时触发 subscriber', () => {
  const state = reactive({ count: 0 })
  const calls: Array<[number, number]> = []

  reaction(
    () => state.count,
    (value, oldValue) => {
      calls.push([value, oldValue])
    }
  )

  state.count = 1
  state.count = 2
  expect(calls).toEqual([
    [1, 0],
    [2, 1],
  ])
})

test('reaction 值未变化不触发 subscriber', () => {
  const state = reactive({ count: 0 })
  const subscriber = vi.fn()

  reaction(() => state.count > 10, subscriber)

  state.count = 20
  expect(subscriber).toHaveBeenCalledTimes(1)
  state.count = 30
  expect(subscriber).toHaveBeenCalledTimes(1)
  state.count = 5
  expect(subscriber).toHaveBeenCalledTimes(2)
})

test('reaction 支持自定义 equals', () => {
  const state = reactive({ count: 0 })
  const subscriber = vi.fn()

  reaction(() => ({ positive: state.count > 0 }), subscriber, {
    equals: (oldValue, newValue) => oldValue.positive === newValue.positive,
  })

  state.count = 1
  expect(subscriber).toHaveBeenCalledTimes(1)
  state.count = 2
  expect(subscriber).toHaveBeenCalledTimes(1)
  state.count = -1
  expect(subscriber).toHaveBeenCalledTimes(2)
})

test('reaction 支持 fireImmediately', () => {
  const state = reactive({ count: 0 })
  const subscriber = vi.fn()

  reaction(() => state.count, subscriber, { fireImmediately: true })

  expect(subscriber).toHaveBeenCalledWith(0, 0)
  state.count = 1
  expect(subscriber).toHaveBeenCalledWith(1, 0)
  expect(subscriber).toHaveBeenCalledTimes(2)
})

test('reaction 不收集 subscriber 中的依赖', () => {
  const state = reactive({ count: 0, other: 0 })
  const tracker = vi.fn(() => state.count)
  const subscriber = vi.fn(() => state.other)

  reaction(tracker, subscriber)

  state.other = 1
  expect(tracker).toHaveBeenCalledTimes(1)
  expect(subscriber).not.toHaveBeenCalled()

  state.count = 1
  expect(tracker).toHaveBeenCalledTimes(2)
  expect(subscriber).toHaveBeenCalledTimes(1)
})

test('reaction dispose 后不再响应', () => {
  const state = reactive({ count: 0 })
  const subscriber = vi.fn()

  const dispose = reaction(() => state.count, subscriber)
  dispose()

  state.count = 1
  expect(subscriber).not.toHaveBeenCalled()
})

test('reaction 不传 subscriber 时变化只重跑 tracker，不抛错', () => {
  const state = reactive({ count: 0 })
  const tracker = vi.fn(() => state.count)

  const dispose = reaction(tracker)
  expect(tracker).toHaveBeenCalledTimes(1)

  state.count = 1
  expect(tracker).toHaveBeenCalledTimes(2)

  dispose()
})

test('autorun.memo 不传 deps 时只计算一次并复用结果', () => {
  const state = reactive({ count: 0 })
  const values: number[] = []
  const callback = vi.fn(() => 10)
  const dispose = autorun(() => {
    const memo = autorun.memo(callback)
    values.push(state.count + memo)
  })

  expect(values).toEqual([10])
  state.count = 1
  state.count = 2
  expect(values).toEqual([10, 11, 12])
  expect(callback).toHaveBeenCalledTimes(1)

  dispose()
})

test('autorun.memo 在 deps 变化时重新计算', () => {
  const state = reactive({ count: 0, step: 1 })
  const values: number[] = []
  autorun(() => {
    const memo = autorun.memo(() => state.step * 10, [state.step])
    values.push(memo + state.count)
  })

  state.count = 1
  state.count = 2
  expect(values).toEqual([10, 11, 12])

  state.step = 2
  expect(values).toEqual([10, 11, 12, 22])
})

test('autorun.memo / autorun.effect 必须在 autorun 回调内使用', () => {
  expect(() => autorun.memo(() => 1)).toThrow()
  expect(() => autorun.effect(() => {})).toThrow()
})

test('autorun.effect 在微任务中执行且不追踪回调内的读取', async () => {
  const state = reactive({ count: 0, other: 0 })
  const values: number[] = []
  const reads: number[] = []
  const callback = vi.fn(() => {
    reads.push(state.other)
  })
  const dispose = autorun(() => {
    values.push(state.count)
    autorun.effect(callback, [])
  })

  expect(callback).not.toHaveBeenCalled()
  await Promise.resolve()
  expect(callback).toHaveBeenCalledTimes(1)
  expect(reads).toEqual([0])

  state.count = 1
  state.other = 1
  await Promise.resolve()
  expect(callback).toHaveBeenCalledTimes(1)
  expect(values).toEqual([0, 1])

  dispose()
})

test('autorun.effect 的 deps 变化时重新执行并清理上一次副作用', async () => {
  const state = reactive({ dep: 0 })
  const runs: number[] = []
  const disposers: number[] = []
  const dispose = autorun(() => {
    autorun.effect(() => {
      const dep = state.dep
      runs.push(dep)
      return () => disposers.push(dep)
    }, [state.dep])
  })

  await Promise.resolve()
  expect(runs).toEqual([0])
  expect(disposers).toEqual([])

  state.dep = 1
  await Promise.resolve()
  expect(runs).toEqual([0, 1])
  expect(disposers).toEqual([0])

  dispose()
  expect(disposers).toEqual([0, 1])
})

test('autorun.effect 不传 deps 时每次重跑都执行', async () => {
  const state = reactive({ count: 0 })
  const values: number[] = []
  const callback = vi.fn()
  autorun(() => {
    values.push(state.count)
    autorun.effect(callback)
  })

  await Promise.resolve()
  expect(callback).toHaveBeenCalledTimes(1)

  state.count = 1
  await Promise.resolve()
  expect(callback).toHaveBeenCalledTimes(2)

  state.count = 2
  await Promise.resolve()
  expect(callback).toHaveBeenCalledTimes(3)
  expect(values).toEqual([0, 1, 2])
})

test('autorun.effect 同步连续重跑只保留最后一轮，不重复触发也不泄漏中间轮次的 dispose', async () => {
  const state = reactive({ dep: 0 })
  const runs: number[] = []
  const disposers: number[] = []
  const dispose = autorun(() => {
    autorun.effect(() => {
      const dep = state.dep
      runs.push(dep)
      return () => disposers.push(dep)
    }, [state.dep])
  })

  await Promise.resolve()
  expect(runs).toEqual([0])

  // 同一同步栈内连续变更：中间轮次（dep=1）的微任务回调必须被取消，
  // 已执行的首轮（dep=0）则同步回收其 dispose
  state.dep = 1
  state.dep = 2
  expect(runs).toEqual([0])
  await Promise.resolve()
  expect(runs).toEqual([0, 2])
  expect(disposers).toEqual([0])

  // 从未执行的中间轮次不产生 dispose；只有最后一轮在销毁时回收
  dispose()
  expect(disposers).toEqual([0, 2])
})
