<script setup lang="ts">
import type { ArrayField } from '@formvk/vue'
import { RecursionField, useField, useFieldSchema } from '@formvk/vue'
import { computed } from 'vue'

const props = defineProps<{
  addText?: string
  removeText?: string
  /** 新增数组项；配合 schema 的 recordKey 生成稳定键 */
  createItem?: () => unknown
}>()

const field = useField<ArrayField>()
const schema = useFieldSchema()

const items = computed<unknown[]>(() => {
  const value = field.value?.value
  return Array.isArray(value) ? value : []
})

// 支持 JSON Schema 元组 items：按下标取 schema，越界时回退最后一项
function getItemSchema(index: number) {
  const items = schema.value?.items
  if (Array.isArray(items)) return items[index] ?? items[items.length - 1]
  return items
}

// 优先使用 recordKey 生成的稳定键，删除/重排时保留行组件实例
function getItemKey(index: number): string | number {
  return field.value?.getRecordKey?.(index) ?? index
}

function add() {
  field.value?.push(props.createItem ? props.createItem() : {})
}

function remove(index: number) {
  field.value?.remove(index)
}
</script>

<template>
  <div class="dv-array">
    <div v-for="(_item, index) in items" :key="getItemKey(index)" class="dv-array__item">
      <div class="dv-array__header">
        <span>#{{ index + 1 }}</span>
        <button type="button" class="dv-btn dv-btn--danger" @click="remove(index)">
          {{ props.removeText ?? '删除' }}
        </button>
      </div>
      <RecursionField :schema="getItemSchema(index)" :name="index" />
    </div>
    <div>
      <button type="button" class="dv-btn dv-btn--ghost" @click="add">
        {{ props.addText ?? '添加一项' }}
      </button>
    </div>
  </div>
</template>

<style>
.dv-array {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dv-array__item {
  padding: 12px 16px;
  margin-bottom: 12px;
  border: 1px dashed var(--dv-demo-divider);
  border-radius: 8px;
}

.dv-array__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 13px;
  color: var(--dv-demo-text-2);
}
</style>
