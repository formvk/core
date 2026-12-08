<script setup lang="ts">
import { reactiveOmit } from '@vueuse/core'
import { SelectValue, type SelectValueProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'

import { cn } from '../utils'

const props = defineProps<SelectValueProps & { class?: HTMLAttributes['class'] }>()

const forwarded = reactiveOmit(props, 'class')
</script>

<template>
  <SelectValue v-bind="forwarded" :class="cn('*:data-[slot=select-value]:line-clamp-1', props.class)" />
</template>
