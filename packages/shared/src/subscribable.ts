import { each } from './array'
import type { Subscriber, Subscription } from './checkers'
import { isFn } from './checkers'

export class Subscribable<Payload = unknown> {
  subscribers: {
    index: number
    [key: number]: Subscriber<Payload>
  } = {
    index: 0,
  }

  subscription!: Subscription<Payload>

  subscribe = (callback?: Subscriber<Payload>): number | undefined => {
    if (isFn(callback)) {
      const index: number = this.subscribers.index + 1
      this.subscribers[index] = callback
      this.subscribers.index++
      return index
    }
  }

  unsubscribe = (index?: number) => {
    if (!index && typeof index !== 'number') {
      this.subscribers = {
        index: 0,
      }
    } else if (this.subscribers[index]) {
      delete this.subscribers[index]
    }
  }

  notify = (payload: Payload, silent?: boolean) => {
    if (this.subscription) {
      if (this.subscription && isFn(this.subscription.notify)) {
        if (this.subscription.notify.call(this, payload) === false) {
          return
        }
      }
    }
    if (silent) return
    const filter = (payload: Payload): Payload => {
      if (this.subscription && isFn(this.subscription.filter)) {
        // 用户 filter 约定返回同类型 payload，结果类型为 unknown，这里按契约收窄
        return this.subscription.filter.call(this, payload) as Payload
      }
      return payload
    }
    each(this.subscribers, (callback: Subscriber<Payload>) => {
      if (isFn(callback)) callback(filter(payload))
    })
  }
}
