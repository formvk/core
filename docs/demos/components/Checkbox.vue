<script setup lang="ts">
import { computed } from 'vue'

import { Checkbox as CheckboxPrimitive } from './ui/checkbox'

// defineModel 展开为 modelValue prop + update:modelValue emit，与适配层的 v-model 契约一致
const modelRef = defineModel<boolean>()

defineProps<{
  disabled?: boolean
  readOnly?: boolean
}>()

const emit = defineEmits<{
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

const checked = computed({
  get: () => modelRef.value ?? false,
  set: next => {
    modelRef.value = next
  },
})
</script>

<template>
  <CheckboxPrimitive
    v-model="checked"
    class="dv-checkbox"
    :disabled="disabled || readOnly"
    @focus="emit('focus', $event)"
    @blur="emit('blur', $event)"
  />
</template>

<style>
/* checkbox 与同一行输入框的文字基线对齐 */
.dv-checkbox {
  margin-top: 8px;
}
</style>
