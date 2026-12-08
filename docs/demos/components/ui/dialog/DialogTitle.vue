<script setup lang="ts">
import { DialogTitle, type DialogTitleProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'

import { cn } from '../utils'

const props = defineProps<DialogTitleProps & { class?: HTMLAttributes['class'] }>()
</script>

<template>
  <DialogTitle :class="cn('text-foreground text-base leading-snug font-semibold', props.class)">
    <slot />
  </DialogTitle>
</template>
