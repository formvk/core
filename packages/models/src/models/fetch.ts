/* oxlint-disable typescript/no-explicit-any -- FetchRetryContext 与 FetchInfo 的默认泛型需要保持 any：服务层未显式标注数据类型时允许任意结构 */
import { batch, computed, markRaw, shallowRef } from '@formvk/reactive'

import type { FetchCacheEntry, FetchCacheStore, FetchErrorCode } from '../utils/fetch'
import {
  FetchError,
  abortableSleep,
  createCanceledError,
  createTimeoutError,
  isFetchError,
  MemoryFetchCache,
  stableStringify,
} from '../utils/fetch'

export { FetchError, MemoryFetchCache, isFetchError }
export type { FetchCacheEntry, FetchCacheStore, FetchErrorCode }

export type FetchStatus = 'idle' | 'pending' | 'success' | 'error'

export type FetchMode = 'latest' | 'parallel' | 'queue'

export interface FetchRetryContext<TParams = any> {
  params: TParams
  attempt: number
  nextAttempt: number
  requestId: number
  model: FetchModel<any, TParams>
}

export interface FetchRetryOptions {
  /** 失败后的额外重试次数，默认 0 */
  times?: number
  /** 首次重试等待时间（毫秒），默认 300 */
  delay?: number
  /** 退避倍数，默认 2 */
  factor?: number
  /** 最大等待时间（毫秒），默认 5000 */
  maxDelay?: number
  /** 是否在延迟上增加随机抖动，默认 false */
  jitter?: boolean
  /** 返回 true 时重试；默认只排除取消错误 */
  retryIf?: (error: unknown, context: FetchRetryContext) => boolean
}

export interface FetchPollingOptions {
  /** 轮询间隔（毫秒） */
  interval: number
  /** 请求失败后是否继续轮询，默认 false */
  retryOnError?: boolean
}

export interface FetchRequestContext<TData = any, TParams = any> {
  params: TParams
  signal: AbortSignal
  requestId: number
  attempt: number
  model: FetchModel<TData, TParams>
}

export interface FetchInfo<TData = any, TParams = any> extends FetchRequestContext<TData, TParams> {
  status: 'pending' | 'success' | 'error' | 'canceled'
  reason?: string
  fromCache?: boolean
  nextAttempt?: number
  delay?: number
}

export type FetchService<TData, TParams> = (
  params: TParams,
  context: FetchRequestContext<TData, TParams>
) => Promise<TData>

export interface FetchExecuteOptions {
  /** 跳过防抖、缓存新鲜命中与 dedupe */
  force?: boolean
  /** 单次调用取消信号 */
  signal?: AbortSignal
  /** 覆盖当次超时时间（毫秒） */
  timeout?: number
  /** 覆盖当次重试配置 */
  retry?: number | FetchRetryOptions
}

export interface FetchModelOptions<TData = unknown, TParams = void> {
  initialData?: TData
  initialParams?: TParams
  /**
   * 仅当显式为 true 时，onMount() 才会用 initialParams 触发一次 execute
   * @default false
   */
  auto?: boolean
  /** 并发策略，默认 latest */
  mode?: FetchMode
  /** dedupe 与缓存共用的 key 生成器，默认稳定序列化 params */
  key?: (params: TParams) => string
  /** 合并同 key 的进行中请求，默认 false */
  dedupe?: boolean
  /** 单次尝试超时时间，0 关闭 */
  timeout?: number
  retry?: number | FetchRetryOptions
  /** 缓存保留时间，0 关闭缓存 */
  cacheTime?: number
  /** 缓存新鲜期，未配置时等于 cacheTime；显式 0 表示有缓存也重新请求 */
  staleTime?: number
  /** 默认内存缓存 LRU 上限，默认 100 */
  maxCacheSize?: number
  /** 自定义缓存存储，可跨模型共享 */
  cache?: FetchCacheStore<TData>
  /** 新请求开始时保留旧 data，默认 true */
  keepPreviousData?: boolean
  transform?: (data: unknown, info: FetchInfo<TData, TParams>) => TData | Promise<TData>
  /** 请求防抖时间（毫秒），默认 0 关闭 */
  debounce?: number
  /** 轮询配置 */
  polling?: number | FetchPollingOptions
  /** 模型级外部取消信号 */
  signal?: AbortSignal
  onBefore?: (info: FetchInfo<TData, TParams>) => void | Promise<void>
  onSuccess?: (data: TData, info: FetchInfo<TData, TParams>) => void
  onError?: (error: unknown, info: FetchInfo<TData, TParams>) => void
  onFinally?: (info: FetchInfo<TData, TParams>) => void
  onRetry?: (error: unknown, info: FetchInfo<TData, TParams>) => void
  onCancel?: (info: FetchInfo<TData, TParams>) => void
  onCacheHit?: (data: TData, info: FetchInfo<TData, TParams>) => void
}

interface NormalizedRetry {
  times: number
  delay: number
  factor: number
  maxDelay: number
  jitter: boolean
  retryIf?: (error: unknown, context: FetchRetryContext) => boolean
}

interface Waiter<TData> {
  promise: Promise<TData>
  resolve: (value: TData | PromiseLike<TData>) => void
  reject: (reason?: unknown) => void
  signal?: AbortSignal
  cleanup?: () => void
}

interface FetchTask<TData, TParams> {
  id: number
  key: string
  params: TParams
  force: boolean
  controller: AbortController
  waiters: Set<Waiter<TData>>
  settled: boolean
  queued: boolean
  lastAttempt: number
  canceledReason?: string
  timeout: number
  retry: NormalizedRetry
}

interface DebounceGroup<TData, TParams> {
  params: TParams
  key: string
  options: FetchExecuteOptions
  waiters: Set<Waiter<TData>>
  timer?: ReturnType<typeof setTimeout>
}

const NEVER_ABORTED_SIGNAL = new AbortController().signal

function defaultKey(params: unknown): string {
  return stableStringify(params)
}

function normalizeRetry(retry: number | FetchRetryOptions | undefined): NormalizedRetry {
  if (typeof retry === 'number') {
    return {
      times: Math.max(0, retry),
      delay: 300,
      factor: 2,
      maxDelay: 5000,
      jitter: false,
    }
  }
  return {
    times: Math.max(0, retry?.times ?? 0),
    delay: Math.max(0, retry?.delay ?? 300),
    factor: retry?.factor ?? 2,
    maxDelay: Math.max(0, retry?.maxDelay ?? 5000),
    jitter: retry?.jitter ?? false,
    retryIf: retry?.retryIf,
  }
}

function normalizePolling(polling: number | FetchPollingOptions | undefined): {
  interval: number
  retryOnError: boolean
} {
  if (typeof polling === 'number') {
    return { interval: Math.max(0, polling), retryOnError: false }
  }
  return {
    interval: Math.max(0, polling?.interval ?? 0),
    retryOnError: polling?.retryOnError ?? false,
  }
}

function isPromiseLike<T>(value: unknown): value is PromiseLike<T> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as PromiseLike<T>).then === 'function'
  )
}

@markRaw
export class FetchModel<TData = unknown, TParams = void> {
  @shallowRef accessor data: TData | undefined = undefined

  @shallowRef accessor error: unknown = null

  @shallowRef accessor params: TParams | undefined = undefined

  @shallowRef accessor pendingCount = 0

  @shallowRef accessor queuedCount = 0

  @shallowRef accessor debouncing = false

  @shallowRef accessor isPolling = false

  private outcomeRef = shallowRef<'success' | 'error' | null>(null)

  private cacheStore: FetchCacheStore<TData>

  private cacheEnabled: boolean

  private cacheTime: number

  private staleTime: number

  private maxCacheSize: number

  private debounce: number

  private mode: FetchMode

  private dedupe: boolean

  private keepPreviousData: boolean

  private requestSeq = 0

  private latestRequestId = 0

  private mounted = false

  private autoStarted = false

  private hasLastParams = false

  private lastParams: TParams | undefined

  private tasks = new Set<FetchTask<TData, TParams>>()

  private inflightByKey = new Map<string, FetchTask<TData, TParams>>()

  private currentTask?: FetchTask<TData, TParams>

  private queue: FetchTask<TData, TParams>[] = []

  private runningTask?: FetchTask<TData, TParams>

  private debounceGroup?: DebounceGroup<TData, TParams>

  private pollTimer?: ReturnType<typeof setTimeout>

  private pollingEnabled: boolean

  private pollingConfigured: boolean

  private pollingInterval: number

  private pollingRetryOnError: boolean

  private pollingUserStopped = false

  private externalSignal?: AbortSignal

  private externalSignalHandler?: () => void

  public options: FetchModelOptions<TData, TParams>

  constructor(
    private service: FetchService<TData, TParams>,
    options: FetchModelOptions<TData, TParams> = {}
  ) {
    this.options = options
    this.mode = options.mode ?? 'latest'
    this.dedupe = options.dedupe === true
    this.keepPreviousData = options.keepPreviousData !== false
    this.cacheTime = Math.max(0, options.cacheTime ?? 0)
    this.maxCacheSize = Math.max(0, options.maxCacheSize ?? 100)
    this.cacheEnabled = this.cacheTime > 0
    const requestedStaleTime = options.staleTime
    const normalizedStaleTime = requestedStaleTime === undefined ? this.cacheTime : Math.max(0, requestedStaleTime)
    this.staleTime = this.cacheEnabled ? Math.min(normalizedStaleTime, this.cacheTime) : 0
    this.cacheStore = options.cache ?? new MemoryFetchCache<TData>(this.maxCacheSize)
    this.debounce = Math.max(0, options.debounce ?? 0)
    const polling = normalizePolling(options.polling)
    this.pollingInterval = polling.interval
    this.pollingRetryOnError = polling.retryOnError
    this.pollingConfigured = polling.interval > 0
    this.pollingEnabled = this.pollingConfigured
    this.data = options.initialData
    this.isPolling = this.pollingConfigured
    this.attachExternalSignal()
  }

  @computed get status(): FetchStatus {
    if (this.loading || this.debouncing) return 'pending'
    const outcome = this.outcomeRef.value
    if (outcome === 'error') return 'error'
    if (outcome === 'success') return 'success'
    return 'idle'
  }

  @computed get loading(): boolean {
    return this.pendingCount > 0
  }

  execute(params?: TParams, options: FetchExecuteOptions = {}): Promise<TData> {
    const resolved = (
      params !== undefined ? params : this.hasLastParams ? this.lastParams : this.options.initialParams
    ) as TParams
    return this.execResolved(resolved, options)
  }

  refresh(options: FetchExecuteOptions = {}): Promise<TData> {
    const resolved = (this.hasLastParams ? this.lastParams : this.options.initialParams) as TParams
    return this.execResolved(resolved, { ...options, force: true })
  }

  cancel(reason = 'manual') {
    if (reason !== 'unmount') {
      this.pollingUserStopped = true
    }
    this.disablePolling()
    this.cancelDebounceGroup(reason)
    const tasks = Array.from(this.tasks)
    this.queue = []
    this.queuedCount = 0
    this.runningTask = undefined
    for (const task of tasks) {
      task.queued = false
      task.canceledReason = reason
      task.controller.abort()
      this.finalizeTask(task, 'canceled', createCanceledError(task.params, task.id, reason))
    }
  }

  reset() {
    this.cancel('reset')
    this.hasLastParams = false
    this.lastParams = undefined
    batch(() => {
      this.data = this.options.initialData
      this.error = null
      this.outcomeRef.value = null
      this.params = undefined
    })
  }

  mutate(updater: TData | ((current: TData | undefined) => TData)) {
    const next = typeof updater === 'function' ? (updater as (current: TData | undefined) => TData)(this.data) : updater
    batch(() => {
      this.data = next
      this.error = null
      this.outcomeRef.value = 'success'
    })
    if (this.cacheEnabled && this.hasLastParams) {
      this.writeCache(this.getKey(this.lastParams as TParams), this.lastParams as TParams, next)
    }
  }

  clearCache(key?: string | TParams) {
    if (key === undefined) {
      this.cacheStore.clear()
      return
    }
    this.cacheStore.delete(typeof key === 'string' ? key : this.getKey(key))
  }

  onMount() {
    if (this.mounted) return
    this.mounted = true
    this.attachExternalSignal()
    if (this.pollingConfigured && !this.pollingUserStopped) {
      this.pollingEnabled = true
      this.isPolling = true
    }
    if (this.options.auto === true && !this.autoStarted) {
      this.autoStarted = true
      const params = this.options.initialParams as TParams
      void this.execResolved(params, {}).catch(() => {})
    }
  }

  onUnmount() {
    this.mounted = false
    this.autoStarted = false
    this.cancel('unmount')
    this.detachExternalSignal()
  }

  startPolling(interval?: number) {
    if (interval !== undefined && interval > 0) {
      this.pollingInterval = interval
      this.pollingConfigured = true
    }
    if (this.pollingInterval <= 0) return
    this.pollingEnabled = true
    this.pollingConfigured = true
    this.pollingUserStopped = false
    this.isPolling = true
    if (this.hasLastParams) {
      this.schedulePolling()
    }
  }

  stopPolling() {
    this.pollingUserStopped = true
    this.disablePolling()
  }

  private execResolved(params: TParams, options: FetchExecuteOptions): Promise<TData> {
    try {
      if (this.options.signal?.aborted) {
        return Promise.reject(createCanceledError(params, undefined, 'signal'))
      }
      if (options.signal?.aborted) {
        return Promise.reject(createCanceledError(params, undefined, 'signal'))
      }
      const key = this.getKey(params)
      const force = options.force === true
      this.hasLastParams = true
      this.lastParams = params
      if (force && this.debounceGroup) {
        this.cancelDebounceGroup('superseded')
      }
      if (this.debounce > 0 && !force) {
        if (this.mode === 'latest' && this.currentTask) {
          this.cancelTask(this.currentTask, 'superseded')
        }
        this.latestRequestId = ++this.requestSeq
        return this.enqueueDebounce(params, key, options)
      }
      const waiter = this.createWaiter(options.signal)
      this.dispatch(params, key, options, [waiter])
      return waiter.promise
    } catch (error) {
      return Promise.reject(error)
    }
  }

  private dispatch(params: TParams, key: string, options: FetchExecuteOptions, waiters: Waiter<TData>[]) {
    const force = options.force === true

    if (this.dedupe && !force) {
      const existing = this.inflightByKey.get(key)
      if (existing) {
        for (const waiter of waiters) {
          this.bindWaiter(existing, waiter)
        }
        return
      }
    }

    if (this.mode === 'latest' && this.currentTask) {
      this.cancelTask(this.currentTask, 'superseded')
    }

    if (this.cacheEnabled && !force) {
      const entry = this.getFreshCacheEntry(key)
      if (entry) {
        const requestId = ++this.requestSeq
        this.latestRequestId = requestId
        batch(() => {
          this.params = params
          this.data = entry.data
          this.error = null
          this.outcomeRef.value = 'success'
        })
        const info = this.createCacheInfo(params, requestId)
        this.invokeHook(() => this.options.onCacheHit?.(entry.data, info))
        for (const waiter of waiters) {
          waiter.cleanup?.()
          waiter.cleanup = undefined
          waiter.resolve(entry.data)
        }
        this.schedulePollingAfterSuccess()
        return
      }
    }

    const task = this.createTask(params, key, options)
    this.tasks.add(task)
    if (this.dedupe) {
      this.inflightByKey.set(key, task)
    }

    batch(() => {
      this.pendingCount += 1
      if (this.mode === 'queue') {
        if (this.runningTask) {
          task.queued = true
          this.queue.push(task)
          this.queuedCount = this.queue.length
        } else {
          this.runningTask = task
        }
      } else if (this.mode === 'latest') {
        this.currentTask = task
      }

      for (const waiter of waiters) {
        this.bindWaiter(task, waiter)
      }
      if (task.settled) return

      if (this.mode === 'queue') {
        if (this.runningTask === task) {
          this.startTask(task)
        }
      } else {
        this.startTask(task)
      }
    })
  }

  private enqueueDebounce(params: TParams, key: string, options: FetchExecuteOptions): Promise<TData> {
    const waiter = this.createWaiter(options.signal)
    let group = this.debounceGroup
    if (!group) {
      group = {
        params,
        key,
        options,
        waiters: new Set(),
      }
      this.debounceGroup = group
      this.debouncing = true
    } else {
      group.params = params
      group.key = key
      group.options = options
      if (group.timer !== undefined) {
        clearTimeout(group.timer)
        group.timer = undefined
      }
    }

    this.bindGroupWaiter(group, waiter)
    if (this.debounceGroup !== group) {
      return waiter.promise
    }

    const target = group
    target.timer = setTimeout(() => {
      if (this.debounceGroup !== target) return
      this.flushDebounce(target)
    }, this.debounce)

    return waiter.promise
  }

  private bindGroupWaiter(group: DebounceGroup<TData, TParams>, waiter: Waiter<TData>) {
    group.waiters.add(waiter)
    const signal = waiter.signal
    if (!signal) return
    if (signal.aborted) {
      this.detachGroupWaiter(group, waiter)
      waiter.reject(createCanceledError(group.params, 0, 'signal'))
      if (group.waiters.size === 0) {
        this.cancelDebounceGroup('signal')
      }
      return
    }
    const onAbort = () => {
      if (!group.waiters.has(waiter)) return
      this.detachGroupWaiter(group, waiter)
      waiter.reject(createCanceledError(group.params, 0, 'signal'))
      if (group.waiters.size === 0) {
        this.cancelDebounceGroup('signal')
      }
    }
    signal.addEventListener('abort', onAbort, { once: true })
    waiter.cleanup = () => signal.removeEventListener('abort', onAbort)
  }

  private detachGroupWaiter(group: DebounceGroup<TData, TParams>, waiter: Waiter<TData>) {
    group.waiters.delete(waiter)
    waiter.cleanup?.()
    waiter.cleanup = undefined
  }

  private flushDebounce(group: DebounceGroup<TData, TParams>) {
    this.debounceGroup = undefined
    this.debouncing = false
    group.timer = undefined
    const waiters = Array.from(group.waiters)
    group.waiters.clear()
    for (const waiter of waiters) {
      waiter.cleanup?.()
      waiter.cleanup = undefined
    }
    this.dispatch(group.params, group.key, group.options, waiters)
  }

  private cancelDebounceGroup(reason: string) {
    const group = this.debounceGroup
    if (!group) return
    this.debounceGroup = undefined
    this.debouncing = false
    if (group.timer !== undefined) {
      clearTimeout(group.timer)
      group.timer = undefined
    }
    const error = createCanceledError(group.params, 0, reason)
    for (const waiter of group.waiters) {
      waiter.cleanup?.()
      waiter.cleanup = undefined
      waiter.reject(error)
    }
    group.waiters.clear()
  }

  private createTask(params: TParams, key: string, options: FetchExecuteOptions): FetchTask<TData, TParams> {
    const id = ++this.requestSeq
    this.latestRequestId = id
    return {
      id,
      key,
      params,
      force: options.force === true,
      controller: new AbortController(),
      waiters: new Set(),
      settled: false,
      queued: false,
      lastAttempt: 1,
      timeout: Math.max(0, options.timeout ?? this.options.timeout ?? 0),
      retry: normalizeRetry(options.retry ?? this.options.retry),
    }
  }

  private createWaiter(signal?: AbortSignal): Waiter<TData> {
    let resolve!: Waiter<TData>['resolve']
    let reject!: Waiter<TData>['reject']
    const promise = new Promise<TData>((res, rej) => {
      resolve = res
      reject = rej
    })
    return { promise, resolve, reject, signal }
  }

  private bindWaiter(task: FetchTask<TData, TParams>, waiter: Waiter<TData>) {
    if (task.settled) return
    task.waiters.add(waiter)
    const signal = waiter.signal
    if (!signal) return
    if (signal.aborted) {
      task.waiters.delete(waiter)
      waiter.reject(createCanceledError(task.params, task.id, 'signal'))
      if (task.waiters.size === 0) {
        this.cancelTask(task, 'signal')
      }
      return
    }
    const onAbort = () => {
      if (!task.waiters.has(waiter)) return
      task.waiters.delete(waiter)
      waiter.cleanup?.()
      waiter.cleanup = undefined
      waiter.reject(createCanceledError(task.params, task.id, 'signal'))
      if (task.waiters.size === 0) {
        this.cancelTask(task, 'signal')
      }
    }
    signal.addEventListener('abort', onAbort, { once: true })
    waiter.cleanup = () => signal.removeEventListener('abort', onAbort)
  }

  private startTask(task: FetchTask<TData, TParams>) {
    void this.runTask(task)
  }

  private async runTask(task: FetchTask<TData, TParams>) {
    if (task.settled) return
    this.prepareTaskState(task)

    const onBefore = this.options.onBefore
    if (onBefore) {
      try {
        const result = onBefore(this.createInfo(task, { attempt: 1, status: 'pending' }))
        if (isPromiseLike(result)) {
          await result
        }
      } catch (error) {
        if (!task.settled) {
          this.finalizeTask(task, 'error', error)
        }
        return
      }
    }
    if (task.settled) return

    let attempt = 1
    for (;;) {
      if (task.settled) return
      task.lastAttempt = attempt
      try {
        const data = await this.runAttempt(task, attempt)
        if (task.settled) return
        this.finalizeTask(task, 'success', data)
        return
      } catch (error) {
        if (task.settled) return
        if (isFetchError(error, 'CANCELED')) {
          this.finalizeTask(task, 'canceled', error)
          return
        }
        const retry = task.retry
        const maxAttempts = retry.times + 1
        const canRetry = attempt < maxAttempts && this.canRetry(task, error, retry, attempt)
        if (!canRetry) {
          this.finalizeTask(task, 'error', error)
          return
        }
        const nextAttempt = attempt + 1
        const delay = this.computeRetryDelay(retry, attempt)
        this.invokeHook(() =>
          this.options.onRetry?.(
            error,
            this.createInfo(task, {
              attempt,
              nextAttempt,
              delay,
              status: 'error',
            })
          )
        )
        try {
          await abortableSleep(delay, task.controller.signal, () =>
            createCanceledError(task.params, task.id, task.canceledReason ?? 'manual')
          )
        } catch (sleepError) {
          if (!task.settled) {
            this.finalizeTask(task, 'canceled', sleepError)
          }
          return
        }
        if (task.settled) return
        attempt = nextAttempt
      }
    }
  }

  private async runAttempt(task: FetchTask<TData, TParams>, attempt: number): Promise<TData> {
    const controller = new AbortController()
    const taskSignal = task.controller.signal
    const onTaskAbort = () => controller.abort()
    if (taskSignal.aborted) {
      controller.abort()
    } else {
      taskSignal.addEventListener('abort', onTaskAbort, { once: true })
    }

    let timedOut = false
    let timer: ReturnType<typeof setTimeout> | undefined
    if (task.timeout > 0) {
      timer = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, task.timeout)
    }

    let abortHandler: (() => void) | undefined
    const abortPromise = new Promise<never>((_, reject) => {
      abortHandler = () => {
        if (timedOut) {
          reject(createTimeoutError(task.params, task.id, task.timeout))
        } else {
          reject(createCanceledError(task.params, task.id, task.canceledReason ?? 'manual'))
        }
      }
      if (controller.signal.aborted) {
        abortHandler()
      } else {
        controller.signal.addEventListener('abort', abortHandler, { once: true })
      }
    })

    const context: FetchRequestContext<TData, TParams> = {
      params: task.params,
      signal: controller.signal,
      requestId: task.id,
      attempt,
      model: this,
    }

    try {
      const work = (async () => {
        const raw = await this.service(task.params, context)
        const transform = this.options.transform
        if (!transform) return raw as TData
        return transform(
          raw,
          this.createInfo(task, {
            attempt,
            signal: controller.signal,
            status: 'pending',
          })
        )
      })()
      return await Promise.race([work, abortPromise])
    } finally {
      if (timer !== undefined) clearTimeout(timer)
      taskSignal.removeEventListener('abort', onTaskAbort)
      if (abortHandler) {
        controller.signal.removeEventListener('abort', abortHandler)
      }
    }
  }

  private prepareTaskState(task: FetchTask<TData, TParams>) {
    const entry = !task.force && this.cacheEnabled ? this.getCacheEntry(task.key) : undefined
    batch(() => {
      this.params = task.params
      if (entry) {
        this.data = entry.data
      } else if (!this.keepPreviousData && !task.force) {
        this.data = this.options.initialData
      }
    })
  }

  private finalizeTask(task: FetchTask<TData, TParams>, outcome: 'success' | 'error' | 'canceled', payload?: unknown) {
    if (task.settled) return
    task.settled = true

    const owner = this.isStateOwner(task)
    const wasRunningQueue = this.runningTask === task
    this.tasks.delete(task)
    if (this.inflightByKey.get(task.key) === task) {
      this.inflightByKey.delete(task.key)
    }
    if (this.currentTask === task) {
      this.currentTask = undefined
    }
    if (task.queued) {
      task.queued = false
      const index = this.queue.indexOf(task)
      if (index >= 0) {
        this.queue.splice(index, 1)
      }
    }
    if (wasRunningQueue) {
      this.runningTask = undefined
    }

    batch(() => {
      this.pendingCount = Math.max(0, this.pendingCount - 1)
      this.queuedCount = this.queue.length
      if (outcome === 'success') {
        const data = payload as TData
        if (this.cacheEnabled) {
          this.writeCache(task.key, task.params, data)
        }
        if (owner) {
          this.data = data
          this.error = null
          this.outcomeRef.value = 'success'
          this.params = task.params
        }
      } else if (outcome === 'error' && owner) {
        this.error = payload
        this.outcomeRef.value = 'error'
      }
    })

    const info = this.createInfo(task, {
      attempt: task.lastAttempt,
      status: outcome,
      reason: task.canceledReason,
    })

    if (outcome === 'success') {
      this.invokeHook(() => this.options.onSuccess?.(payload as TData, info))
    } else if (outcome === 'error') {
      this.invokeHook(() => this.options.onError?.(payload, info))
    } else {
      this.invokeHook(() => this.options.onCancel?.(info))
    }
    this.invokeHook(() => this.options.onFinally?.(info))

    const waiters = Array.from(task.waiters)
    task.waiters.clear()
    for (const waiter of waiters) {
      waiter.cleanup?.()
      waiter.cleanup = undefined
      if (outcome === 'success') {
        waiter.resolve(payload as TData)
      } else {
        waiter.reject(payload)
      }
    }

    if (wasRunningQueue) {
      this.startNextQueued()
    }

    if (outcome === 'success' && owner) {
      this.schedulePollingAfterSuccess()
    } else if (outcome === 'error' && owner) {
      this.handlePollingError()
    }
  }

  private cancelTask(task: FetchTask<TData, TParams>, reason: string) {
    if (task.settled) return
    task.canceledReason = reason
    task.controller.abort()
    this.finalizeTask(task, 'canceled', createCanceledError(task.params, task.id, reason))
  }

  private startNextQueued() {
    if (this.mode !== 'queue' || this.runningTask) return
    const next = this.queue.shift()
    this.queuedCount = this.queue.length
    if (!next) return
    next.queued = false
    this.runningTask = next
    this.startTask(next)
  }

  private isStateOwner(task: FetchTask<TData, TParams>): boolean {
    if (this.mode === 'parallel') {
      return task.id === this.latestRequestId
    }
    return true
  }

  private canRetry(task: FetchTask<TData, TParams>, error: unknown, retry: NormalizedRetry, attempt: number): boolean {
    if (retry.retryIf) {
      try {
        return retry.retryIf(error, {
          params: task.params,
          attempt,
          nextAttempt: attempt + 1,
          requestId: task.id,
          model: this,
        })
      } catch {
        return false
      }
    }
    return !isFetchError(error, 'CANCELED')
  }

  private computeRetryDelay(retry: NormalizedRetry, attempt: number): number {
    let delay = retry.delay * retry.factor ** (attempt - 1)
    delay = Math.min(delay, retry.maxDelay)
    if (retry.jitter) {
      delay = Math.round(Math.random() * delay)
    }
    return Math.max(0, delay)
  }

  private getKey(params: TParams): string {
    return this.options.key ? this.options.key(params) : defaultKey(params)
  }

  private getCacheEntry(key: string): FetchCacheEntry<TData> | undefined {
    if (!this.cacheEnabled) return undefined
    const entry = this.cacheStore.get(key)
    if (!entry) return undefined
    if (Date.now() - entry.updatedAt >= this.cacheTime) {
      this.cacheStore.delete(key)
      return undefined
    }
    return entry
  }

  private getFreshCacheEntry(key: string): FetchCacheEntry<TData> | undefined {
    const entry = this.getCacheEntry(key)
    if (!entry) return undefined
    return Date.now() - entry.updatedAt < this.staleTime ? entry : undefined
  }

  private writeCache(key: string, params: TParams, data: TData) {
    if (!this.cacheEnabled) return
    this.cacheStore.set(key, { data, params, updatedAt: Date.now() })
  }

  private createInfo(
    task: FetchTask<TData, TParams>,
    patch: Partial<FetchInfo<TData, TParams>> = {}
  ): FetchInfo<TData, TParams> {
    return {
      params: task.params,
      signal: task.controller.signal,
      requestId: task.id,
      attempt: task.lastAttempt,
      model: this,
      status: 'pending',
      ...patch,
    }
  }

  private createCacheInfo(params: TParams, requestId: number): FetchInfo<TData, TParams> {
    return {
      params,
      signal: NEVER_ABORTED_SIGNAL,
      requestId,
      attempt: 1,
      model: this,
      status: 'success',
      fromCache: true,
    }
  }

  private invokeHook(callback?: () => void) {
    if (!callback) return
    try {
      callback()
    } catch {
      // 生命周期回调异常不影响请求状态机
    }
  }

  private attachExternalSignal() {
    const signal = this.options.signal
    if (!signal || this.externalSignalHandler) return
    if (signal.aborted) {
      this.cancel('signal')
      return
    }
    const handler = () => {
      this.cancel('signal')
    }
    signal.addEventListener('abort', handler, { once: true })
    this.externalSignal = signal
    this.externalSignalHandler = handler
  }

  private detachExternalSignal() {
    if (this.externalSignal && this.externalSignalHandler) {
      this.externalSignal.removeEventListener('abort', this.externalSignalHandler)
    }
    this.externalSignal = undefined
    this.externalSignalHandler = undefined
  }

  private disablePolling() {
    this.pollingEnabled = false
    this.isPolling = false
    this.clearPollTimer()
  }

  private clearPollTimer() {
    if (this.pollTimer !== undefined) {
      clearTimeout(this.pollTimer)
      this.pollTimer = undefined
    }
  }

  private schedulePolling() {
    if (!this.pollingEnabled || this.pollingInterval <= 0) return
    this.clearPollTimer()
    this.pollTimer = setTimeout(() => {
      this.pollTimer = undefined
      if (!this.pollingEnabled) return
      if (this.pendingCount > 0 || this.debouncing) {
        this.schedulePolling()
        return
      }
      void this.refresh().catch(() => {})
    }, this.pollingInterval)
  }

  private schedulePollingAfterSuccess() {
    if (!this.pollingEnabled || this.pollingInterval <= 0) return
    this.schedulePolling()
  }

  private handlePollingError() {
    if (!this.pollingEnabled) return
    if (this.pollingRetryOnError) {
      this.schedulePolling()
    } else {
      this.stopPolling()
    }
  }
}

export function createFetch<TData = unknown, TParams = void>(
  service: FetchService<TData, TParams>,
  options?: FetchModelOptions<TData, TParams>
): FetchModel<TData, TParams> {
  return new FetchModel(service, options)
}
