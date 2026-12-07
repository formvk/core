/* oxlint-disable typescript/no-explicit-any -- 公开类型守卫的泛型默认值必须保持 any，调用方依赖 isField(node) 等方式收窄为 Field<any, ...> 后直接读写任意数据，收窄为 unknown 会破坏既有类型推导 */
import { isFn } from '@formvk/shared'

import type { DataField } from '..'
import { ArrayField, Field, Form, ObjectField, Query, VoidField } from '../models'
import type { GeneralField, IFieldState, IFormState, IGeneralFieldState, IVoidFieldState } from '../types'

function getDisplayName(state: unknown) {
  if (!state || typeof state !== 'object') return
  const node = state as { initialize?: unknown; displayName?: unknown }
  if (isFn(node.initialize)) return
  return node.displayName
}

export function isForm(node: unknown): node is Form {
  return node instanceof Form
}

export function isGeneralField(node: unknown): node is GeneralField {
  return node instanceof Field || node instanceof VoidField
}

export function isField<Value = any, ComponentProps = any, DecoratorProps = any, IRecord extends object = any>(
  node: unknown
): node is Field<Value, ComponentProps, DecoratorProps, IRecord> {
  return node instanceof Field
}

export function isArrayField<
  Value extends any[] = any[],
  ComponentProps = any,
  DecoratorProps = any,
  IRecord extends object = any,
>(node: unknown): node is ArrayField<Value, ComponentProps, DecoratorProps, IRecord> {
  return node instanceof ArrayField
}

export function isObjectField<
  Value extends object = Record<string, any>,
  ComponentProps = any,
  DecoratorProps = any,
  IRecord extends object = any,
>(node: unknown): node is ObjectField<Value, ComponentProps, DecoratorProps, IRecord> {
  return node instanceof ObjectField
}

export function isVoidField<ComponentProps = any, DecoratorProps = any, IRecord extends object = any>(
  node: unknown
): node is VoidField<ComponentProps, DecoratorProps, IRecord> {
  return node instanceof VoidField
}

export function isFormState<T extends Record<any, any> = any>(state: unknown): state is IFormState<T> {
  return getDisplayName(state) === 'Form'
}

export function isFieldState(state: unknown): state is IFieldState {
  return getDisplayName(state) === 'Field'
}

export function isGeneralFieldState(node: unknown): node is IGeneralFieldState {
  const displayName = getDisplayName(node)
  return typeof displayName === 'string' && displayName.includes('Field')
}

export function isArrayFieldState(state: unknown): state is IFieldState {
  return getDisplayName(state) === 'ArrayField'
}

export function isDataField(node: unknown): node is DataField {
  return isField(node) || isArrayField(node) || isObjectField(node)
}

export function isDataFieldState(node: unknown) {
  return isFieldState(node) || isObjectFieldState(node) || isArrayFieldState(node)
}

export function isObjectFieldState(state: unknown): state is IFieldState {
  return getDisplayName(state) === 'ObjectField'
}

export function isVoidFieldState(state: unknown): state is IVoidFieldState {
  return getDisplayName(state) === 'VoidField'
}

export function isQuery(query: unknown): query is Query {
  return query instanceof Query
}
