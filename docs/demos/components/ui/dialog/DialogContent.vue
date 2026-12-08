<script setup lang="ts">
import { X } from '@lucide/vue'
import { reactiveOmit } from '@vueuse/core'
import {
  DialogClose,
  DialogContent,
  type DialogContentEmits,
  type DialogContentProps,
  DialogOverlay,
  DialogPortal,
  useForwardPropsEmits,
} from 'reka-ui'
import type { HTMLAttributes } from 'vue'

import { cn } from '../utils'

defineOptions({ inheritAttrs: false })

const props = defineProps<DialogContentProps & { class?: HTMLAttributes['class'] }>()
const emits = defineEmits<DialogContentEmits>()

const forwarded = useForwardPropsEmits(reactiveOmit(props, 'class'), emits)
</script>

<template>
  <DialogPortal>
    <DialogOverlay data-demo-ui class="fixed inset-0 z-50 bg-black/45" />
    <DialogContent
      v-bind="{ ...forwarded, ...$attrs }"
      data-demo-ui
      :class="
        cn(
          'bg-background fixed top-[50%] left-[50%] z-50 grid max-h-[calc(100vh-4rem)] w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-0 overflow-y-auto rounded-lg p-0 shadow-[0_6px_16px_0_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)] sm:max-w-lg',
          props.class
        )
      "
    >
      <slot />
      <DialogClose
        class="absolute top-4 right-4 flex size-6 items-center justify-center rounded-sm text-black/45 transition-colors outline-none hover:bg-black/[0.06] hover:text-black/85 disabled:pointer-events-none dark:text-white/45 dark:hover:bg-white/[0.08] dark:hover:text-white/85 [&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0"
      >
        <X />
        <span class="sr-only">关闭</span>
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
