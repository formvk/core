<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '../utils'
import { buttonVariants, type ButtonVariants } from './variants'

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariants['variant']
    size?: ButtonVariants['size']
    type?: 'button' | 'submit' | 'reset'
    class?: HTMLAttributes['class']
  }>(),
  { variant: 'default', size: 'default', type: 'button' }
)
</script>

<template>
  <button
    :type="props.type"
    data-demo-ui
    :class="cn(buttonVariants({ variant: props.variant, size: props.size }), props.class)"
  >
    <slot />
  </button>
</template>
