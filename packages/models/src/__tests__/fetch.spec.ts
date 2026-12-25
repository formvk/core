import { autorun } from '@formvk/reactive'

import { FetchError, createFetch, isFetchError } from '..'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function flush() {
  for (let index = 0; index < 6; index++) {
    await Promise.resolve()
  }
}

describe('createFetch 基础', () => {
  test('默认不自动请求，仅 auto: true 时 onMount 使用 initialParams 执行', async () => {
    const service = vi.fn(async (id: number) => `user-${id}`)
    const model = createFetch(service, { initialParams: 1 })
    model.onMount()
    await flush()
    expect(service).not.toHaveBeenCalled()
    expect(model.status).toBe('idle')
    expect(model.data).toBeUndefined()

    const autoService = vi.fn(async (id: number) => `user-${id}`)
    const autoModel = createFetch(autoService, { auto: true, initialParams: 2 })
    autoModel.onMount()
    await flush()
    expect(autoService).toHaveBeenCalledWith(2, expect.objectContaining({ attempt: 1 }))
    expect(autoModel.data).toBe('user-2')
    expect(autoModel.status).toBe('success')
    autoModel.onUnmount()
  })

  test('execute 状态流转与 refresh / mutate / reset', async () => {
    let calls = 0
    const service = vi.fn(async (params: { id: number }, context: { attempt: number }) => ({
      value: `${params.id}-${++calls}-${context.attempt}`,
    }))
    const model = createFetch(service, { initialData: { value: 'init' } })
    expect(model.status).toBe('idle')
    expect(model.data).toEqual({ value: 'init' })

    const pending = model.execute({ id: 1 })
    expect(model.loading).toBe(true)
    expect(model.status).toBe('pending')
    await expect(pending).resolves.toEqual({ value: '1-1-1' })
    expect(model.loading).toBe(false)
    expect(model.status).toBe('success')
    expect(model.params).toEqual({ id: 1 })

    await model.refresh()
    expect(service).toHaveBeenCalledTimes(2)
    expect(service.mock.calls[1][0]).toEqual({ id: 1 })

    model.mutate(prev => ({ value: `${prev?.value}-mutated` }))
    expect(model.data).toEqual({ value: '1-2-1-mutated' })
    expect(model.status).toBe('success')

    model.reset()
    expect(model.data).toEqual({ value: 'init' })
    expect(model.status).toBe('idle')
    expect(model.error).toBeNull()
    expect(model.params).toBeUndefined()
  })

  test('状态变化可被 autorun 追踪', async () => {
    const service = vi.fn(async () => 42)
    const model = createFetch(service)
    const seen: Array<[number | undefined, string, boolean]> = []
    const dispose = autorun(() => {
      seen.push([model.data, model.status, model.loading])
    })
    await model.execute()
    dispose()
    expect(seen).toContainEqual([42, 'success', false])
    expect(seen.some(([, status]) => status === 'pending')).toBe(true)
  })

  test('keepPreviousData 为 false 时新请求开始重置 data', async () => {
    let resolveSecond!: (value: string) => void
    const service = vi
      .fn()
      .mockResolvedValueOnce('first')
      .mockImplementationOnce(() => new Promise<string>(resolve => (resolveSecond = resolve)))
    const model = createFetch(service, { keepPreviousData: false })
    await model.execute()
    expect(model.data).toBe('first')
    const pending = model.execute()
    expect(model.data).toBeUndefined()
    resolveSecond('second')
    await pending
    expect(model.data).toBe('second')
  })

  test('模型级 signal 中止全部请求且后续 execute 直接取消', async () => {
    const controller = new AbortController()
    const signals: AbortSignal[] = []
    const service = vi.fn(
      (_params: number, context) =>
        new Promise<number>((_resolve, reject) => {
          signals.push(context.signal)
          context.signal.addEventListener('abort', () => reject(new Error('service aborted')))
        })
    )
    const model = createFetch(service, { mode: 'parallel', signal: controller.signal })
    const a = model.execute(1)
    const b = model.execute(2)
    controller.abort()
    await expect(a).rejects.toMatchObject({ code: 'CANCELED', reason: 'signal' })
    await expect(b).rejects.toMatchObject({ code: 'CANCELED', reason: 'signal' })
    expect(signals.every(signal => signal.aborted)).toBe(true)
    expect(model.loading).toBe(false)
    await expect(model.execute(3)).rejects.toMatchObject({ code: 'CANCELED', reason: 'signal' })
  })
})

describe('createFetch 并发', () => {
  test('latest 取消旧请求、忽略迟到响应且 loading 不提前复位', async () => {
    const calls: Array<{ signal: AbortSignal; task: ReturnType<typeof deferred<number>> }> = []
    const service = vi.fn((_id: number, context) => {
      const task = deferred<number>()
      calls.push({ signal: context.signal, task })
      return task.promise
    })
    const onCancel = vi.fn()
    const model = createFetch(service, { mode: 'latest', onCancel })

    const first = model.execute(1)
    const second = model.execute(2)
    expect(calls[0].signal.aborted).toBe(true)
    await expect(first).rejects.toMatchObject({ code: 'CANCELED', reason: 'superseded' })
    expect(model.loading).toBe(true)

    calls[0].task.resolve(100)
    await flush()
    expect(model.data).toBeUndefined()

    calls[1].task.resolve(200)
    await expect(second).resolves.toBe(200)
    expect(model.loading).toBe(false)
    expect(model.data).toBe(200)
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(isFetchError(await first.catch(error => error), 'CANCELED')).toBe(true)
  })

  test('parallel 并发执行，各自 resolve，状态只由最后发起的请求写入', async () => {
    const tasks: Array<ReturnType<typeof deferred<number>>> = []
    const service = vi.fn((_id: number) => {
      const task = deferred<number>()
      tasks.push(task)
      return task.promise
    })
    const model = createFetch(service, { mode: 'parallel' })

    const first = model.execute(1)
    const second = model.execute(2)
    expect(model.pendingCount).toBe(2)
    expect(model.params).toBe(2)

    tasks[1].resolve(20)
    await expect(second).resolves.toBe(20)
    expect(model.data).toBe(20)
    expect(model.loading).toBe(true)

    tasks[0].resolve(10)
    await expect(first).resolves.toBe(10)
    expect(model.data).toBe(20)
    expect(model.loading).toBe(false)
    expect(model.pendingCount).toBe(0)
  })

  test('queue 串行执行，失败不阻塞后续，cancel 清空队列', async () => {
    const calls: Array<{ id: number; task: ReturnType<typeof deferred<number>> }> = []
    const service = vi.fn((id: number) => {
      const task = deferred<number>()
      calls.push({ id, task })
      return task.promise
    })
    const model = createFetch(service, { mode: 'queue' })

    const first = model.execute(1)
    const second = model.execute(2)
    expect(service).toHaveBeenCalledTimes(1)
    expect(model.queuedCount).toBe(1)
    expect(model.pendingCount).toBe(2)
    expect(model.loading).toBe(true)

    calls[0].task.reject(new Error('fail-1'))
    await expect(first).rejects.toThrow('fail-1')
    await flush()
    expect(service).toHaveBeenCalledTimes(2)
    expect(calls[1].id).toBe(2)

    calls[1].task.resolve(2)
    await expect(second).resolves.toBe(2)
    expect(model.data).toBe(2)
    expect(model.status).toBe('success')
    expect(model.error).toBeNull()

    const third = model.execute(3)
    const fourth = model.execute(4)
    expect(model.queuedCount).toBe(1)
    model.cancel()
    await expect(third).rejects.toMatchObject({ code: 'CANCELED', reason: 'manual' })
    await expect(fourth).rejects.toMatchObject({ code: 'CANCELED', reason: 'manual' })
    expect(model.pendingCount).toBe(0)
    expect(model.queuedCount).toBe(0)
    expect(model.loading).toBe(false)
    calls[2]?.task.resolve(3)
  })

  test('dedupe 合并同 key 请求，单 waiter 取消不影响其他 waiter，force 绕过', async () => {
    const task = deferred<number>()
    const service = vi.fn((_params: { id: number }, _context) => task.promise)
    const model = createFetch(service, { dedupe: true, mode: 'parallel' })

    const first = model.execute({ id: 1 })
    const second = model.execute({ id: 1 })
    const controller = new AbortController()
    const third = model.execute({ id: 1 }, { signal: controller.signal })
    expect(service).toHaveBeenCalledTimes(1)

    controller.abort()
    await expect(third).rejects.toMatchObject({ code: 'CANCELED', reason: 'signal' })
    task.resolve(10)
    await expect(first).resolves.toBe(10)
    await expect(second).resolves.toBe(10)

    const nextTask = deferred<number>()
    service.mockImplementationOnce(() => nextTask.promise)
    const forced = model.execute({ id: 1 }, { force: true })
    expect(service).toHaveBeenCalledTimes(2)
    nextTask.resolve(20)
    await expect(forced).resolves.toBe(20)
    expect(model.data).toBe(20)
  })

  test('dedupe 最后一个等待者取消时 abort 底层任务并触发 onCancel', async () => {
    const task = deferred<number>()
    let serviceSignal: AbortSignal | undefined
    const onCancel = vi.fn()
    const service = vi.fn((_params: number, context) => {
      serviceSignal = context.signal
      return task.promise
    })
    const model = createFetch(service, { dedupe: true, onCancel })
    const controller = new AbortController()
    const pending = model.execute(1, { signal: controller.signal })
    controller.abort()
    await expect(pending).rejects.toMatchObject({ code: 'CANCELED', reason: 'signal' })
    expect(serviceSignal?.aborted).toBe(true)
    expect(model.pendingCount).toBe(0)
    expect(model.loading).toBe(false)
    expect(onCancel).toHaveBeenCalledTimes(1)
    task.reject(new Error('late'))
    await flush()
  })
})

describe('createFetch 超时与重试', () => {
  test('retry 指数退避并触发 onRetry', async () => {
    vi.useFakeTimers()
    try {
      const service = vi
        .fn()
        .mockRejectedValueOnce(new Error('e1'))
        .mockRejectedValueOnce(new Error('e2'))
        .mockResolvedValueOnce('ok')
      const onRetry = vi.fn()
      const model = createFetch(service, {
        retry: { times: 2, delay: 100, factor: 2 },
        onRetry,
      })
      const pending = model.execute()
      await vi.advanceTimersByTimeAsync(0)
      expect(service).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(100)
      expect(service).toHaveBeenCalledTimes(2)
      expect(onRetry.mock.calls[0][1]).toMatchObject({ attempt: 1, nextAttempt: 2, delay: 100 })

      await vi.advanceTimersByTimeAsync(200)
      expect(service).toHaveBeenCalledTimes(3)
      expect(onRetry.mock.calls[1][1]).toMatchObject({ attempt: 2, nextAttempt: 3, delay: 200 })

      await expect(pending).resolves.toBe('ok')
      expect(model.data).toBe('ok')
    } finally {
      vi.useRealTimers()
    }
  })

  test('retryIf 返回 false 时不重试，原始错误透传', async () => {
    const error = new Error('business error')
    const service = vi.fn().mockRejectedValue(error)
    const model = createFetch(service, {
      retry: { times: 3, delay: 0, retryIf: () => false },
    })
    await expect(model.execute()).rejects.toBe(error)
    expect(service).toHaveBeenCalledTimes(1)
    expect(model.error).toBe(error)
    expect(model.status).toBe('error')
  })

  test('重试等待期间取消立即结束且不再重试', async () => {
    vi.useFakeTimers()
    try {
      const service = vi.fn(async () => {
        throw new Error('fail')
      })
      const model = createFetch(service, { retry: { times: 3, delay: 100 } })
      const pending = model.execute()
      await vi.advanceTimersByTimeAsync(0)
      expect(service).toHaveBeenCalledTimes(1)

      model.cancel()
      await expect(pending).rejects.toMatchObject({ code: 'CANCELED', reason: 'manual' })
      await vi.advanceTimersByTimeAsync(1000)
      expect(service).toHaveBeenCalledTimes(1)
      expect(model.loading).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  test('timeout 单次超时 abort 并允许重试，service 忽略 signal 也能及时失败', async () => {
    vi.useFakeTimers()
    try {
      let calls = 0
      const signals: AbortSignal[] = []
      const service = vi.fn((_params: void, context) => {
        signals.push(context.signal)
        calls += 1
        return calls === 1 ? new Promise<never>(() => {}) : Promise.resolve('ok')
      })
      const model = createFetch(service, { timeout: 50, retry: { times: 1, delay: 0 } })
      const pending = model.execute()
      await vi.advanceTimersByTimeAsync(50)
      expect(signals[0].aborted).toBe(true)
      await vi.advanceTimersByTimeAsync(0)
      expect(service).toHaveBeenCalledTimes(2)
      await expect(pending).resolves.toBe('ok')
      expect(model.data).toBe('ok')
    } finally {
      vi.useRealTimers()
    }
  })

  test('未重试的超时写入 TIMEOUT 错误状态', async () => {
    vi.useFakeTimers()
    try {
      const model = createFetch(() => new Promise<never>(() => {}), { timeout: 20 })
      const pending = model.execute()
      const outcome = pending.catch(reason => reason)
      await vi.advanceTimersByTimeAsync(20)
      const error = await outcome
      expect(error).toBeInstanceOf(FetchError)
      expect(isFetchError(error, 'TIMEOUT')).toBe(true)
      expect(model.error).toBeInstanceOf(FetchError)
      expect(model.status).toBe('error')
      expect(model.loading).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('createFetch 缓存', () => {
  test('新鲜命中、stale 重验证、过期、mutate 与 clearCache', async () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
      let value = 1
      const service = vi.fn(async (_params: { id: number }) => value++)
      const onCacheHit = vi.fn()
      const model = createFetch(service, {
        cacheTime: 1000,
        staleTime: 500,
        onCacheHit,
      })

      await expect(model.execute({ id: 1 })).resolves.toBe(1)
      expect(service).toHaveBeenCalledTimes(1)

      await expect(model.execute({ id: 1 })).resolves.toBe(1)
      expect(service).toHaveBeenCalledTimes(1)
      expect(onCacheHit).toHaveBeenCalledTimes(1)

      model.mutate(10)
      expect(model.data).toBe(10)
      await expect(model.execute({ id: 1 })).resolves.toBe(10)
      expect(service).toHaveBeenCalledTimes(1)

      vi.advanceTimersByTime(600)
      const stalePending = model.execute({ id: 1 })
      expect(model.data).toBe(10)
      await expect(stalePending).resolves.toBe(2)
      expect(service).toHaveBeenCalledTimes(2)

      await expect(model.refresh()).resolves.toBe(3)
      expect(service).toHaveBeenCalledTimes(3)

      vi.advanceTimersByTime(1001)
      await expect(model.execute({ id: 1 })).resolves.toBe(4)
      expect(service).toHaveBeenCalledTimes(4)

      model.clearCache()
      await expect(model.execute({ id: 1 })).resolves.toBe(5)
      expect(service).toHaveBeenCalledTimes(5)
    } finally {
      vi.useRealTimers()
    }
  })

  test('transform 写入状态前执行，支持自定义 key 与 clearCache(key)', async () => {
    const service = vi.fn(async (params: { id: number }) => `raw-${params.id}`)
    const model = createFetch(service, {
      transform: data => `transformed-${String(data)}`,
      cacheTime: 1000,
      staleTime: 1000,
      key: params => `user:${params.id}`,
    })
    await expect(model.execute({ id: 1 })).resolves.toBe('transformed-raw-1')
    await expect(model.execute({ id: 1 })).resolves.toBe('transformed-raw-1')
    expect(service).toHaveBeenCalledTimes(1)

    model.clearCache('user:1')
    await model.execute({ id: 1 })
    expect(service).toHaveBeenCalledTimes(2)
  })

  test('maxCacheSize 按 LRU 淘汰缓存', async () => {
    const service = vi.fn(async (id: number) => id)
    const model = createFetch(service, {
      cacheTime: 1000,
      staleTime: 1000,
      maxCacheSize: 2,
    })
    await model.execute(1)
    await model.execute(2)
    await model.execute(1)
    await model.execute(3)
    await model.execute(1)
    expect(service).toHaveBeenCalledTimes(3)

    await model.execute(2)
    expect(service).toHaveBeenCalledTimes(4)
  })
})

describe('createFetch 防抖与轮询', () => {
  test('debounce 合并窗口内多次调用，force 跳过并取消等待批次', async () => {
    vi.useFakeTimers()
    try {
      const service = vi.fn(async (value: string) => value.toUpperCase())
      const model = createFetch(service, { debounce: 100 })
      const first = model.execute('a')
      const second = model.execute('b')
      expect(model.debouncing).toBe(true)
      expect(model.loading).toBe(false)
      expect(model.status).toBe('pending')
      expect(service).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(100)
      expect(service).toHaveBeenCalledTimes(1)
      expect(service).toHaveBeenCalledWith('b', expect.anything())
      await expect(first).resolves.toBe('B')
      await expect(second).resolves.toBe('B')
      expect(model.debouncing).toBe(false)
      expect(model.loading).toBe(false)

      const pending = model.execute('c')
      const forced = model.execute('d', { force: true })
      await expect(pending).rejects.toMatchObject({ code: 'CANCELED', reason: 'superseded' })
      await expect(forced).resolves.toBe('D')
      expect(service).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })

  test('debounce 等待期间 cancel 拒绝全部等待者', async () => {
    vi.useFakeTimers()
    try {
      const service = vi.fn(async () => 'ok')
      const model = createFetch(service, { debounce: 100 })
      const pending = model.execute()
      model.cancel()
      await expect(pending).rejects.toMatchObject({ code: 'CANCELED', reason: 'manual' })
      expect(model.debouncing).toBe(false)
      await vi.advanceTimersByTimeAsync(1000)
      expect(service).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  test('polling 在成功执行后按间隔刷新，stopPolling 后停止', async () => {
    vi.useFakeTimers()
    try {
      let count = 0
      const service = vi.fn(async () => ++count)
      const model = createFetch(service, { polling: 100 })
      expect(model.isPolling).toBe(true)
      await model.execute()
      expect(model.data).toBe(1)

      await vi.advanceTimersByTimeAsync(100)
      expect(service).toHaveBeenCalledTimes(2)
      expect(model.data).toBe(2)

      await vi.advanceTimersByTimeAsync(100)
      expect(service).toHaveBeenCalledTimes(3)
      expect(model.data).toBe(3)

      model.stopPolling()
      expect(model.isPolling).toBe(false)
      await vi.advanceTimersByTimeAsync(1000)
      expect(service).toHaveBeenCalledTimes(3)
    } finally {
      vi.useRealTimers()
    }
  })

  test('polling 失败默认停止，retryOnError 为 true 时继续', async () => {
    vi.useFakeTimers()
    try {
      const service = vi
        .fn()
        .mockResolvedValueOnce(1)
        .mockRejectedValueOnce(new Error('poll fail'))
        .mockResolvedValueOnce(2)
      const model = createFetch(service, { polling: { interval: 100 } })
      await model.execute()
      await vi.advanceTimersByTimeAsync(100)
      expect(service).toHaveBeenCalledTimes(2)
      expect(model.isPolling).toBe(false)
      expect(model.status).toBe('error')
      await vi.advanceTimersByTimeAsync(500)
      expect(service).toHaveBeenCalledTimes(2)

      const service2 = vi
        .fn()
        .mockResolvedValueOnce(1)
        .mockRejectedValueOnce(new Error('poll fail'))
        .mockResolvedValueOnce(3)
      const model2 = createFetch(service2, { polling: { interval: 100, retryOnError: true } })
      await model2.execute()
      await vi.advanceTimersByTimeAsync(100)
      expect(service2).toHaveBeenCalledTimes(2)
      expect(model2.isPolling).toBe(true)
      await vi.advanceTimersByTimeAsync(100)
      expect(service2).toHaveBeenCalledTimes(3)
      expect(model2.data).toBe(3)

      model2.onUnmount()
      expect(model2.isPolling).toBe(false)
      await vi.advanceTimersByTimeAsync(1000)
      expect(service2).toHaveBeenCalledTimes(3)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('createFetch 生命周期与信号', () => {
  test('生命周期钩子顺序、缓存命中钩子、取消钩子与 transform 异常', async () => {
    const events: string[] = []
    const service = vi.fn(async (params: string) => `raw-${params}`)
    const model = createFetch(service, {
      transform: data => `transformed-${String(data)}`,
      cacheTime: 1000,
      staleTime: 1000,
      onBefore: () => {
        events.push('before')
      },
      onSuccess: () => {
        events.push('success')
      },
      onError: () => {
        events.push('error')
      },
      onFinally: info => {
        events.push(`finally:${info.status}`)
      },
      onCacheHit: () => {
        events.push('cache')
      },
    })
    await model.execute('a')
    expect(events).toEqual(['before', 'success', 'finally:success'])
    expect(model.data).toBe('transformed-raw-a')

    events.length = 0
    await model.execute('a')
    expect(events).toEqual(['cache'])

    const cancelEvents: string[] = []
    const cancelService = vi.fn(
      (_params: number, context) =>
        new Promise<number>((_resolve, reject) => {
          context.signal.addEventListener('abort', () => reject(new Error('service aborted')))
        })
    )
    const cancelModel = createFetch(cancelService, {
      onCancel: () => cancelEvents.push('cancel'),
      onFinally: info => cancelEvents.push(`finally:${info.status}`),
    })
    const pending = cancelModel.execute(1)
    cancelModel.cancel()
    await expect(pending).rejects.toMatchObject({ code: 'CANCELED' })
    expect(cancelEvents).toEqual(['cancel', 'finally:canceled'])

    const onError = vi.fn()
    const badModel = createFetch(async () => 1, {
      transform: () => {
        throw new Error('bad transform')
      },
      onError,
    })
    await expect(badModel.execute()).rejects.toThrow('bad transform')
    expect(onError).toHaveBeenCalledTimes(1)
  })

  test('onBefore 异步抛错进入 error 状态且不调用 service', async () => {
    const service = vi.fn(async () => 1)
    const model = createFetch(service, {
      retry: { times: 1, delay: 0 },
      onBefore: async () => {
        throw new Error('before fail')
      },
    })
    await expect(model.execute()).rejects.toThrow('before fail')
    expect(service).not.toHaveBeenCalled()
    expect(model.status).toBe('error')
  })

  test('单次调用 signal 取消请求并返回 CANCELED', async () => {
    const service = vi.fn(
      (_params: number, context) =>
        new Promise<number>((_resolve, reject) => {
          context.signal.addEventListener('abort', () => reject(new Error('aborted')))
        })
    )
    const model = createFetch(service)
    const controller = new AbortController()
    const pending = model.execute(1, { signal: controller.signal })
    controller.abort()
    await expect(pending).rejects.toMatchObject({ code: 'CANCELED', reason: 'signal' })
    expect(model.loading).toBe(false)
    expect(model.status).toBe('idle')
  })
})
