<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '../utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()

const model = defineModel<string>()
</script>

<template>
  <textarea
    v-model="model"
    data-demo-ui
    :class="
      cn(
        'flex min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-1.5 text-sm text-foreground shadow-none transition-[border-color,box-shadow] outline-none placeholder:text-[#bfbfbf] hover:border-[#4096ff] focus-visible:border-[#4096ff] focus-visible:shadow-[0_0_0_2px_rgba(5,145,255,0.1)] disabled:cursor-not-allowed disabled:bg-black/[0.04] disabled:text-black/25 dark:bg-transparent dark:placeholder:text-white/25 dark:hover:border-[#4096ff] dark:focus-visible:border-[#4096ff] dark:focus-visible:shadow-[0_0_0_2px_rgba(22,119,255,0.2)] dark:disabled:bg-white/[0.08] dark:disabled:text-white/25',
        'aria-invalid:border-[#ff4d4f] aria-invalid:hover:border-[#ff7875] aria-invalid:focus-visible:border-[#ff4d4f] aria-invalid:focus-visible:shadow-[0_0_0_2px_rgba(255,77,79,0.1)]',
        props.class
      )
    "
  />
</template>
