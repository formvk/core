<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '../utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <div :class="cn('flex flex-col-reverse gap-2 px-6 pt-2 pb-5 sm:flex-row sm:justify-end', props.class)">
    <slot />
  </div>
</template>
