import type { DataChange } from '@formvk/reactive'
import { autorun, batch, contains, isObservable, reaction, toJS, untracked } from '@formvk/reactive'
import type { FormPathPattern } from '@formvk/shared'
import {
  FormPath,
  clone,
  each,
  isEmpty,
  isFn,
  isNumberLike,
  isPlainObj,
  isUndef,
  isValid,
  pascalCase,
  toArr,
} from '@formvk/shared'
import type { ValidatorTriggerType } from '@formvk/validator'
import { parseValidatorDescriptions, validate } from '@formvk/validator'

import type { ArrayField, Field, Form, ObjectField } from '../models'
import type { BaseField } from '../models/BaseField'
import type {
  FeedbackMessage,
  FieldFeedbackTypes,
  FieldMatchPattern,
  FieldValidatorContext,
  GeneralField,
  IExchangeArrayStateProps,
  IFieldFeedback,
  IFieldResetOptions,
  IFieldState,
  IFieldStateGetter,
  IFormFeedback,
  IGeneralFieldState,
  IModelGetter,
  IModelSetter,
  INodePatch,
  ISearchFeedback,
  ISpliceArrayStateProps,
} from '../types'
import { LifeCycleTypes } from '../types'
import {
  GlobalState,
  MutuallyExclusiveProperties,
  NumberIndexReg,
  RESPONSE_REQUEST_DURATION,
  ReadOnlyProperties,
  ReservedProperties,
} from './constants'
import { isArrayField, isDataField, isForm, isGeneralField, isObjectField, isQuery, isVoidField } from './externals'

function notify(target: Form | Field, formType: LifeCycleTypes, fieldType: LifeCycleTypes) {
  if (isForm(target)) {
    target.notify(formType)
  } else {
    target.notify(fieldType)
  }
}

export function isHTMLInputEvent(event: unknown, stopPropagation = true) {
  if (event && typeof event === 'object' && 'target' in event && event.target) {
    const target = event.target
    if (typeof target === 'object' && target !== null && ('value' in target || 'checked' in target)) return true
    if (stopPropagation) (event as { stopPropagation?: () => void }).stopPropagation?.()
  }
  return false
}

export function getValuesFromEvent(args: unknown[]) {
  return args.map(event => {
    if (event && typeof event === 'object' && 'target' in event && event.target) {
      const target = event.target
      if (typeof target === 'object' && target !== null) {
        if ('value' in target && isValid(target.value)) return target.value
        if ('checked' in target && isValid(target.checked)) return target.checked
      }
      return
    }
    return event
  })
}

export function getTypedDefaultValue(field: Field) {
  if (isArrayField(field)) return []
  if (isObjectField(field)) return {}
}

export function buildFieldPath(field: GeneralField) {
  return buildDataPath(field.form.fields, field.address)
}

export function buildDataPath(fields: Record<string, GeneralField>, pattern: FormPath) {
  let prevArray = false
  const segments = pattern.segments
  const path = segments.reduce<string[]>((path, key, index) => {
    const currentPath = path.concat(String(key))
    const currentAddress = segments.slice(0, index + 1)
    const current = fields[currentAddress.join('.')]
    if (prevArray) {
      if (!isVoidField(current)) {
        prevArray = false
      }
      return path
    }
    if (index >= segments.length - 1) {
      return currentPath
    }
    if (isVoidField(current)) {
      const parentAddress = segments.slice(0, index)
      const parent = fields[parentAddress.join('.')]
      if (isArrayField(parent) && isNumberLike(key)) {
        prevArray = true
        return currentPath
      }
      return path
    } else {
      prevArray = false
    }
    return currentPath
  }, [])
  return new FormPath(path)
}

export function locateNode(field: GeneralField, address: FormPathPattern) {
  field.address = FormPath.parse(address)
  field.path = buildFieldPath(field)
  field.form.indexes[field.path.toString()] = field.address.toString()
  return field
}

export function patchFieldStates(target: Record<string, GeneralField>, patches: INodePatch<GeneralField>[]) {
  patches.forEach(({ type, address, oldAddress, payload }) => {
    if (type === 'remove') {
      destroy(target, address, false)
    } else if (type === 'update') {
      if (payload) {
        target[address] = payload
        if (oldAddress && target[oldAddress] === payload) {
          delete target[oldAddress]
        }
      }
      if (address && payload) {
        locateNode(payload, address)
      }
    }
  })
}

export function destroy(target: Record<string, GeneralField>, address: string, forceClear = true) {
  const field = target[address]
  field?.dispose()
  if (isDataField(field) && forceClear) {
    const form = field.form
    const path = field.path
    form.deleteValuesIn(path)
    form.deleteInitialValuesIn(path)
  }
  delete target[address]
}

export function patchFormValues(form: Form, path: Array<string | number>, source: unknown) {
  function update(path: Array<string | number>, source: unknown) {
    if (path.length) {
      form.setValuesIn(path, clone(source))
    } else {
      Object.assign(form.values, clone(source))
    }
  }

  function patch(source: unknown, path: Array<string | number> = []) {
    const targetValue = form.getValuesIn(path)
    const targetField = form.query(path).take()
    const isUnVoidField = targetField && !isVoidField(targetField)

    if (isUnVoidField && targetField.display === 'none') {
      targetField.caches.value = clone(source)
      return
    }

    if (allowAssignDefaultValue(targetValue, source)) {
      update(path, source)
    } else {
      if (isEmpty(source)) return
      if (GlobalState.initializing) return
      if (isPlainObj(targetValue) && isPlainObj(source)) {
        each(source as Record<string, unknown>, (value, key) => {
          patch(value, path.concat(key))
        })
      } else {
        if (targetField) {
          if (isUnVoidField && !targetField.selfModified) {
            update(path, source)
          }
        } else if (form.initialized) {
          update(path, source)
        }
      }
    }
  }
  patch(source, path)
}

export function matchFeedback(search?: ISearchFeedback, feedback?: IFormFeedback) {
  if (!search || !feedback) return false
  if (search.type && search.type !== feedback.type) return false
  if (search.code && search.code !== feedback.code) return false
  if (search.path && feedback.path) {
    if (!FormPath.parse(search.path).match(feedback.path)) return false
  }
  if (search.address && feedback.address) {
    if (!FormPath.parse(search.address).match(feedback.address)) return false
  }
  if (search.triggerType && search.triggerType !== feedback.triggerType) return false
  return true
}

export function queryFeedbacks(field: Field, search?: ISearchFeedback) {
  return field.feedbacks.filter(feedback => {
    if (!feedback.messages?.length) return false
    return matchFeedback(search, {
      ...feedback,
      address: field.address?.toString(),
      path: field.path?.toString(),
    })
  })
}

export function queryFeedbackMessages(field: Field, search: ISearchFeedback) {
  if (!field.feedbacks.length) return []
  return queryFeedbacks(field, search).reduce<FeedbackMessage>(
    (buf, info) => (isEmpty(info.messages) ? buf : buf.concat(info.messages)),
    []
  )
}

export function updateFeedback(field: Field, feedback?: IFieldFeedback) {
  if (!feedback) return
  return batch(() => {
    if (!field.feedbacks.length) {
      if (!feedback.messages?.length) {
        return
      }
      field.feedbacks = [feedback]
    } else {
      const searched = queryFeedbacks(field, feedback)
      if (searched.length) {
        field.feedbacks = field.feedbacks.reduce<IFieldFeedback[]>((buf, item) => {
          if (searched.includes(item)) {
            if (feedback.messages?.length) {
              item.messages = feedback.messages
              return buf.concat(item)
            } else {
              return buf
            }
          } else {
            return buf.concat(item)
          }
        }, [])
        return
      } else if (feedback.messages?.length) {
        field.feedbacks = field.feedbacks.concat(feedback)
      }
    }
  })
}

export async function validateToFeedbacks(field: Field, triggerType: ValidatorTriggerType = 'onInput') {
  const results = await validate<FieldValidatorContext>(field.value, field.validator, {
    triggerType,
    validateFirst: field.props.validateFirst ?? field.form.props.validateFirst,
    validateMessages: field.form.props.validateMessages,
    context: { field, form: field.form, title: field.title },
  })

  batch(() => {
    each(results, (messages, type) => {
      field.setFeedback({
        triggerType,
        type: type as FieldFeedbackTypes,
        code: pascalCase(`validate-${type}`),
        messages: messages,
      })
    })
  })
  return results
}

export function setValidatorRule(field: Field, name: string, value: unknown) {
  if (!isValid(value)) return
  const validators = parseValidatorDescriptions(field.validator)
  const hasRule = validators.some(desc => name in desc)
  const rule = {
    [name]: value,
  }
  if (hasRule) {
    field.validator = validators.map(desc => {
      if (isPlainObj(desc) && Object.prototype.hasOwnProperty.call(desc, name)) {
        desc[name] = value
        return desc
      }
      return desc
    })
  } else {
    if (name === 'required') {
      field.validator = [rule].concat(validators)
    } else {
      field.validator = validators.concat(rule)
    }
  }
}

export function spliceArrayState(field: Pick<ArrayField, 'address' | 'form'>, props?: ISpliceArrayStateProps) {
  const { startIndex, deleteCount, insertCount } = {
    startIndex: 0,
    deleteCount: 0,
    insertCount: 0,
    ...props,
  }
  const address = field.address.toString()
  const addrLength = address.length
  const form = field.form
  const fields = form.fields
  const fieldPatches: INodePatch<GeneralField>[] = []
  const offset = insertCount - deleteCount
  function isArrayChildren(identifier: string) {
    return identifier.startsWith(address) && identifier.length > addrLength
  }
  function isAfterNode(identifier: string) {
    const afterStr = identifier.substring(addrLength)
    const number = afterStr.match(NumberIndexReg)?.[1]
    if (number === undefined) return false
    const index = Number(number)
    return index > startIndex + deleteCount - 1
  }
  function isInsertNode(identifier: string) {
    const afterStr = identifier.substring(addrLength)
    const number = afterStr.match(NumberIndexReg)?.[1]
    if (number === undefined) return false
    const index = Number(number)
    return index >= startIndex && index < startIndex + insertCount
  }
  function isDeleteNode(identifier: string) {
    const preStr = identifier.substring(0, addrLength)
    const afterStr = identifier.substring(addrLength)
    const number = afterStr.match(NumberIndexReg)?.[1]
    if (number === undefined) return false
    const index = Number(number)
    return (
      (index > startIndex && !fields[`${preStr}${afterStr.replace(/^\.\d+/, `.${index + deleteCount}`)}`]) ||
      index === startIndex
    )
  }
  function moveIndex(identifier: string) {
    if (offset === 0) return identifier
    const preStr = identifier.substring(0, addrLength)
    const afterStr = identifier.substring(addrLength)
    const number = afterStr.match(NumberIndexReg)?.[1]
    if (number === undefined) return identifier
    const index = Number(number) + offset
    return `${preStr}${afterStr.replace(/^\.\d+/, `.${index}`)}`
  }

  batch(() => {
    each(fields, (field, identifier) => {
      if (isArrayChildren(identifier)) {
        if (isAfterNode(identifier)) {
          const newIdentifier = moveIndex(identifier)
          fieldPatches.push({
            type: 'update',
            address: newIdentifier,
            oldAddress: identifier,
            payload: field,
          })
        }
        if (isInsertNode(identifier) || isDeleteNode(identifier)) {
          fieldPatches.push({ type: 'remove', address: identifier })
        }
      }
    })
    patchFieldStates(fields, fieldPatches)
  })
  field.form.notify(LifeCycleTypes.ON_FORM_GRAPH_CHANGE)
}

export function exchangeArrayState(field: Pick<ArrayField, 'address' | 'form'>, props: IExchangeArrayStateProps) {
  const { fromIndex, toIndex } = {
    fromIndex: 0,
    toIndex: 0,
    ...props,
  }
  const address = field.address.toString()
  const fields = field.form.fields
  const addrLength = address.length
  const fieldPatches: INodePatch<GeneralField>[] = []
  function isArrayChildren(identifier: string) {
    return identifier.startsWith(address) && identifier.length > addrLength
  }

  const isDown = fromIndex < toIndex

  function isMoveNode(identifier: string) {
    const afterStr = identifier.slice(address.length)
    const number = afterStr.match(NumberIndexReg)?.[1]
    if (number === undefined) return false
    const index = Number(number)
    return isDown ? index > fromIndex && index <= toIndex : index < fromIndex && index >= toIndex
  }

  function isFromNode(identifier: string) {
    const afterStr = identifier.substring(addrLength)
    const number = afterStr.match(NumberIndexReg)?.[1]
    if (number === undefined) return false
    const index = Number(number)
    return index === fromIndex
  }

  function moveIndex(identifier: string) {
    const preStr = identifier.substring(0, addrLength)
    const afterStr = identifier.substring(addrLength)
    const number = afterStr.match(NumberIndexReg)?.[1]
    const current = Number(number)
    let index = current
    if (index === fromIndex) {
      index = toIndex
    } else {
      index += isDown ? -1 : 1
    }

    return `${preStr}${afterStr.replace(/^\.\d+/, `.${index}`)}`
  }

  batch(() => {
    each(fields, (field, identifier) => {
      if (isArrayChildren(identifier)) {
        if (isMoveNode(identifier) || isFromNode(identifier)) {
          const newIdentifier = moveIndex(identifier)
          fieldPatches.push({
            type: 'update',
            address: newIdentifier,
            oldAddress: identifier,
            payload: field,
          })
          if (!fields[newIdentifier]) {
            fieldPatches.push({
              type: 'remove',
              address: identifier,
            })
          }
        }
      }
    })
    patchFieldStates(fields, fieldPatches)
  })
  field.form.notify(LifeCycleTypes.ON_FORM_GRAPH_CHANGE)
}

export function cleanupArrayChildren(field: Pick<ArrayField, 'address' | 'form'>, start: number) {
  const address = field.address.toString()
  const fields = field.form.fields

  function isArrayChildren(identifier: string) {
    return identifier.startsWith(address) && identifier.length > address.length
  }

  function isNeedCleanup(identifier: string) {
    const afterStr = identifier.slice(address.length)
    const numStr = afterStr.match(NumberIndexReg)?.[1]
    if (numStr === undefined) return false
    const index = Number(numStr)
    return index >= start
  }

  batch(() => {
    each(fields, (field, identifier) => {
      if (isArrayChildren(identifier) && isNeedCleanup(identifier)) {
        field.destroy()
      }
    })
  })
}

export function cleanupObjectChildren(field: Pick<ObjectField, 'address' | 'form'>, keys: string[]) {
  if (keys.length === 0) return
  const address = field.address.toString()
  const fields = field.form.fields

  function isObjectChildren(identifier: string) {
    return identifier.startsWith(address) && identifier.length > address.length
  }

  function isNeedCleanup(identifier: string) {
    const afterStr = identifier.slice(address.length)
    const key = afterStr.match(/^\.([^.]+)/)?.[1]
    if (key === undefined) return false
    return keys.includes(key)
  }

  batch(() => {
    each(fields, (field, identifier) => {
      if (isObjectChildren(identifier) && isNeedCleanup(identifier)) {
        field.destroy()
      }
    })
  })
}

interface IFieldUpdateRecord {
  pattern: FormPath
  callbacks: unknown[]
}

export const initFieldUpdate = batch.scope.bound((field: GeneralField) => {
  const form = field.form
  const updates = FormPath.ensureIn(form, 'requests.updates', []) as IFieldUpdateRecord[]
  const indexes = FormPath.ensureIn(form, 'requests.updateIndexes', {}) as Record<string, number>
  for (let index = 0; index < updates.length; index++) {
    const { pattern, callbacks } = updates[index]
    let removed = false
    if (field.match(pattern)) {
      callbacks.forEach(callback => {
        field.setState(callback as Partial<IGeneralFieldState>)
      })
      if (!pattern.isWildMatchPattern && !pattern.isMatchPattern) {
        updates.splice(index--, 1)
        removed = true
      }
    }
    if (!removed) {
      indexes[pattern.toString()] = index
    } else {
      delete indexes[pattern.toString()]
    }
  }
})

export function subscribeUpdate(form: Form, pattern: FormPath, callback: unknown) {
  const updates = FormPath.ensureIn(form, 'requests.updates', []) as IFieldUpdateRecord[]
  const indexes = FormPath.ensureIn(form, 'requests.updateIndexes', {}) as Record<string, number>
  const id = pattern.toString()
  const current = indexes[id]
  if (isValid(current)) {
    if (
      updates[current] &&
      !updates[current].callbacks.some(fn => (String(fn) === String(callback) ? fn === callback : false))
    ) {
      updates[current].callbacks.push(callback)
    }
  } else {
    indexes[id] = updates.length
    updates.push({
      pattern,
      callbacks: [callback],
    })
  }
}

export function deserialize(
  model: object | null | undefined,
  setter: object | ((model: object) => void) | null | undefined
) {
  if (!model) return
  if (isFn(setter)) {
    setter(model)
  } else if (setter) {
    const setterRecord = setter as Record<string, unknown>
    for (const key in setterRecord) {
      if (!Object.prototype.hasOwnProperty.call(setterRecord, key)) continue
      if (ReadOnlyProperties[key] || ReservedProperties[key]) continue
      const MutuallyExclusiveKey = MutuallyExclusiveProperties[key]
      if (
        MutuallyExclusiveKey &&
        Object.prototype.hasOwnProperty.call(setterRecord, MutuallyExclusiveKey) &&
        !isValid(setterRecord[MutuallyExclusiveKey])
      )
        continue
      const value = setterRecord[key]
      if (isFn(value)) continue
      ;(model as Record<string, unknown>)[key] = value
    }
  }
  return model
}

/** 收集实例自身属性与原型链上的访问器属性（装饰器生成的 accessor 不在实例自身上） */
function getSerializableKeys(model: object) {
  const keys = Object.keys(model)
  for (
    let proto = Object.getPrototypeOf(model);
    proto && proto !== Object.prototype;
    proto = Object.getPrototypeOf(proto)
  ) {
    for (const key of Object.getOwnPropertyNames(proto)) {
      if (keys.includes(key)) continue
      const descriptor = Object.getOwnPropertyDescriptor(proto, key)
      if (descriptor && (descriptor.get || descriptor.set)) keys.push(key)
    }
  }
  return keys
}

export function serialize<Result>(model: object, getter: (model: object) => Result): Result
export function serialize(model: object): Record<string, unknown>
export function serialize(model: object, getter?: (model: object) => unknown) {
  if (isFn(getter)) {
    return getter(model)
  } else {
    const record = model as Record<string, unknown>
    const results: Record<string, unknown> = {}
    for (const key of getSerializableKeys(model)) {
      if (ReservedProperties[key]) continue
      if (key === 'address' || key === 'path') {
        results[key] = (record[key] as { toString(): string }).toString()
        continue
      }
      const value = record[key]
      if (isFn(value)) continue
      results[key] = toJS(value)
    }
    return results
  }
}

export function createChildrenFeedbackFilter(field: Field) {
  const identifier = field.address?.toString()
  return ({ address }: IFormFeedback) => {
    if (!address) return false
    return address === identifier || address.startsWith(identifier + '.')
  }
}

export function createStateSetter<State extends object>(model: object): IModelSetter<State> {
  return batch.bound((setter?: Partial<State> | ((state: State) => void)) => {
    deserialize(model, setter as object | ((model: object) => void) | undefined)
  })
}

export function createStateGetter<State extends object>(model: object): IModelGetter<State> {
  return ((getter?: (state: State) => unknown) =>
    getter ? serialize(model, getter as (model: object) => unknown) : serialize(model)) as IModelGetter<State>
}

export function createBatchStateSetter(form: Form) {
  return batch.bound((pattern: FieldMatchPattern, payload?: unknown) => {
    if (isQuery(pattern)) {
      pattern.forEach(field => {
        field.setState(payload as Partial<IGeneralFieldState>)
      })
    } else if (isGeneralField(pattern)) {
      pattern.setState(payload as Partial<IGeneralFieldState>)
    } else {
      let matchCount = 0,
        path = FormPath.parse(pattern)
      form.query(path).forEach(field => {
        field.setState(payload as Partial<IGeneralFieldState>)
        matchCount++
      })

      if (matchCount === 0 || path.isWildMatchPattern) {
        subscribeUpdate(form, path, payload)
      }
    }
  })
}

export function createBatchStateGetter(form: Form): IFieldStateGetter {
  return ((pattern: FieldMatchPattern, payload?: (state: IGeneralFieldState) => unknown) => {
    if (isQuery(pattern)) {
      return pattern.take(payload as (field: GeneralField, address: FormPath) => unknown)
    } else if (isGeneralField(pattern)) {
      return (pattern as Field).getState(payload as (state: IFieldState) => unknown)
    } else {
      return form.query(pattern).take(field => {
        return (field as Field).getState(payload as (state: IFieldState) => unknown)
      })
    }
  }) as IFieldStateGetter
}

export function triggerFormInitialValuesChange(form: Form, change: DataChange) {
  if (Array.isArray(change.target) && change.key === 'length') return
  if (contains(form.initialValues, change.target) || form.initialValues === change.value) {
    if (change.type === 'add' || change.type === 'set') {
      // 直接观察 initialValues 根对象，path 不含变更键，需要拼上 key 才是完整数据路径
      patchFormValues(form, [...change.path, change.key] as (string | number)[], change.value)
    }
    if (form.initialized) {
      form.notify(LifeCycleTypes.ON_FORM_INITIAL_VALUES_CHANGE)
    }
  }
}

export function triggerFormValuesChange(form: Form, change: DataChange) {
  if (Array.isArray(change.target) && change.key === 'length') return
  if ((contains(form.values, change.target) || form.values === change.value) && form.initialized) {
    form.notify(LifeCycleTypes.ON_FORM_VALUES_CHANGE)
  }
}

export function setValidating(target: Form | Field, validating?: boolean) {
  clearTimeout(target.requests.validate)
  if (validating) {
    target.requests.validate = setTimeout(() => {
      batch(() => {
        target.validating = validating
        notify(target, LifeCycleTypes.ON_FORM_VALIDATING, LifeCycleTypes.ON_FIELD_VALIDATING)
      })
    }, RESPONSE_REQUEST_DURATION)
    notify(target, LifeCycleTypes.ON_FORM_VALIDATE_START, LifeCycleTypes.ON_FIELD_VALIDATE_START)
  } else {
    if (target.validating !== validating) {
      target.validating = validating
    }
    notify(target, LifeCycleTypes.ON_FORM_VALIDATE_END, LifeCycleTypes.ON_FIELD_VALIDATE_END)
  }
}

export function setSubmitting(target: Form | Field, submitting?: boolean) {
  clearTimeout(target.requests.submit)
  if (submitting) {
    target.requests.submit = setTimeout(() => {
      batch(() => {
        target.submitting = submitting
        notify(target, LifeCycleTypes.ON_FORM_SUBMITTING, LifeCycleTypes.ON_FIELD_SUBMITTING)
      })
    }, RESPONSE_REQUEST_DURATION)
    notify(target, LifeCycleTypes.ON_FORM_SUBMIT_START, LifeCycleTypes.ON_FIELD_SUBMIT_START)
  } else {
    if (target.submitting !== submitting) {
      target.submitting = submitting
    }
    notify(target, LifeCycleTypes.ON_FORM_SUBMIT_END, LifeCycleTypes.ON_FIELD_SUBMIT_END)
  }
}

export function setLoading(target: Form | Field, loading?: boolean) {
  clearTimeout(target.requests.loading)
  if (loading) {
    target.requests.loading = setTimeout(() => {
      batch(() => {
        target.loading = loading
        notify(target, LifeCycleTypes.ON_FORM_LOADING, LifeCycleTypes.ON_FIELD_LOADING)
      })
    }, RESPONSE_REQUEST_DURATION)
  } else if (target.loading !== loading) {
    target.loading = loading
  }
}

export async function batchSubmit<T, Values = unknown>(
  target: Form | Field,
  onSubmit?: (values: Values) => Promise<T> | void
): Promise<T> {
  function getValues(target: Form | Field) {
    if (isForm(target)) {
      return toJS(target.values)
    }
    return toJS(target.value)
  }
  target.setSubmitting(true)
  try {
    notify(target, LifeCycleTypes.ON_FORM_SUBMIT_VALIDATE_START, LifeCycleTypes.ON_FIELD_SUBMIT_VALIDATE_START)
    await target.validate()
    notify(target, LifeCycleTypes.ON_FORM_SUBMIT_VALIDATE_SUCCESS, LifeCycleTypes.ON_FIELD_SUBMIT_VALIDATE_SUCCESS)
  } catch (e) {
    notify(target, LifeCycleTypes.ON_FORM_SUBMIT_VALIDATE_FAILED, LifeCycleTypes.ON_FIELD_SUBMIT_VALIDATE_FAILED)
  }
  notify(target, LifeCycleTypes.ON_FORM_SUBMIT_VALIDATE_END, LifeCycleTypes.ON_FIELD_SUBMIT_VALIDATE_END)
  let results: T
  try {
    if (target.invalid) {
      throw target.errors
    }
    if (isFn(onSubmit)) {
      results = (await onSubmit(getValues(target) as Values)) as T
    } else {
      results = getValues(target) as T
    }
    notify(target, LifeCycleTypes.ON_FORM_SUBMIT_SUCCESS, LifeCycleTypes.ON_FIELD_SUBMIT_SUCCESS)
  } catch (e) {
    target.setSubmitting(false)
    notify(target, LifeCycleTypes.ON_FORM_SUBMIT_FAILED, LifeCycleTypes.ON_FIELD_SUBMIT_FAILED)
    notify(target, LifeCycleTypes.ON_FORM_SUBMIT, LifeCycleTypes.ON_FIELD_SUBMIT)
    throw e
  }
  target.setSubmitting(false)
  notify(target, LifeCycleTypes.ON_FORM_SUBMIT, LifeCycleTypes.ON_FIELD_SUBMIT)
  return results
}

function shouldValidate(field: Field) {
  const validatePattern = field.props.validatePattern ?? field.form.props.validatePattern ?? ['editable']
  const validateDisplay = field.props.validateDisplay ?? field.form.props.validateDisplay ?? ['visible']
  return validatePattern.includes(field.pattern) && validateDisplay.includes(field.display)
}

export async function batchValidate(
  target: Form | Field,
  pattern: FormPathPattern,
  triggerType?: ValidatorTriggerType
) {
  if (isForm(target)) target.setValidating(true)
  else {
    if (!shouldValidate(target)) return
  }
  const tasks: Promise<unknown>[] = []
  target.query(pattern).forEach(field => {
    if (!isVoidField(field)) {
      tasks.push(validateSelf(field, triggerType, field === target))
    }
  })
  await Promise.all(tasks)
  if (isForm(target)) target.setValidating(false)
  if (target.invalid) {
    notify(target, LifeCycleTypes.ON_FORM_VALIDATE_FAILED, LifeCycleTypes.ON_FIELD_VALIDATE_FAILED)
    throw target.errors
  }
  notify(target, LifeCycleTypes.ON_FORM_VALIDATE_SUCCESS, LifeCycleTypes.ON_FIELD_VALIDATE_SUCCESS)
}

export async function batchReset(target: Form | Field, pattern: FormPathPattern, options?: IFieldResetOptions) {
  const tasks: Promise<unknown>[] = []
  target.query(pattern).forEach(field => {
    if (!isVoidField(field)) {
      tasks.push(resetSelf(field, options, target === field))
    }
  })
  if (isForm(target)) {
    target.modified = false
  }
  notify(target, LifeCycleTypes.ON_FORM_RESET, LifeCycleTypes.ON_FIELD_RESET)
  await Promise.all(tasks)
}

export const validateSelf = batch.bound(async (target: Field, triggerType?: ValidatorTriggerType, noEmit = false) => {
  function start() {
    setValidating(target, true)
  }
  function end() {
    setValidating(target, false)
    if (noEmit) return
    if (target.selfValid) {
      target.notify(LifeCycleTypes.ON_FIELD_VALIDATE_SUCCESS)
    } else {
      target.notify(LifeCycleTypes.ON_FIELD_VALIDATE_FAILED)
    }
  }

  if (!shouldValidate(target)) return {}
  start()
  if (!triggerType) {
    const allTriggerTypes = parseValidatorDescriptions(target.validator).reduce(
      (types, desc) => (types.includes(desc.triggerType) ? types : types.concat(desc.triggerType)),
      []
    )
    const results: Record<string, FeedbackMessage> = {}
    for (let i = 0; i < allTriggerTypes.length; i++) {
      const payload = await validateToFeedbacks(target, allTriggerTypes[i])
      each(payload, (result, key) => {
        results[key] = results[key] || []
        results[key] = results[key].concat(result)
      })
    }
    end()
    return results
  }
  const results = await validateToFeedbacks(target, triggerType)
  end()
  return results
})

export const resetSelf = batch.bound(async (target: Field, options?: IFieldResetOptions, noEmit = false) => {
  const typedDefaultValue = getTypedDefaultValue(target)
  target.modified = false
  target.selfModified = false
  target.visited = false
  target.feedbacks = []
  target.inputValue = typedDefaultValue
  target.inputValues = []
  target.caches = {}
  if (!isUndef(target.value)) {
    if (options?.forceClear) {
      target.value = typedDefaultValue
    } else {
      const initialValue = target.initialValue
      target.value = toJS(!isUndef(initialValue) ? initialValue : typedDefaultValue)
    }
  }
  if (!noEmit) {
    target.notify(LifeCycleTypes.ON_FIELD_RESET)
  }
  if (options?.validate) {
    return await validateSelf(target)
  }
})

export function modifySelf(target: Field) {
  if (target.selfModified) return
  target.selfModified = true
  target.modified = true
  let parent = target.parent
  while (parent) {
    if (isDataField(parent)) {
      if (parent.modified) return
      parent.modified = true
    }
    parent = parent.parent
  }
  target.form.modified = true
}

export function getValidFormValues<Values>(values?: Values): Values {
  if (isObservable(values)) return values as Values
  return clone((values || {}) as Values) as Values
}

export function getValidFieldDefaultValue<Value>(value: Value | undefined, initialValue: Value) {
  if (allowAssignDefaultValue(value, initialValue)) return clone(initialValue)
  return value
}

export function allowAssignDefaultValue(target: unknown, source: unknown) {
  const isValidTarget = !isUndef(target)
  const isValidSource = !isUndef(source)
  if (!isValidTarget) {
    return isValidSource
  }

  if (typeof target === typeof source) {
    if (target === '') return false
    if (target === 0) return false
  }

  const isEmptyTarget = target !== null && isEmpty(target, true)
  const isEmptySource = source !== null && isEmpty(source, true)
  if (isEmptyTarget) {
    return !isEmptySource
  }
  return false
}

export function createReactions(field: GeneralField) {
  const reactions = toArr(field.props.reactions)
  field.form.addEffects(field, () => {
    reactions.forEach(reaction => {
      if (isFn(reaction)) {
        field.disposers.push(
          autorun(
            batch.scope.bound(() => {
              if (field.destroyed) return
              reaction(field)
            })
          )
        )
      }
    })
  })
}

export function createReaction<T>(tracker: () => T, scheduler?: (value: T) => void) {
  return reaction(tracker, untracked.bound(scheduler))
}

export function initializeStart() {
  GlobalState.initializing = true
}

export function initializeEnd() {
  batch.endpoint(() => {
    GlobalState.initializing = false
  })
}

export function getArrayParent(field: BaseField): ArrayField | undefined {
  const index = field.index
  if (index === -1) return
  let parent: GeneralField | Form | undefined = field.parent
  while (parent) {
    if (isArrayField(parent)) return parent
    if ((parent as unknown) === (field.form as unknown)) return
    parent = (parent as GeneralField).parent
  }
}

export function getObjectParent(field: BaseField): ObjectField | undefined {
  let parent: GeneralField | Form | undefined = field.parent
  while (parent) {
    if (isArrayField(parent)) return
    if (isObjectField(parent)) return parent
    if ((parent as unknown) === (field.form as unknown)) return
    parent = (parent as GeneralField).parent
  }
}
