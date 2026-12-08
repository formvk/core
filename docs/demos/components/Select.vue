<script setup lang="ts">
import type { Field } from '@formvk/core'
import { useField } from '@formvk/vue'
import { computed } from 'vue'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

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

// reka-ui 的 Select 值统一走字符串，这里用下标做稳定映射，选项值保持原类型
const selected = computed(() => {
  const index = resolvedOptions.value.findIndex(option => String(option.value) === String(modelRef.value))
  return index >= 0 ? String(index) : undefined
})

function handleChange(next: unknown) {
  modelRef.value = resolvedOptions.value[Number(next)]?.value
}
</script>

<template>
  <Select :model-value="selected" :disabled="disabled || readOnly" @update:model-value="handleChange">
    <SelectTrigger class="dv-select" @focus="emit('focus', $event)" @blur="emit('blur', $event)">
      <SelectValue :placeholder="placeholder ?? '请选择'" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem v-for="(option, index) in resolvedOptions" :key="index" :value="String(index)">
        {{ option.label }}
      </SelectItem>
    </SelectContent>
  </Select>
</template>
