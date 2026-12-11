<script setup lang="ts">
import type { Field } from '@formvk/vue'
import { useField } from '@formvk/vue'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label?: string
    description?: string
    required?: boolean
    errors?: string[]
  }>(),
  // Boolean props default to false in Vue; keep undefined so field state can win
  { required: undefined }
)

const field = useField<Field>()

const fieldTitle = computed(() => field.value?.title as string | undefined)
const fieldDescription = computed(() => field.value?.description as string | undefined)
const fieldRequired = computed(() => !!field.value?.required)
const fieldErrors = computed(() => (field.value?.selfErrors ?? []) as string[])
</script>

<template>
  <div class="dv-field">
    <span class="dv-field__label">
      <em v-if="props.required ?? fieldRequired" class="dv-field__required">*</em>
      {{ props.label ?? fieldTitle }}
    </span>
    <span class="dv-field__control">
      <slot />
      <span v-if="props.description ?? fieldDescription" class="dv-field__description">
        {{ props.description ?? fieldDescription }}
      </span>
      <span v-for="error in props.errors ?? fieldErrors" :key="error" class="dv-field__error">
        {{ error }}
      </span>
    </span>
  </div>
</template>

<style>
.dv-field {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr);
  gap: 4px 16px;
  align-items: start;
  margin-bottom: 14px;
}

.dv-field__label {
  padding-top: 6px;
  font-size: 14px;
  font-weight: 400;
  line-height: 1.5714;
  color: var(--dv-demo-text-1);
}

.dv-field__required {
  margin-right: 4px;
  font-style: normal;
  color: var(--dv-demo-danger);
}

.dv-field__control {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.dv-field__description {
  font-size: 12px;
  color: var(--dv-demo-text-2);
}

.dv-field__error {
  font-size: 12px;
  color: var(--dv-demo-danger);
}

@media (width <= 640px) {
  .dv-field {
    grid-template-columns: 1fr;
  }

  .dv-field__label {
    padding-top: 0;
  }
}
</style>
