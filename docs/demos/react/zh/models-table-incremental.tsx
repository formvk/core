import '@formvk/shadcn-react/styles.css'
import { TableModel } from '@formvk/models'
import { observer } from '@formvk/react'
import { Button } from '@formvk/shadcn-react'
import { useEffect, useState } from 'react'

import '../components/demo.css'
import '../components/dr-incremental.css'

interface FeedRecord {
  id: number
  title: string
}

const feed: FeedRecord[] = [
  { id: 1, title: '登录页验收通过' },
  { id: 2, title: '表格筛选优化' },
  { id: 3, title: '暗色主题上线' },
  { id: 4, title: '移动端布局修复' },
  { id: 5, title: 'API 客户端升级' },
  { id: 6, title: '文档示例补齐' },
  { id: 7, title: '缓存层接入' },
  { id: 8, title: '构建速度优化' },
  { id: 9, title: '搜索排序调整' },
  { id: 10, title: '发布说明整理' },
  { id: 11, title: '1.2.0-beta 发布' },
]

function createTable() {
  return new TableModel<FeedRecord>({
    incremental: true,
    pagination: { current: 1, pageSize: 4 },
    search: async (_values, pagination) => {
      // 模拟接口延迟，便于观察 loading / loadingMore
      await new Promise(resolve => setTimeout(resolve, 200))
      const start = (pagination.current - 1) * pagination.pageSize
      return {
        records: feed.slice(start, start + pagination.pageSize),
        pagination: { ...pagination, total: feed.length },
      }
    },
  })
}

export default observer(function ModelsTableIncrementalDemo() {
  const [table] = useState(createTable)

  useEffect(() => {
    table.onMount()
  }, [table])

  return (
    <div className="dr-demo">
      <div className="dr-incremental">
        <div className="dr-incremental__head">
          <strong>项目动态</strong>
          <Button
            type="button"
            className="dr-incremental__refresh"
            disabled={table.loading || table.loadingMore}
            onClick={() => void table.onSearch().catch(() => {})}
          >
            {table.loading ? '刷新中…' : '下拉刷新'}
          </Button>
        </div>

        <ul className="dr-incremental__list">
          {table.records.map(record => (
            <li key={record.id} className="dr-incremental__item">
              <span>{record.title}</span>
              <small>#{record.id}</small>
            </li>
          ))}
        </ul>

        <Button
          type="button"
          className="dr-incremental__more"
          disabled={table.loading || table.loadingMore || !table.hasMore}
          onClick={() => void table.loadMore().catch(() => {})}
        >
          {table.loadingMore ? '加载中…' : table.hasMore ? '加载更多' : '没有更多了'}
        </Button>

        <p className="dr-incremental__meta">
          已加载 {table.records.length} / {table.pagination.total} 条 · 第 {table.pagination.current} 页
        </p>
      </div>
    </div>
  )
})
