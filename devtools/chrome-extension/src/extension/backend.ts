import { HOOK_NAME, INJECT_SOURCE } from '../shared/messages'

/**
 * backend 运行在页面主世界（manifest 中 world: MAIN），与业务代码共享同一个 window。
 * 职责：安装全局调试钩子，接收 @formvk/core Form 实例的注册，订阅表单变更并把
 * form graph 序列化后通过 window.postMessage 交给 content script 转发。
 * 该入口会被打包成零 import 的 IIFE，因此不能依赖任何 npm 包。
 */

const serializeObject = (obj: any) => {
  const seens = new WeakMap()
  const serialize = (value: any): any => {
    if (Array.isArray(value)) {
      return value.map(serialize)
    } else if (typeof value === 'function') {
      return `f ${value.displayName || value.name}(){ }`
    } else if (typeof value === 'object') {
      if (seens.get(value)) return '#CircularReference'
      if (!value) return value
      if ('$$typeof' in value && '_owner' in value) {
        seens.set(value, true)
        return '#ReactNode'
      } else if (value.toJS) {
        seens.set(value, true)
        return value.toJS()
      } else if (value.toJSON) {
        seens.set(value, true)
        return value.toJSON()
      } else {
        seens.set(value, true)
        const result: Record<string, any> = {}
        for (const key in value) {
          result[key] = serialize(value[key])
        }
        seens.set(value, false)
        return result
      }
    }
    return value
  }
  return serialize(obj)
}

const send = ({ type, id, form }: { type: string; id?: string; form?: any }) => {
  const graph = serializeObject(form?.getFormGraph())
  window.postMessage(
    {
      source: INJECT_SOURCE,
      type,
      id,
      graph:
        form &&
        JSON.stringify(graph, (_key, value) => {
          if (typeof value === 'symbol') {
            return value.toString()
          }
          return value
        }),
    },
    '*'
  )
}

send({ type: 'init' })

interface IIdleDeadline {
  didTimeout: boolean
  timeRemaining: () => DOMHighResTimeStamp
}

const HOOK = {
  hasFormvkInstance: false,
  hasOpenDevtools: false,
  store: {} as Record<string, any>,
  openDevtools() {
    this.hasOpenDevtools = true
  },
  closeDevtools() {
    this.hasOpenDevtools = false
  },
  setVm(fieldId: string, formId: string) {
    if (fieldId) {
      ;(globalThis as any).$vm = this.store[formId].fields[fieldId]
    } else {
      ;(globalThis as any).$vm = this.store[formId]
    }
  },
  inject(id: string, form: any) {
    this.hasFormvkInstance = true
    this.store[id] = form
    send({ type: 'install', id, form })
    let timer: ReturnType<typeof setTimeout> | null = null
    const task = () => {
      globalThis.requestIdleCallback((deadline: IIdleDeadline) => {
        if (this.store[id]) {
          if (deadline.timeRemaining() < 16) {
            task()
          } else {
            send({ type: 'update', id, form })
          }
        }
      })
    }
    form.subscribe(() => {
      if (!this.hasOpenDevtools) return
      if (timer) clearTimeout(timer)
      timer = setTimeout(task, 300)
    })
  },
  update() {
    Object.keys(this.store).forEach(id => {
      send({ type: 'update', id, form: this.store[id] })
    })
  },
  unmount(id: string) {
    delete this.store[id]
    send({ type: 'uninstall', id })
  },
}

;(globalThis as any)[HOOK_NAME] = HOOK
