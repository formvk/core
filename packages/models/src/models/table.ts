/* oxlint-disable typescript/no-explicit-any -- TableOptions/TableModel 的公开泛型默认值需保持 any：未指定记录、状态或表单值类型时允许任意对象结构，收窄为 Record<string, unknown> 会破坏现有调用方的属性访问 */
import type { Form, IFormProps } from '@formvk/core'
import { createForm } from '@formvk/core'
import { computed, markRaw, observable, shallowRef } from '@formvk/reactive'
import type { Stringify } from '@formvk/schema'
import { Schema } from '@formvk/schema'
import { clone, lazyMerge } from '@formvk/shared'

import type { IPagination, ITableResult } from '../types'
import { isFetchError } from '../utils/fetch'
import type { FetchInfo, FetchModel, FetchRetryOptions } from './fetch'
import { createFetch } from './fetch'
import type { PopupOptions } from './popup'
import { PopupModel } from './popup'

export interface TableSearchParams<ISearchValues extends object = any> {
  values: ISearchValues
  pagination: IPagination
  append: boolean
}

export type TableSearchResult<IRecord extends object = any> = ITableResult<IRecord> | false | void | IRecord[]

export interface TableSearchContext {
  signal: AbortSignal
  requestId: number
}

export interface TableSearchFetchOptions<IRecord extends object = any, ISearchValues extends object = any> {
  timeout?: number
  retry?: number | FetchRetryOptions
  debounce?: number
  dedupe?: boolean
  key?: (params: TableSearchParams<ISearchValues>) => string
  signal?: AbortSignal
  onBefore?: (info: FetchInfo<TableSearchResult<IRecord>, TableSearchParams<ISearchValues>>) => void | Promise<void>
  onSuccess?: (
    data: TableSearchResult<IRecord>,
    info: FetchInfo<TableSearchResult<IRecord>, TableSearchParams<ISearchValues>>
  ) => void
  onError?: (error: unknown, info: FetchInfo<TableSearchResult<IRecord>, TableSearchParams<ISearchValues>>) => void
  onFinally?: (info: FetchInfo<TableSearchResult<IRecord>, TableSearchParams<ISearchValues>>) => void
  onRetry?: (error: unknown, info: FetchInfo<TableSearchResult<IRecord>, TableSearchParams<ISearchValues>>) => void
  onCancel?: (info: FetchInfo<TableSearchResult<IRecord>, TableSearchParams<ISearchValues>>) => void
}

export interface TableSearchOptions<
  ISearchValues extends object = any,
  IRecord extends object = any,
> extends IFormProps<ISearchValues> {
  /**
   * 表格搜索请求配置：复用 createFetch 的超时、重试、防抖、dedupe 与生命周期回调。
   * mode 固定为 latest，缓存与轮询由 TableModel 内部管理。
   */
  fetch?: TableSearchFetchOptions<IRecord, ISearchValues>
}

export interface TableOptions<
  IRecord extends object = any,
  IState extends object = any,
  ISearchValues extends object = Partial<IRecord>,
  IEditValues extends object = Partial<IRecord>,
  IAddValues extends object = Partial<IRecord>,
> {
  state?: IState
  /**
   * 搜索方法
   * @param values 搜索表单数据
   * @param pagination 分页数据
   * @param context 请求上下文，可通过 signal 取消底层请求
   * @returns 表格数据
   */
  search?: (
    values: ISearchValues,
    pagination: IPagination,
    context?: TableSearchContext
  ) => Promise<TableSearchResult<IRecord>>
  /**
   * 编辑方法
   * @param values 编辑表单数据
   * @returns 是否成功，返回 true 时会自动刷新表格数据
   */
  edit?: (values: IEditValues) => Promise<boolean | void>
  /**
   * 新增方法
   * @param values 新增表单数据
   * @returns 是否成功，返回 true 时会自动刷新表格数据并把分页重置到第一页
   */
  add?: (values: IAddValues) => Promise<boolean | void>
  /**
   * 删除方法
   * @param record 要删除的记录
   * @returns 是否成功，返回 true 时会自动刷新表格数据
   */
  remove?: (record: IRecord) => Promise<boolean | void>
  /**
   * 是否在挂载时自动加载
   * @default true
   */
  auto?: boolean
  addOptions?: PopupOptions<IAddValues>
  editOptions?: PopupOptions<IEditValues>
  searchOptions?: TableSearchOptions<ISearchValues, IRecord>
  pagination?: Partial<IPagination>
  /**
   * 递增模式：开启后可用 `loadMore()` 加载下一页并追加记录，适合移动端上拉加载更多；
   * 下拉刷新仍通过 `onSearch()` / `search()` 回到第一页并替换记录。
   * @default false
   */
  incremental?: boolean
}

/**
 * 表格模型：聚合搜索表单、分页、记录、新增/编辑弹窗与删除动作。
 * 只负责数据流转，渲染交给 React / Vue 的表格容器；
 * 开启 `incremental` 后支持分页追加（上拉加载更多）。
 */
@markRaw
export class TableModel<
  IRecord extends object = any,
  IState extends object = any,
  ISearchValues extends object = any,
  IEditValues extends object = any,
  IAddValues extends object = any,
> {
  static defaultPagination: IPagination = {
    current: 1,
    pageSize: 20,
    total: 0,
  }

  @observable accessor state: IState

  @shallowRef accessor form: Form<ISearchValues>

  @shallowRef accessor pagination: IPagination = {
    ...TableModel.defaultPagination,
  }

  @shallowRef accessor records: IRecord[] = []

  /** 首屏 / 下拉刷新加载中，由内部搜索请求状态派生 */
  @computed get loading(): boolean {
    return this.searchFetch.loading && this.searchFetch.params?.append !== true
  }

  /** 上拉加载更多进行中，由内部搜索请求状态派生 */
  @computed get loadingMore(): boolean {
    return this.searchFetch.loading && this.searchFetch.params?.append === true
  }

  /** 是否还有下一页，仅在 incremental 模式下用于控制 loadMore */
  @shallowRef accessor hasMore = true

  private loaded = false

  private loadId = 0

  private searchFetch: FetchModel<TableSearchResult<IRecord>, TableSearchParams<ISearchValues>>

  @shallowRef accessor addPopup: PopupModel<IAddValues>

  @shallowRef accessor editPopup: PopupModel<IEditValues>

  constructor(public options: TableOptions<IRecord, IState, ISearchValues, IEditValues, IAddValues>) {
    const { fetch: searchFetchOptions, ...searchFormOptions } = options.searchOptions ?? {}
    this.form = createForm<ISearchValues>(searchFormOptions)
    this.addPopup = new PopupModel(values => this.onAdd(values), options.addOptions)
    this.editPopup = new PopupModel(values => this.onEdit(values), options.editOptions)
    this.state = options.state || ({} as IState)
    this.searchFetch = createFetch<TableSearchResult<IRecord>, TableSearchParams<ISearchValues>>(
      async ({ values, pagination }, context) =>
        this.options.search?.(values, pagination, {
          signal: context.signal,
          requestId: context.requestId,
        }),
      {
        ...searchFetchOptions,
        auto: false,
        mode: 'latest',
        keepPreviousData: true,
        cacheTime: 0,
        staleTime: 0,
      }
    )
    this.setPagination(options.pagination)
  }

  setPagination(pagination?: Partial<IPagination>) {
    if (pagination) {
      this.pagination = { ...this.pagination, ...pagination }
    }
  }

  /**
   * 调用 search 并写入结果：数组按条数计算 total，对象合并其分页信息。
   * append 为 true 时把本页记录追加到现有列表，并推进分页。
   */
  private async load(values: ISearchValues, append = false) {
    const loadId = ++this.loadId
    const nextPagination = {
      ...this.pagination,
      current: this.pagination.current + 1,
    }
    const pagination = append ? nextPagination : this.pagination
    try {
      const result = await this.searchFetch.execute({ values, pagination, append })
      // 已有更新的加载（如下拉刷新）发起时，丢弃过期结果
      if (loadId !== this.loadId || !result) {
        return result
      }
      if (Array.isArray(result)) {
        const records = append ? this.records.concat(result) : result
        this.records = records
        this.setPagination({
          ...(append ? { current: nextPagination.current } : {}),
          total: records.length,
        })
        // 数组结果没有 total，按本页条数是否达到 pageSize 推断下一页
        this.hasMore = result.length >= this.pagination.pageSize
      } else {
        const pageRecords = result.records || []
        this.records = append ? this.records.concat(pageRecords) : pageRecords
        this.setPagination(result.pagination || (append ? { current: nextPagination.current } : undefined))
        this.hasMore =
          result.pagination?.total !== undefined
            ? this.records.length < result.pagination.total
            : pageRecords.length >= this.pagination.pageSize
      }
      this.loaded = true
      return result
    } catch (error) {
      // 被更新请求取代的旧搜索静默返回 undefined，保持原有“过期结果丢弃”的调用习惯
      if (isFetchError(error, 'CANCELED')) {
        return undefined
      }
      throw error
    }
  }

  /**
   * 执行新增/编辑，成功后回到第一页刷新
   */
  private async mutate<IValues extends object>(
    action: ((values: IValues) => Promise<boolean | void>) | undefined,
    values: IValues
  ) {
    const result = await action?.(values)
    if (result) {
      this.setPagination({ current: 1 })
      void this.search().catch(() => {})
    }
    return result
  }

  /**
   * 重置搜索表单并从第一页重新加载
   */
  async resetSearch() {
    try {
      this.form.setLoading(true)
      this.setPagination({ current: 1 })
      await this.load(clone(this.form.values))
    } finally {
      this.form.setLoading(false)
    }
  }

  /**
   * 翻页搜索，不传分页时回到第一页
   */
  async onSearch(pagination?: IPagination) {
    this.setPagination(pagination || { current: 1 })
    return this.search()
  }

  /**
   * 提交搜索表单并加载数据
   */
  async search() {
    return this.form.submit(values => this.load(values))
  }

  /**
   * 追加加载下一页（仅 incremental 模式生效）。
   * 首次加载完成前、正在加载或没有更多数据时不会发起请求；适合上拉加载更多。
   */
  async loadMore() {
    if (this.options.incremental !== true || !this.loaded || this.loading || this.loadingMore || !this.hasMore) {
      return
    }
    return this.load(clone(this.form.values), true)
  }

  onMount() {
    if (this.options.auto !== false) {
      void this.onSearch().catch(() => {})
    }
  }

  onUnmount() {
    this.searchFetch.onUnmount()
  }

  async onAdd(values: IAddValues) {
    return this.mutate(this.options.add, values)
  }

  async onEdit(values: IEditValues) {
    return this.mutate(this.options.edit, values)
  }

  /**
   * 删除记录
   * @param record 要删除的记录
   * @param cb 删除成功后的回调，传入时代替内置的 search 调用（可 await）
   * @returns 是否成功
   */
  async onRemove(record: IRecord, cb?: () => unknown) {
    const result = await this.options.remove?.(record)
    if (result) {
      if (cb) {
        await cb()
      } else {
        void this.search().catch(() => {})
      }
    }
    return result
  }

  compile<T>(columns: Stringify<T>[], scope: object = {}): T[] {
    return Schema.compile(
      columns,
      lazyMerge(scope, {
        $table: this,
        $state: this.state,
      })
    )
  }
}
