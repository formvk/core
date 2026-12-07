<script setup lang="ts">
import { TableModel } from '@formvk/models'
import { onMounted } from 'vue'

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

const table = new TableModel<FeedRecord>({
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

onMounted(() => table.onMount())
</script>

<template>
  <div class="dv-demo">
    <div class="dv-incremental">
      <div class="dv-incremental__head">
        <strong>Project activity</strong>
        <button
          type="button"
          class="dv-incremental__refresh"
          :disabled="table.loading || table.loadingMore"
          @click="table.onSearch()"
        >
          {{ table.loading ? 'Refreshing…' : 'Pull to refresh' }}
        </button>
      </div>

      <ul class="dv-incremental__list">
        <li v-for="record in table.records" :key="record.id" class="dv-incremental__item">
          <span>{{ record.title }}</span>
          <small>#{{ record.id }}</small>
        </li>
      </ul>

      <button
        type="button"
        class="dv-incremental__more"
        :disabled="table.loading || table.loadingMore || !table.hasMore"
        @click="table.loadMore()"
      >
        {{ table.loadingMore ? 'Loading…' : table.hasMore ? 'Load more' : 'No more data' }}
      </button>

      <p class="dv-incremental__meta">
        Loaded {{ table.records.length }} / {{ table.pagination.total }} · page {{ table.pagination.current }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.dv-incremental {
  max-width: 380px;
  margin: 0 auto;
  overflow: hidden;
  background: var(--dv-demo-bg);
  border: 1px solid var(--dv-demo-divider);
  border-radius: 12px;
}

.dv-incremental__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--dv-demo-divider);
}

.dv-incremental__refresh,
.dv-incremental__more {
  padding: 5px 12px;
  font-size: 12px;
  color: var(--dv-demo-text-1);
  cursor: pointer;
  background: var(--dv-demo-bg-soft);
  border: 1px solid var(--dv-demo-divider);
  border-radius: 999px;
}

.dv-incremental__refresh:disabled,
.dv-incremental__more:disabled {
  cursor: default;
  opacity: 0.6;
}

.dv-incremental__list {
  max-height: 260px;
  padding: 4px 16px;
  margin: 0;
  overflow-y: auto;
  list-style: none;
}

.dv-incremental__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  font-size: 14px;
  color: var(--dv-demo-text-1);
  border-bottom: 1px dashed var(--dv-demo-divider);
}

.dv-incremental__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  font-size: 14px;
  color: var(--dv-demo-text-1);
  border-bottom: 1px dashed var(--dv-demo-divider);
}

.dv-incremental__item:last-child {
  border-bottom: 0;
}

.dv-incremental__item small {
  color: var(--dv-demo-text-3);
}

.dv-incremental__more {
  display: block;
  width: calc(100% - 32px);
  margin: 4px 16px 10px;
  border-radius: 8px;
}

.dv-incremental__meta {
  padding: 0 16px 14px;
  margin: 0;
  font-size: 12px;
  color: var(--dv-demo-text-2);
  text-align: center;
}
</style>
