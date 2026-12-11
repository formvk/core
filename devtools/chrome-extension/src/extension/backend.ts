import { HOOK_NAME, INJECT_SOURCE } from '../shared/messages'

/**
 * backend 运行在页面主世界（由面板/弹窗按需注入，world: MAIN），与业务代码共享同一个 window。
 * 职责：安装全局调试钩子，接收 @formvk/core Form 实例的注册，订阅表单变更并把
 * form graph 序列化后通过 window.postMessage 交给 content script 转发。
 * 该入口会被打包成零 import 的 IIFE，因此不能依赖任何 npm 包。
 */

/** 主世界注入的 Form 实例：backend 打包为零依赖 IIFE，只能用最小结构描述实际用到的成员 */
interface IFormLike {
  id?: string
  fields: Record<string, unknown>
  getFormGraph: () => unknown
  subscribe: (listener: () => void) => void | (() => void)
}

interface IIdleDeadline {
  didTimeout: boolean
  timeRemaining: () => DOMHighResTimeStamp
}

/** @formvk/core 在钩子缺失时登记的表单集合，backend 按需注入后回扫注册 */
const PENDING_FORMS = '__FORMVK_DEV_TOOLS_FORMS__'

const installHook = () => {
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
        if ('$$typeof' in value) {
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

  const send = ({ type, id, form }: { type: string; id?: string; form?: IFormLike }) => {
    try {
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
    } catch {
      // 单次序列化失败（BigInt 等）不应打断后续订阅与更新
    }
  }

  send({ type: 'init' })

  const HOOK = {
    hasFormvkInstance: false,
    hasOpenDevtools: false,
    store: {} as Record<string, IFormLike>,
    unsubscribers: {} as Record<string, (() => void) | undefined>,
    openDevtools() {
      this.hasOpenDevtools = true
    },
    closeDevtools() {
      this.hasOpenDevtools = false
    },
    setVm(fieldId: string, formId: string) {
      const form = this.store[formId]
      if (!form) return
      window.$vm = fieldId ? form.fields[fieldId] : form
    },
    inject(id: string, form: IFormLike) {
      // 同一实例重复注入（如页面热更新）时保持幂等，避免重复 subscribe 与重复计时器
      if (this.store[id]) return
      this.hasFormvkInstance = true
      this.store[id] = form
      if (this.hasOpenDevtools) send({ type: 'install', id, form })
      let timer: ReturnType<typeof setTimeout> | null = null
      const task = () => {
        globalThis.requestIdleCallback((deadline: IIdleDeadline) => {
          // 面板关闭或表单已卸载后不再推送
          if (!this.hasOpenDevtools || !this.store[id]) return
          if (deadline.timeRemaining() < 16) {
            task()
          } else {
            send({ type: 'update', id, form })
          }
        })
      }
      const unsubscribe = form.subscribe(() => {
        if (!this.hasOpenDevtools) return
        if (timer) clearTimeout(timer)
        timer = setTimeout(task, 300)
      })
      this.unsubscribers[id] = typeof unsubscribe === 'function' ? unsubscribe : undefined
    },
    update() {
      Object.keys(this.store).forEach(id => {
        send({ type: 'update', id, form: this.store[id] })
      })
    },
    unmount(id: string) {
      this.unsubscribers[id]?.()
      delete this.unsubscribers[id]
      delete this.store[id]
      this.hasFormvkInstance = Object.keys(this.store).length > 0
      send({ type: 'uninstall', id })
    },
  }

  window[HOOK_NAME] = HOOK

  // 面板打开前已挂载的表单由 core 登记在全局集合里，注入后补注册
  const pending = (globalThis as unknown as Record<string, unknown>)[PENDING_FORMS] as Set<IFormLike> | undefined
  pending?.forEach(form => {
    if (form?.id) HOOK.inject(form.id, form)
  })
}

// 同一页面可能被面板/弹窗重复注入，已安装时直接复用现有钩子
if (!window[HOOK_NAME]) {
  installHook()
}
