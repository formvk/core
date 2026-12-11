import { nextTick, onMounted, onUnmounted, watch } from 'vue'
import type { Ref } from 'vue'

interface IRecycleTarget {
  onMount: () => void
  onUnmount: () => void
}

export function useAttach<T extends IRecycleTarget>(target: Ref<T>): Ref<T> {
  let pendingToken = 0
  let mountedValue: T | undefined

  const mount = (value: T) => {
    mountedValue = value
    value.onMount()
  }

  const unmount = (value?: T) => {
    // 只对真正挂载过的实例派发 onUnmount，避免 field 在 mount 前就收到 unmount 事件
    if (value && mountedValue === value) {
      mountedValue = undefined
      value.onUnmount()
    }
  }

  watch(target, (value, oldValue) => {
    if (!value || value === oldValue) return
    unmount(oldValue)
    const token = ++pendingToken
    void nextTick(() => {
      // tick 结束前 target 又被替换或组件已卸载：本次挂载作废
      if (token !== pendingToken || target.value !== value) return
      mount(value)
    })
  })

  onMounted(() => {
    // 作废之前排队的挂载，避免同一实例 mount 两次
    pendingToken++
    if (target.value && mountedValue !== target.value) mount(target.value)
  })

  onUnmounted(() => {
    pendingToken++
    unmount(mountedValue)
  })

  return target
}
