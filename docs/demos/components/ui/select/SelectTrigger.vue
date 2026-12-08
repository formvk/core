<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { reactiveOmit } from '@vueuse/core'
import { SelectIcon, SelectTrigger, type SelectTriggerProps, useForwardProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'

import { cn } from '../utils'

const props = defineProps<SelectTriggerProps & { class?: HTMLAttributes['class'] }>()

const forwarded = useForwardProps(reactiveOmit(props, 'class'))
</script>

<template>
  <SelectTrigger
    v-bind="forwarded"
    data-demo-ui
    :class="
      cn(
        'border-input data-[placeholder]:text-[#bfbfbf] [&_svg:not([class*=\'text-\'])]:text-black/25 flex h-8 w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 text-sm text-foreground whitespace-nowrap shadow-none transition-[border-color,box-shadow] outline-none hover:border-[#4096ff] focus-visible:border-[#4096ff] focus-visible:shadow-[0_0_0_2px_rgba(5,145,255,0.1)] data-[state=open]:border-[#4096ff] data-[state=open]:shadow-[0_0_0_2px_rgba(5,145,255,0.1)] disabled:cursor-not-allowed disabled:bg-black/[0.04] disabled:text-black/25 dark:bg-transparent dark:data-[placeholder]:text-white/25 dark:[&_svg:not([class*=\'text-\'])]:text-white/25 dark:hover:border-[#4096ff] dark:focus-visible:border-[#4096ff] dark:focus-visible:shadow-[0_0_0_2px_rgba(22,119,255,0.2)] dark:disabled:bg-white/[0.08] dark:disabled:text-white/25 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=\'size-\'])]:size-3.5',
        props.class
      )
    "
  >
    <slot />
    <SelectIcon as-child>
      <ChevronDown class="size-3.5" />
    </SelectIcon>
  </SelectTrigger>
</template>
