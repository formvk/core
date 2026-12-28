<script setup lang="ts">
import { Input } from '@formvk/shadcn-vue'
import { ref } from 'vue'

const props = defineProps<{ seed: string; label?: string }>()

// 内部状态：只在挂载时读取 seed，之后完全由组件自己持有，不回写表单
const draft = ref(props.seed)
</script>

<template>
  <label class="dv-row-memo">
    <span>{{ props.label ?? '内部状态' }}</span>
    <Input v-model="draft" :data-memo-seed="props.seed" />
  </label>
</template>

<style>
/* RowMemo 私有样式：持有内部 state 的输入框，随组件自身维护 */
.dv-row-memo {
  display: flex;
  grid-column: 1 / -1;
  gap: 6px;
  align-items: center;
  font-size: 11px;
  color: var(--dv-demo-text-3);
}

.dv-row-memo input[data-slot='control'] {
  flex: 1;
  padding: 3px 6px;
  font-size: 12px;
}
</style>
