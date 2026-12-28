<script setup lang="ts">
import { TableModel } from '@formvk/models'

import '@formvk/shadcn-vue/styles.css'
import '../components/demo.css'
import { Button } from '@formvk/shadcn-vue'
import { onMounted } from 'vue'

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

const table = new TableModel<FeedRecord>({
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

onMounted(() => table.onMount())
</script>

<template>
  <div class="dv-demo">
    <div class="dv-incremental">
      <div class="dv-incremental__head">
        <strong>项目动态</strong>
        <Button
          type="button"
          class="dv-incremental__refresh"
          :disabled="table.loading || table.loadingMore"
          @click="table.onSearch().catch(() => {})"
        >
          {{ table.loading ? '刷新中…' : '下拉刷新' }}
        </Button>
      </div>

      <ul class="dv-incremental__list">
        <li v-for="record in table.records" :key="record.id" class="dv-incremental__item">
          <span>{{ record.title }}</span>
          <small>#{{ record.id }}</small>
        </li>
      </ul>

      <Button
        type="button"
        class="dv-incremental__more"
        :disabled="table.loading || table.loadingMore || !table.hasMore"
        @click="table.loadMore().catch(() => {})"
      >
        {{ table.loadingMore ? '加载中…' : table.hasMore ? '加载更多' : '没有更多了' }}
      </Button>

      <p class="dv-incremental__meta">
        已加载 {{ table.records.length }} / {{ table.pagination.total }} 条 · 第 {{ table.pagination.current }} 页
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
