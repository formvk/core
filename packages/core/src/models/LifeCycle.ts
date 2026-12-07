/* oxlint-disable typescript/no-explicit-any -- LifeCycle 公开泛型默认值需保持 any：未显式声明 Payload 时生命周期 handler 需接收任意载荷，收窄为 unknown 会要求所有既有 handler 额外收窄 */
import { each, isFn, isStr } from '@formvk/shared'

import type { LifeCycleHandler, LifeCyclePayload } from '../types'

type LifeCycleParams<Payload> = Array<string | LifeCycleHandler<Payload> | { [key: string]: LifeCycleHandler<Payload> }>
export class LifeCycle<Payload = any> {
  private listener: LifeCyclePayload<Payload>

  constructor(...params: LifeCycleParams<Payload>) {
    this.listener = this.buildListener(params)
  }
  buildListener = (params: LifeCycleParams<Payload>) => {
    return function (this: unknown, payload: { type: string; payload: Payload }, ctx: unknown) {
      for (let index = 0; index < params.length; index++) {
        const item = params[index]
        if (isFn(item)) {
          item.call(this, payload as unknown as Payload, ctx)
        } else if (isStr(item) && isFn(params[index + 1])) {
          if (item === payload.type) {
            ;(params[index + 1] as LifeCycleHandler<Payload>).call(this, payload.payload, ctx)
          }
          index++
        } else {
          each(item as Record<string, LifeCycleHandler<Payload>>, (handler, type) => {
            if (isFn(handler) && isStr(type)) {
              if (type === payload.type) {
                handler.call(this, payload.payload, ctx)
                return false
              }
            }
          })
        }
      }
    }
  }

  notify = <P>(type: unknown, payload?: P, ctx?: unknown) => {
    if (isStr(type)) {
      this.listener.call(ctx, { type, payload: payload as unknown as Payload }, ctx)
    }
  }
}
