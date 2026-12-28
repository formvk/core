import '@formvk/shadcn-react/styles.css'
import { TableModel } from '@formvk/models'
import { observer } from '@formvk/react'
import { Button } from '@formvk/shadcn-react'
import { useEffect, useState } from 'react'

import './components/demo.css'
import './components/dr-incremental.css'

interface FeedRecord {
  id: number
  title: string
}

const feed: FeedRecord[] = [
  { id: 1, title: 'Login page accepted' },
  { id: 2, title: 'Table filters improved' },
  { id: 3, title: 'Dark theme shipped' },
  { id: 4, title: 'Mobile layout fixed' },
  { id: 5, title: 'API client upgraded' },
  { id: 6, title: 'Docs examples added' },
  { id: 7, title: 'Cache layer wired up' },
  { id: 8, title: 'Build time reduced' },
  { id: 9, title: 'Search ranking tuned' },
  { id: 10, title: 'Release notes drafted' },
  { id: 11, title: 'v1.2.0-beta published' },
]

function createTable() {
  return new TableModel<FeedRecord>({
    incremental: true,
    pagination: { current: 1, pageSize: 4 },
    search: async (_values, pagination) => {
      // Simulate a mobile API delay so loading / loadingMore states are visible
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
          <strong>Project activity</strong>
          <Button
            type="button"
            className="dr-incremental__refresh"
            disabled={table.loading || table.loadingMore}
            onClick={() => void table.onSearch().catch(() => {})}
          >
            {table.loading ? 'Refreshing…' : 'Pull to refresh'}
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
          {table.loadingMore ? 'Loading…' : table.hasMore ? 'Load more' : 'No more data'}
        </Button>

        <p className="dr-incremental__meta">
          Loaded {table.records.length} / {table.pagination.total} · page {table.pagination.current}
        </p>
      </div>
    </div>
  )
})
