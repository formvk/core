/* oxlint-disable typescript/no-explicit-any -- 同时承担函数与 class/field/accessor 装饰器多重形态：TS 装饰器目标类型要求 any 实参，入参可为任意待标记值，具体类型由调用泛型 <T> 保证 */
import { markRaw as vueMarkRaw } from '@vue/reactivity'

import { accessorDecorator } from './decorator'

export interface IMarkRaw {
  <T extends abstract new (...args: any[]) => any>(value: T, context: ClassDecoratorContext<T>): T
  (
    value: ClassAccessorDecoratorTarget<any, any>,
    context: ClassAccessorDecoratorContext
  ): ClassAccessorDecoratorResult<any, any>
  (value: undefined, context: ClassFieldDecoratorContext): (initialValue: any) => any
  <T>(source: T): T
}

/** 非对象原样返回；对象打上 Vue 的 __v_skip 标记，后续不会被 reactive / observable 代理 */
function toRawMarked<T>(source: T): T {
  if (source === null || typeof source !== 'object') return source
  return vueMarkRaw(source as object) as T
}

function markRawImpl(value: any, context?: any) {
  if (!context) return toRawMarked(value)
  if (context.kind === 'class') {
    // 标记原型，该类的所有实例（含子类）都会通过原型继承 __v_skip，不会再被代理
    toRawMarked(value.prototype)
    return value
  }
  if (context.kind === 'field') return (initialValue: any) => toRawMarked(initialValue)
  if (context.kind === 'accessor') return accessorDecorator(v => ({ value: v }), toRawMarked)(value, context)
  return value
}

/**
 * 标记对象为原始值：后续不会被 reactive / observable 代理，始终保持原始引用；
 * 非对象入参原样返回。同时支持函数调用与 class / field / accessor 装饰器。
 */
export const markRaw: IMarkRaw = markRawImpl as IMarkRaw
