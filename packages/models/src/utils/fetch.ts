export type FetchErrorCode = 'CANCELED' | 'TIMEOUT'

export interface FetchErrorOptions {
  cause?: unknown
  reason?: string
  params?: unknown
  requestId?: number
}

export class FetchError extends Error {
  readonly code: FetchErrorCode

  readonly reason?: string

  readonly params?: unknown

  readonly requestId?: number

  constructor(code: FetchErrorCode, message: string, options: FetchErrorOptions = {}) {
    super(message)
    this.name = 'FetchError'
    this.code = code
    this.reason = options.reason
    this.params = options.params
    this.requestId = options.requestId
    if (options.cause !== undefined) {
      this.cause = options.cause
    }
  }
}

export function isFetchError(error: unknown, code?: FetchErrorCode): error is FetchError {
  return error instanceof FetchError && (code === undefined || error.code === code)
}

export function createCanceledError(params?: unknown, requestId?: number, reason = 'manual'): FetchError {
  return new FetchError('CANCELED', `Request canceled: ${reason}`, {
    params,
    requestId,
    reason,
  })
}

export function createTimeoutError(params?: unknown, requestId?: number, timeout?: number): FetchError {
  return new FetchError('TIMEOUT', `Request timed out${timeout ? ` after ${timeout}ms` : ''}`, {
    params,
    requestId,
    reason: 'timeout',
  })
}

export interface FetchCacheEntry<TData = unknown> {
  data: TData
  params: unknown
  updatedAt: number
}

export interface FetchCacheStore<TData = unknown> {
  get(key: string): FetchCacheEntry<TData> | undefined
  set(key: string, entry: FetchCacheEntry<TData>): void
  delete(key: string): void
  clear(): void
}

/**
 * 默认内存缓存：按写入顺序维护 LRU，超出上限时淘汰最久未使用的条目。
 */
export class MemoryFetchCache<TData = unknown> implements FetchCacheStore<TData> {
  private entries = new Map<string, FetchCacheEntry<TData>>()

  constructor(private maxSize = 100) {}

  get(key: string) {
    const entry = this.entries.get(key)
    if (!entry) return undefined
    this.entries.delete(key)
    this.entries.set(key, entry)
    return entry
  }

  set(key: string, entry: FetchCacheEntry<TData>) {
    if (this.maxSize <= 0) return
    if (this.entries.has(key)) {
      this.entries.delete(key)
    }
    this.entries.set(key, entry)
    while (this.entries.size > this.maxSize) {
      const oldest = this.entries.keys().next().value
      if (oldest === undefined) break
      this.entries.delete(oldest)
    }
  }

  delete(key: string) {
    this.entries.delete(key)
  }

  clear() {
    this.entries.clear()
  }
}

/**
 * 稳定序列化：对象 key 排序、数组保序、支持 Set / Map / Date 与循环引用。
 */
export function stableStringify(value: unknown): string {
  const seen = new WeakSet<object>()

  const stringify = (input: unknown): string => {
    if (input === null) return 'null'
    if (input === undefined) return 'undefined'

    const type = typeof input
    if (type === 'string' || type === 'number' || type === 'boolean') {
      return JSON.stringify(input)
    }
    if (type === 'bigint') {
      return `${(input as bigint).toString()}n`
    }
    if (type === 'symbol') {
      return `[symbol:${(input as symbol).toString()}]`
    }
    if (type === 'function') {
      return `[function:${(input as { name?: string }).name ?? ''}]`
    }

    const object = input as object
    if (object instanceof Date) return JSON.stringify(object.toISOString())
    if (object instanceof RegExp) return object.toString()
    if (seen.has(object)) return '"[Circular]"'
    seen.add(object)

    try {
      if (Array.isArray(object)) {
        return `[${object.map(item => stringify(item)).join(',')}]`
      }
      if (object instanceof Map) {
        const entries = Array.from(object.entries())
          .map(([key, entryValue]) => `[${stringify(key)},${stringify(entryValue)}]`)
          .sort()
        return `Map([${entries.join(',')}])`
      }
      if (object instanceof Set) {
        const values = Array.from(object.values()).map(stringify).sort()
        return `Set([${values.join(',')}])`
      }
      const record = object as Record<string, unknown>
      const keys = Object.keys(record).sort()
      return `{${keys.map(key => `${JSON.stringify(key)}:${stringify(record[key])}`).join(',')}}`
    } finally {
      seen.delete(object)
    }
  }

  return stringify(value)
}

/**
 * 可中止的延时：任务取消时立即 reject，避免重试等待期间继续发请求。
 */
export function abortableSleep(ms: number, signal: AbortSignal | undefined, createError: () => Error): Promise<void> {
  if (ms <= 0) {
    if (signal?.aborted) return Promise.reject(createError())
    return Promise.resolve()
  }

  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(createError())
      return
    }

    let timer: ReturnType<typeof setTimeout>

    function cleanup() {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
    }

    function onAbort() {
      cleanup()
      reject(createError())
    }

    timer = setTimeout(() => {
      cleanup()
      resolve()
    }, ms)

    signal?.addEventListener('abort', onAbort, { once: true })
  })
}
