import { HOOK_NAME, INJECT_SOURCE } from '../shared/messages'

/**
 * backend 运行在页面主世界（manifest 中 world: MAIN），与业务代码共享同一个 window。
 * 职责：安装全局调试钩子，接收 @formvk/core Form 实例的注册，订阅表单变更并把
 * form graph 序列化后通过 window.postMessage 交给 content script 转发。
 * 该入口会被打包成零 import 的 IIFE，因此不能依赖任何 npm 包。
 */

const serializeObject = (obj: unknown) => {
  const seens = new WeakMap<object, boolean>()
  const serialize = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(serialize)
    } else if (typeof value === 'function') {
      const fn = value as { displayName?: string; name?: string }
      return `f ${fn.displayName || fn.name}(){ }`
    } else if (typeof value === 'object') {
      const record = value as {
        toJS?: () => unknown
        toJSON?: () => unknown
        [key: string]: unknown
      }
      if (!value) return value
      if (seens.get(value)) return '#CircularReference'
      if ('$$typeof' in value && '_owner' in value) {
        seens.set(value, true)
        return '#ReactNode'
      } else if (record.toJS) {
        seens.set(value, true)
        return record.toJS()
      } else if (record.toJSON) {
        seens.set(value, true)
        return record.toJSON()
      } else {
        seens.set(value, true)
        const result: Record<string, unknown> = {}
        for (const key in record) {
          result[key] = serialize(record[key])
        }
        seens.set(value, false)
        return result
      }
    }
    return value
  }
  return serialize(obj)
}

/** 主世界注入的 Form 实例：backend 打包为零依赖 IIFE，只能用最小结构描述实际用到的成员 */
interface IFormLike {
  fields: Record<string, unknown>
  getFormGraph: () => unknown
  subscribe: (listener: () => void) => void
}

const send = ({ type, id, form }: { type: string; id?: string; form?: IFormLike }) => {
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
  store: {} as Record<string, IFormLike>,
  openDevtools() {
    this.hasOpenDevtools = true
  },
  closeDevtools() {
    this.hasOpenDevtools = false
  },
  setVm(fieldId: string, formId: string) {
    if (fieldId) {
      window.$vm = this.store[formId].fields[fieldId]
    } else {
      window.$vm = this.store[formId]
    }
  },
  inject(id: string, form: IFormLike) {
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

window[HOOK_NAME] = HOOK
