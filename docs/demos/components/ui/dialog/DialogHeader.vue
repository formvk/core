<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '../utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <div :class="cn('flex flex-col gap-1 px-6 pt-5 pb-2 text-center sm:text-left', props.class)">
    <slot />
  </div>
</template>
