<script setup lang="ts" generic="TRecord">
import { computed } from 'vue'

interface TableColumn {
  key: string
  title: string
}

interface TableAction {
  label: string
  danger?: boolean
  onClick: (record: TRecord) => void
}

interface TablePagination {
  current: number
  pageSize: number
  total: number
}

const props = withDefaults(
  defineProps<{
    columns: TableColumn[]
    records: TRecord[]
    actions?: TableAction[]
    pagination?: TablePagination
    empty?: string
    actionsTitle?: string
    prevText?: string
    nextText?: string
    createText?: string
  }>(),
  { empty: '暂无数据', actionsTitle: '操作', prevText: '上一页', nextText: '下一页' }
)

const emit = defineEmits<{
  create: []
  pageChange: [current: number]
}>()

const pageCount = computed(() =>
  props.pagination ? Math.max(1, Math.ceil(props.pagination.total / props.pagination.pageSize)) : 1
)

// 动态列按字典读取单元格；表格不依赖具体记录结构，读取边界统一收窄
function cell(record: TRecord, key: string): unknown {
  return (record as Record<string, unknown>)[key]
}

function rowKey(record: TRecord, index: number): unknown {
  return (record as Record<string, unknown>).id ?? index
}
</script>

<template>
  <div class="dv-table">
    <div v-if="$slots.toolbar" class="dv-table__toolbar">
      <slot name="toolbar" />
    </div>

    <table class="dv-table__table">
      <thead>
        <tr>
          <th v-for="column in columns" :key="column.key">{{ column.title }}</th>
          <th v-if="actions?.length">{{ actionsTitle }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(record, index) in records" :key="rowKey(record, index)">
          <td v-for="column in columns" :key="column.key">{{ cell(record, column.key) }}</td>
          <td v-if="actions?.length" class="dv-table__actions">
            <button
              v-for="action in actions"
              :key="action.label"
              :class="['dv-table__btn', action.danger ? 'dv-table__btn--danger' : 'dv-table__btn--ghost']"
              @click="action.onClick(record)"
            >
              {{ action.label }}
            </button>
          </td>
        </tr>
        <tr v-if="records.length === 0">
          <td :colspan="columns.length + (actions?.length ? 1 : 0)" class="dv-table__empty">{{ empty }}</td>
        </tr>
      </tbody>
    </table>

    <div v-if="pagination || createText" class="dv-table__footer">
      <template v-if="pagination">
        <button
          class="dv-table__btn dv-table__btn--ghost"
          :disabled="pagination.current <= 1"
          @click="emit('pageChange', pagination.current - 1)"
        >
          {{ prevText }}
        </button>
        <span>{{ pagination.current }} / {{ pageCount }}</span>
        <button
          class="dv-table__btn dv-table__btn--ghost"
          :disabled="pagination.current >= pageCount"
          @click="emit('pageChange', pagination.current + 1)"
        >
          {{ nextText }}
        </button>
      </template>
      <button v-if="createText" class="dv-table__btn dv-table__create" @click="emit('create')">{{ createText }}</button>
    </div>
  </div>
</template>

<style>
.dv-table {
  margin-top: 16px;
  font-size: 14px;
  color: var(--dv-demo-text-1, #1f1f1f);
}

.dv-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 14px;
}

.dv-table__table {
  width: 100%;
  border-collapse: collapse;
}

.dv-table__table th,
.dv-table__table td {
  padding: 8px 12px;
  text-align: left;
  border-bottom: 1px solid var(--dv-demo-divider, #f0f0f0);
}

.dv-table__table th {
  font-weight: 500;
  color: var(--dv-demo-text-2, #8c8c8c);
}

.dv-table__actions {
  white-space: nowrap;
}

.dv-table__empty {
  color: var(--dv-demo-text-2, #8c8c8c);
}

.dv-table__footer {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-top: 14px;
  font-size: 13px;
  color: var(--dv-demo-text-2, #8c8c8c);
}

.dv-table__btn {
  padding: 7px 16px;
  border: 1px solid transparent;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--dv-demo-on-brand, #fff);
  cursor: pointer;
  background-color: var(--dv-demo-brand, #1677ff);
  transition:
    opacity 0.2s,
    border-color 0.2s,
    color 0.2s;
}

.dv-table__btn:hover {
  opacity: 0.88;
}

.dv-table__btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.dv-table__btn--ghost {
  color: var(--dv-demo-text-1, #1f1f1f);
  background-color: transparent;
  border-color: var(--dv-demo-divider, #f0f0f0);
}

.dv-table__btn--danger {
  color: var(--dv-demo-danger, #ff4d4f);
  background-color: transparent;
}

.dv-table__create {
  margin-left: auto;
}
</style>
