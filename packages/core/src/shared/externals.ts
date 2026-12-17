/* oxlint-disable typescript/no-explicit-any -- createForm 的泛型默认值需保持 any：未显式传入表单值类型时，Form 的 values 必须保持任意结构以兼容既有调用方的动态读写 */
import { FormPath } from '@formvk/shared'
import {
  getLocaleByPath,
  getValidateLocaleIOSCode,
  registerValidateFormats,
  registerValidateLocale,
  registerValidateMessageTemplateEngine,
  registerValidateRules,
  setValidateLanguage,
} from '@formvk/validator'

import { Form } from '../models'
import type { IFormProps } from '../types'
import {
  isArrayField,
  isArrayFieldState,
  isDataField,
  isDataFieldState,
  isField,
  isFieldState,
  isForm,
  isFormState,
  isGeneralField,
  isGeneralFieldState,
  isObjectField,
  isObjectFieldState,
  isQuery,
  isVoidField,
  isVoidFieldState,
} from './checkers'
import { createEffectContext, createEffectHook, useEffectForm } from './effective'

/*#__NO_SIDE_EFFECTS__*/
function createForm<T extends object = any>(options?: IFormProps<T>) {
  return new Form(options)
}

export {
  createEffectContext,
  createEffectHook,
  createForm,
  FormPath,
  getLocaleByPath,
  getValidateLocaleIOSCode,
  isArrayField,
  isArrayFieldState,
  isDataField,
  isDataFieldState,
  isField,
  isFieldState,
  isForm,
  isFormState,
  isGeneralField,
  isGeneralFieldState,
  isObjectField,
  isObjectFieldState,
  isQuery,
  isVoidField,
  isVoidFieldState,
  registerValidateFormats,
  registerValidateLocale,
  registerValidateMessageTemplateEngine,
  registerValidateRules,
  setValidateLanguage,
  useEffectForm,
}
