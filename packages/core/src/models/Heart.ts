import { isArr, isStr, Subscribable } from '@formvk/shared'

import type { IHeartProps } from '../types'
import { LifeCycle } from './LifeCycle'

/** publish 投递给订阅者的事件信封；payload 承载任意生命周期数据，故不约束具体类型 */
export interface IHeartEnvelope<Payload = unknown> {
  type: string
  payload?: Payload
}

export class Heart<Payload = unknown, Context = unknown> extends Subscribable<IHeartEnvelope<Payload>> {
  lifecycles: LifeCycle<Payload>[] = []

  // 外部生命周期以调用方传入的任意 id（字段对象/标识）作键，键类型不固定，用 unknown 表达
  outerLifecycles: Map<unknown, LifeCycle<Payload>[]> = new Map()

  context!: Context

  constructor({ lifecycles, context }: IHeartProps<Context> = {}) {
    super()
    this.lifecycles = this.buildLifeCycles(lifecycles || [])
    this.context = context as Context
  }

  // 入参是 LifeCycle / 嵌套数组 / context 对象的异构集合，元素类型无法静态枚举，故以 unknown 接收后逐类收窄
  buildLifeCycles = (lifecycles: unknown[] = []): LifeCycle<Payload>[] => {
    return lifecycles.reduce<LifeCycle<Payload>[]>((buf, item) => {
      if (item instanceof LifeCycle) {
        return buf.concat(item)
      } else {
        if (isArr(item)) {
          return buf.concat(this.buildLifeCycles(item))
        } else if (item !== null && typeof item === 'object') {
          // context 由调用方以任意对象注入，泛型 Context 无约束，经 unknown 桥接收窄
          this.context = item as unknown as Context
          return buf
        }
        return buf
      }
    }, [])
  }

  addLifeCycles = (id: unknown, lifecycles: LifeCycle[] = []) => {
    const observers = this.buildLifeCycles(lifecycles)
    if (observers.length) {
      this.outerLifecycles.set(id, observers)
    }
  }

  hasLifeCycles = (id: unknown) => {
    return this.outerLifecycles.has(id)
  }

  removeLifeCycles = (id: unknown) => {
    this.outerLifecycles.delete(id)
  }

  setLifeCycles = (lifecycles: LifeCycle[] = []) => {
    this.lifecycles = this.buildLifeCycles(lifecycles)
  }

  // type 设计为 unknown：运行时靠 isStr 防御性忽略非字符串事件类型（见 heart.spec 约定），守卫内再收窄为 string
  publish = <P, C>(type: unknown, payload?: P, context?: C) => {
    if (isStr(type)) {
      this.lifecycles.forEach(lifecycle => {
        lifecycle.notify(type, payload, context || this.context)
      })
      this.outerLifecycles.forEach(lifecycles => {
        lifecycles.forEach(lifecycle => {
          lifecycle.notify(type, payload, context || this.context)
        })
      })
      this.notify({
        type,
        // publish 的局部载荷泛型 P 与类级 Payload 语义一致，这里按信封契约收窄
        payload: payload as Payload,
      })
    }
  }

  clear = () => {
    this.lifecycles = []
    this.outerLifecycles.clear()
    this.unsubscribe()
  }
}
