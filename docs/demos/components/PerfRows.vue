<script setup lang="ts">
import type { ArrayField } from '@formvk/vue'
import { RecursionField, useField, useFieldSchema } from '@formvk/vue'
import { computed } from 'vue'

import RowMemo from './RowMemo.vue'

const props = defineProps<{ memoLabel?: string }>()

const field = useField<ArrayField>()
const schema = useFieldSchema()

const items = computed<Record<string, unknown>[]>(() => {
  const value = field.value?.value
  return Array.isArray(value) ? value : []
})

// 支持 JSON Schema 元组 items：按下标取 schema，越界时回退最后一项
function getItemSchema(index: number) {
  const items = schema.value?.items
  if (Array.isArray(items)) return items[index] ?? items[items.length - 1]
  return items
}

// 优先使用 recordKey 生成的稳定键；未配置 recordKey 时退回下标
function getItemKey(index: number): string | number {
  return field.value?.getRecordKey(index) ?? index
}
</script>

<template>
  <div class="dv-perf-array">
    <div v-for="(item, index) in items" :key="getItemKey(index)" class="dv-perf-array__row">
      <!-- 位置与数据 id 一起显示：删除首行后可以直观看出内部状态挂在哪份数据上 -->
      <span class="dv-perf-array__index">#{{ index }} · {{ item?.id }}</span>
      <!-- 纯内部状态控件，不写回表单；用来观察组件实例是否随数据行移动 -->
      <RowMemo :seed="String(item?.id ?? '')" :label="props.memoLabel" />
      <RecursionField :schema="getItemSchema(index)" :name="index" />
    </div>
  </div>
</template>

<style>
.dv-perf-array {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 12px;
  max-height: 480px;
  padding: 8px;
  margin-top: 16px;
  overflow: auto;
  border: 1px solid var(--dv-demo-divider);
  border-radius: 8px;
}

/* 每行记录一张卡片：字段两列排布，被校验的下拉框铺满卡片底部 */
.dv-perf-array__row {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  align-items: center;
  padding: 30px 10px 10px;
  border: 1px solid var(--dv-demo-divider);
  border-radius: 8px;
  background: var(--dv-demo-bg-soft);
}

.dv-perf-array__row input[data-slot='control'],
.dv-perf-array__row [role='combobox'] {
  padding: 4px 6px;
  font-size: 12px;
}

/* 卡片里的 FormItem 装饰器改为上下布局，错误信息显示在下拉框下方 */
.dv-perf-array__row [data-slot='form-item'] {
  grid-column: 1 / -1;
  grid-template-columns: 1fr;
  gap: 2px;
  margin-bottom: 0;
}

.dv-perf-array__row [data-slot='label'] {
  padding-top: 0;
  font-size: 12px;
}

.dv-perf-array__index {
  position: absolute;
  top: 8px;
  left: 10px;
  padding: 1px 6px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--dv-demo-text-3);
  background: var(--dv-demo-default-soft);
  border-radius: 999px;
}

/* 每行一个持有内部 state 的输入框：key 模式不同，删除后它的内容是否跟着数据走也不同；
   对应样式跟随 RowMemo 组件自身维护 */

@media (width <= 640px) {
  .dv-perf-array {
    grid-template-columns: 1fr;
  }
}
</style>
