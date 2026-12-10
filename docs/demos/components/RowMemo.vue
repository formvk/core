<script setup lang="ts">
import { ref } from 'vue'

import Input from './Input.vue'

const props = defineProps<{ seed: string; label?: string }>()

// 内部状态：只在挂载时读取 seed，之后完全由组件自己持有，不回写表单
const draft = ref(props.seed)
</script>

<template>
  <label class="dv-perf-array__memo">
    <span>{{ props.label ?? '内部状态' }}</span>
    <Input v-model="draft" :data-memo-seed="props.seed" />
  </label>
</template>
