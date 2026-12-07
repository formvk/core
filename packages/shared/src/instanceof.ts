import { isStr, isFn } from './checkers'
import { globalThisPolyfill } from './global'

export function instOf<
  K extends keyof typeof window & string & {},
  R = K extends keyof typeof window ? InstanceType<(typeof window)[K]> : unknown,
>(value: unknown, cls: K): value is R {
  if (isFn(cls)) return (value as object) instanceof cls
  if (isStr(cls)) {
    // globalThis 上的构造函数名是动态键，Window 类型无字符串索引签名，经 unknown 收窄
    const ctor = (globalThisPolyfill as unknown as Record<string, unknown>)[cls]
    // instanceof 右值必须是构造函数，左值需为 object；unknown 在此显式收窄
    return typeof ctor === 'function' ? (value as object) instanceof ctor : false
  }
  return false
}
