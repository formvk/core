<script setup lang="ts">
import type { Field } from '@formvk/core'
import { useField } from '@formvk/vue'
import { computed } from 'vue'

interface Option {
  label: string
  value: unknown
}

const props = defineProps<{
  options?: Option[]
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
}>()

const emit = defineEmits<{
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

// defineModel 展开为 modelValue prop + update:modelValue emit，与适配层的 v-model 契约一致
const modelRef = defineModel<unknown>()

const field = useField<Field>()

function normalize(source: unknown): Option[] {
  if (!Array.isArray(source)) return []
  return source.map(item => {
    if (item && typeof item === 'object') {
      const option = item as Record<string, unknown>
      return {
        label: String(option.label ?? option.title ?? option.value ?? option.key ?? ''),
        value: option.value ?? option.key,
      }
    }
    return { label: String(item), value: item }
  })
}

const resolvedOptions = computed<Option[]>(() => {
  if (props.options?.length) return props.options
  return normalize(field.value?.dataSource)
})
</script>

<template>
  <select
    v-model="modelRef"
    class="dv-select"
    :disabled="disabled"
    @focus="emit('focus', $event)"
    @blur="emit('blur', $event)"
  >
    <option value="" disabled>{{ placeholder ?? '请选择' }}</option>
    <option v-for="option in resolvedOptions" :key="option.value" :value="option.value">
      {{ option.label }}
    </option>
  </select>
</template>
