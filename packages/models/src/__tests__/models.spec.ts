import type { IPagination, ITableResult } from '..'
import { PopupModel, TableModel } from '..'

const tick = () => new Promise(resolve => setTimeout(resolve, 0))

describe('PopupModel', () => {
  test('open 用传入值重建表单并显示', () => {
    const model = new PopupModel(() => Promise.resolve(true), {
      initialValues: { name: 'initial' },
    })
    model.open({ name: 'draft' })
    expect(model.visible).toBe(true)
    expect(model.form.values.name).toBe('draft')
    expect(model.form.initialValues.name).toBe('initial')
  })

  test('无参 open 不会覆盖 options 中的默认值', () => {
    const model = new PopupModel(() => Promise.resolve(true), {
      values: { name: 'default' },
    })
    model.open()
    expect(model.form.values.name).toBe('default')
  })

  test('提交成功自动关闭，失败保持打开', async () => {
    const submit = vi.fn(async () => true)
    const model = new PopupModel(submit)
    model.open()
    await expect(model.onSubmit()).resolves.toBe(true)
    expect(submit).toHaveBeenCalledTimes(1)
    expect(model.visible).toBe(false)

    const failing = new PopupModel(async () => false)
    failing.open()
    await expect(failing.onSubmit()).resolves.toBe(false)
    expect(failing.visible).toBe(true)
  })

  test('close 只关闭弹窗，不销毁表单', () => {
    const model = new PopupModel(() => Promise.resolve(true))
    model.open({ name: 'kept' })
    const form = model.form
    model.close()
    expect(model.visible).toBe(false)
    expect(model.form).toBe(form)
  })
})

describe('TableModel', () => {
  test('search 写入记录与分页信息', async () => {
    const search = vi.fn(async (_values: Record<string, unknown>, pagination: IPagination) => ({
      records: [{ id: 1 }],
      pagination: { ...pagination, total: 1 },
    }))
    const model = new TableModel({ auto: false, search })
    await model.search()
    expect(model.records).toEqual([{ id: 1 }])
    expect(model.pagination).toEqual({ current: 1, pageSize: 20, total: 1 })
  })

  test('搜索返回数组时自动计算 total', async () => {
    const model = new TableModel({ auto: false, search: async () => [{ id: 1 }, { id: 2 }] })
    await model.search()
    expect(model.pagination.total).toBe(2)
    expect(model.records).toHaveLength(2)
  })

  test('onSearch 传入分页时按该页加载，不传时回到第一页', async () => {
    const search = vi.fn(async () => [])
    const model = new TableModel({ auto: false, search })
    model.setPagination({ current: 3 })
    await model.onSearch()
    expect(model.pagination.current).toBe(1)
    await model.onSearch({ current: 2, pageSize: 50, total: 100 })
    expect(model.pagination).toMatchObject({ current: 2, pageSize: 50 })
  })

  test('onMount 默认自动加载，auto 为 false 时不加载', async () => {
    const search = vi.fn(async () => [])
    new TableModel({ search }).onMount()
    await tick()
    expect(search).toHaveBeenCalledTimes(1)

    const silent = vi.fn(async () => [])
    new TableModel({ auto: false, search: silent }).onMount()
    await tick()
    expect(silent).not.toHaveBeenCalled()
  })

  test('过期请求结束不会提前复位 loading', async () => {
    let resolveFirst!: (value: ITableResult<{ id: number }>) => void
    let resolveSecond!: (value: ITableResult<{ id: number }>) => void
    const search = vi
      .fn()
      .mockImplementationOnce(() => new Promise<ITableResult<{ id: number }>>(resolve => (resolveFirst = resolve)))
      .mockImplementationOnce(() => new Promise<ITableResult<{ id: number }>>(resolve => (resolveSecond = resolve)))
    const model = new TableModel<{ id: number }>({ auto: false, search })

    const first = model.search()
    await tick()
    const second = model.search()
    await tick()
    expect(model.loading).toBe(true)

    resolveFirst({ records: [{ id: 1 }], pagination: { current: 1, pageSize: 20, total: 1 } })
    await first
    expect(model.loading).toBe(true)

    resolveSecond({ records: [{ id: 2 }], pagination: { current: 1, pageSize: 20, total: 1 } })
    await second
    expect(model.loading).toBe(false)
    expect(model.records).toEqual([{ id: 2 }])
  })

  test('onAdd 成功后回到第一页并刷新', async () => {
    const search = vi.fn(async () => [])
    const model = new TableModel({ auto: false, search, add: async () => true })
    model.setPagination({ current: 3 })
    await expect(model.onAdd({ name: 'new' })).resolves.toBe(true)
    await tick()
    expect(search).toHaveBeenCalledTimes(1)
    expect(model.pagination.current).toBe(1)
  })

  test('onEdit / onRemove 成功后刷新，失败时不动', async () => {
    const search = vi.fn(async () => [])
    const edit = vi.fn(async () => true)
    const remove = vi.fn(async () => false)
    const model = new TableModel<{ id: number }>({ auto: false, search, edit, remove })
    await model.onEdit({ id: 1 })
    await tick()
    expect(search).toHaveBeenCalledTimes(1)
    await model.onRemove({ id: 1 })
    await tick()
    expect(search).toHaveBeenCalledTimes(1)
  })

  test('onRemove 传入回调时用回调代替内置刷新', async () => {
    const search = vi.fn(async () => [])
    const model = new TableModel<{ id: number }>({ auto: false, search, remove: async () => true })
    const cb = vi.fn()
    await model.onRemove({ id: 1 }, cb)
    expect(cb).toHaveBeenCalledTimes(1)
    expect(search).not.toHaveBeenCalled()
  })

  test('resetSearch 清空分页到第一页并携带表单值重新搜索', async () => {
    const search = vi.fn(async () => [])
    const model = new TableModel<{ id: number }, Record<string, unknown>, { keyword?: string }>({
      auto: false,
      search,
    })
    model.form.setValues({ keyword: 'formvk' })
    model.setPagination({ current: 3 })
    await model.resetSearch()
    expect(model.pagination.current).toBe(1)
    expect(search).toHaveBeenCalledWith(
      expect.objectContaining({ keyword: 'formvk' }),
      expect.objectContaining({ current: 1 }),
      expect.objectContaining({
        signal: expect.any(AbortSignal),
        requestId: expect.any(Number),
      })
    )
  })

  test('compile 注入 $table / $state 并编译表达式', () => {
    const model = new TableModel<{ id: number }, { keyword: string }>({
      auto: false,
      state: { keyword: 'formvk' },
      search: async () => [],
    })
    const columns = model.compile([
      { title: '{{$state.keyword}}', dataIndex: 'id' },
      { title: '{{$table.records.length}}', dataIndex: 'id' },
    ])
    expect(columns[0].title).toBe('formvk')
    expect(columns[1].title).toBe(0)
  })

  test('compile 懒合并 scope，保留原型链与 getter', () => {
    const model = new TableModel<{ id: number }, { keyword: string }>({
      auto: false,
      state: { keyword: 'formvk' },
      search: async () => [],
    })
    const scope = Object.create({ $suffix: '!' }) as object
    const columns = model.compile([{ title: '{{$state.keyword + $suffix}}', dataIndex: 'id' }], scope)
    expect(columns[0].title).toBe('formvk!')
  })
})

describe('TableModel incremental 模式', () => {
  interface PageResult {
    records: { id: number }[]
    pagination: IPagination
  }

  function createSearch(total: number) {
    return vi.fn(async (_values: Partial<{ id: number }>, pagination: IPagination): Promise<PageResult> => {
      const start = (pagination.current - 1) * pagination.pageSize
      const end = Math.min(start + pagination.pageSize, total)
      const records = Array.from({ length: Math.max(0, end - start) }, (_, index) => ({
        id: start + index + 1,
      }))
      return { records, pagination: { ...pagination, total } }
    })
  }

  test('loadMore 追加下一页记录并推进分页', async () => {
    const search = createSearch(5)
    const model = new TableModel<{ id: number }>({
      auto: false,
      incremental: true,
      pagination: { pageSize: 2 },
      search,
    })

    await model.search()
    expect(model.records.map(record => record.id)).toEqual([1, 2])
    expect(model.hasMore).toBe(true)
    expect(model.loading).toBe(false)

    await model.loadMore()
    expect(model.records.map(record => record.id)).toEqual([1, 2, 3, 4])
    expect(model.pagination).toMatchObject({ current: 2, total: 5 })
    expect(model.hasMore).toBe(true)

    await model.loadMore()
    expect(model.records.map(record => record.id)).toEqual([1, 2, 3, 4, 5])
    expect(model.hasMore).toBe(false)
    expect(model.loadingMore).toBe(false)

    // 没有更多数据后不再发请求
    await model.loadMore()
    expect(search).toHaveBeenCalledTimes(3)
  })

  test('未开启 incremental 时 loadMore 不执行', async () => {
    const search = vi.fn(async () => [])
    const model = new TableModel({ auto: false, search })

    await model.search()
    await model.loadMore()

    expect(search).toHaveBeenCalledTimes(1)
  })

  test('首次加载完成前不会 loadMore', async () => {
    const search = vi.fn(async () => [])
    const model = new TableModel({ auto: false, incremental: true, search })

    await model.loadMore()

    expect(search).not.toHaveBeenCalled()
  })

  test('loadMore 期间 loadingMore 为 true，并发调用被忽略', async () => {
    let resolveMore!: (value: PageResult) => void
    const search = vi
      .fn()
      .mockResolvedValueOnce({
        records: [{ id: 1 }],
        pagination: { current: 1, pageSize: 1, total: 2 },
      })
      .mockImplementationOnce(() => new Promise<PageResult>(resolve => (resolveMore = resolve)))
    const model = new TableModel<{ id: number }>({
      auto: false,
      incremental: true,
      pagination: { pageSize: 1 },
      search,
    })

    await model.search()
    const pending = model.loadMore()
    expect(model.loadingMore).toBe(true)

    await model.loadMore()
    expect(search).toHaveBeenCalledTimes(2)

    resolveMore({
      records: [{ id: 2 }],
      pagination: { current: 2, pageSize: 1, total: 2 },
    })
    await pending

    expect(model.loadingMore).toBe(false)
    expect(model.records.map(record => record.id)).toEqual([1, 2])
    expect(model.hasMore).toBe(false)
  })

  test('下拉刷新回到第一页并替换记录', async () => {
    const search = createSearch(5)
    const model = new TableModel<{ id: number }>({
      auto: false,
      incremental: true,
      pagination: { pageSize: 2 },
      search,
    })

    await model.search()
    await model.loadMore()
    expect(model.records).toHaveLength(4)

    await model.onSearch()
    expect(model.pagination.current).toBe(1)
    expect(model.records.map(record => record.id)).toEqual([1, 2])
    expect(model.hasMore).toBe(true)
  })

  test('search 返回数组时按本页条数推断 hasMore', async () => {
    const pages = [[{ id: 1 }, { id: 2 }], [{ id: 3 }]]
    const search = vi.fn(async (_values: unknown, pagination: IPagination) => pages[pagination.current - 1] ?? [])
    const model = new TableModel<{ id: number }>({
      auto: false,
      incremental: true,
      pagination: { pageSize: 2 },
      search,
    })

    await model.search()
    expect(model.records.map(record => record.id)).toEqual([1, 2])
    expect(model.hasMore).toBe(true)

    await model.loadMore()
    expect(model.records.map(record => record.id)).toEqual([1, 2, 3])
    expect(model.hasMore).toBe(false)
  })

  test('search 返回 false / void 时不追加也不推进分页', async () => {
    let calls = 0
    const search = vi.fn(async () => {
      calls += 1
      return calls === 1 ? [{ id: 1 }, { id: 2 }] : false
    })
    const model = new TableModel<{ id: number }>({
      auto: false,
      incremental: true,
      pagination: { pageSize: 2 },
      search,
    })

    await model.search()
    await model.loadMore()

    expect(model.records.map(record => record.id)).toEqual([1, 2])
    expect(model.pagination.current).toBe(1)
    expect(model.loadingMore).toBe(false)
  })

  test('首屏加载期间 loading 为 true', async () => {
    const loadingStates: boolean[] = []
    const search = vi.fn(async () => {
      loadingStates.push(model.loading)
      return []
    })
    const model = new TableModel<{ id: number }>({ auto: false, incremental: true, search })

    await model.search()

    expect(loadingStates).toEqual([true])
    expect(model.loading).toBe(false)
  })
})

describe('TableModel 接入 createFetch', () => {
  test('search 第三个参数提供 signal，新搜索会 abort 旧请求', async () => {
    const signals: AbortSignal[] = []
    let resolveFirst!: (value: { id: number }[]) => void
    let resolveSecond!: (value: { id: number }[]) => void
    const search = vi
      .fn()
      .mockImplementationOnce((_values, _pagination, context) => {
        signals.push(context.signal)
        return new Promise<{ id: number }[]>(resolve => (resolveFirst = resolve))
      })
      .mockImplementationOnce((_values, _pagination, context) => {
        signals.push(context.signal)
        return new Promise<{ id: number }[]>(resolve => (resolveSecond = resolve))
      })
    const model = new TableModel<{ id: number }>({ auto: false, search })

    const first = model.search()
    await tick()
    expect(signals).toHaveLength(1)
    const firstSignal = signals[0]
    const second = model.search()
    await tick()
    expect(signals).toHaveLength(2)
    expect(firstSignal.aborted).toBe(true)
    await expect(first).resolves.toBeUndefined()

    // service 忽略 abort 并迟到 resolve，也不能覆盖新结果
    resolveFirst([{ id: 1 }])
    resolveSecond([{ id: 2 }])
    await second
    expect(model.records).toEqual([{ id: 2 }])
    expect(model.loading).toBe(false)
  })

  test('loadMore 期间发起 onSearch 会切换 loading / loadingMore 并取消追加', async () => {
    let resolveMore!: (value: { id: number }[]) => void
    let resolveRefresh!: (value: { id: number }[]) => void
    const search = vi
      .fn()
      .mockResolvedValueOnce([{ id: 1 }])
      .mockImplementationOnce(() => new Promise(resolve => (resolveMore = resolve)))
      .mockImplementationOnce(() => new Promise(resolve => (resolveRefresh = resolve)))
    const model = new TableModel<{ id: number }>({
      auto: false,
      incremental: true,
      pagination: { pageSize: 1 },
      search,
    })

    await model.search()
    const more = model.loadMore()
    expect(model.loadingMore).toBe(true)
    expect(model.loading).toBe(false)

    const refresh = model.onSearch()
    await tick()
    expect(model.loading).toBe(true)
    expect(model.loadingMore).toBe(false)

    resolveMore([{ id: 2 }])
    await expect(more).resolves.toBeUndefined()
    expect(model.records).toEqual([{ id: 1 }])

    resolveRefresh([{ id: 3 }])
    await refresh
    expect(model.records).toEqual([{ id: 3 }])
    expect(model.loading).toBe(false)
    expect(model.loadingMore).toBe(false)
  })

  test('searchOptions.fetch 支持 retry 与生命周期回调，且不污染搜索表单', async () => {
    const search = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce([{ id: 1 }])
    const onRetry = vi.fn()
    const onSuccess = vi.fn()
    const model = new TableModel<{ id: number }, Record<string, unknown>, { keyword?: string }>({
      auto: false,
      search,
      searchOptions: {
        values: { keyword: 'formvk' },
        fetch: {
          retry: { times: 1, delay: 0 },
          onRetry,
          onSuccess,
        },
      },
    })
    expect(model.form.values).toEqual({ keyword: 'formvk' })

    await model.search()

    expect(search).toHaveBeenCalledTimes(2)
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(model.records).toEqual([{ id: 1 }])
  })

  test('onUnmount 取消进行中的搜索并复位 loading', async () => {
    let contextSignal: AbortSignal | undefined
    let resolveSearch!: (value: { id: number }[]) => void
    const search = vi.fn((_values, _pagination, context) => {
      contextSignal = context.signal
      return new Promise<{ id: number }[]>(resolve => (resolveSearch = resolve))
    })
    const model = new TableModel<{ id: number }>({ auto: false, search })

    const pending = model.search()
    await tick()
    expect(model.loading).toBe(true)
    expect(contextSignal).toBeDefined()
    model.onUnmount()

    expect(contextSignal?.aborted).toBe(true)
    await expect(pending).resolves.toBeUndefined()
    expect(model.loading).toBe(false)
    resolveSearch([])
  })
})
