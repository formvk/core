<script setup lang="ts">
import { reactiveOmit } from '@vueuse/core'
import { SelectItem, type SelectItemProps, SelectItemText, useForwardProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'

import { cn } from '../utils'

const props = defineProps<SelectItemProps & { class?: HTMLAttributes['class'] }>()

const forwarded = useForwardProps(reactiveOmit(props, 'class'))
</script>

<template>
  <SelectItem
    v-bind="forwarded"
    :class="
      cn(
        'relative flex h-8 w-full cursor-default items-center rounded-sm px-3 text-sm outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:text-black/25 hover:bg-[#f5f5f5] focus:bg-[#f5f5f5] data-[highlighted]:bg-[#f5f5f5] data-[state=checked]:bg-[#e6f4ff] data-[state=checked]:font-semibold dark:data-[disabled]:text-white/25 dark:hover:bg-[#262626] dark:focus:bg-[#262626] dark:data-[highlighted]:bg-[#262626] dark:data-[state=checked]:bg-[#111a2c]',
        props.class
      )
    "
  >
    <SelectItemText>
      <slot />
    </SelectItemText>
  </SelectItem>
</template>
