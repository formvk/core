<script setup lang="ts">
import { computed } from 'vue'

import { Input as InputPrimitive } from './ui/input'

// defineModel 展开为 modelValue prop + update:modelValue emit，与适配层的 v-model 契约一致
const modelRef = defineModel<unknown>()

const props = defineProps<{
  type?: string
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
}>()

const emit = defineEmits<{
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

// 原生 input 的值统一为字符串，number 类型在写回表单时转换
const value = computed({
  get: () => String(modelRef.value ?? ''),
  set: next => {
    modelRef.value = props.type === 'number' ? (next === '' ? undefined : Number(next)) : next
  },
})
</script>

<template>
  <InputPrimitive
    v-model="value"
    class="dv-input"
    :type="type ?? 'text'"
    :placeholder="placeholder"
    :disabled="disabled"
    :readonly="readOnly"
    @focus="emit('focus', $event)"
    @blur="emit('blur', $event)"
  />
</template>
