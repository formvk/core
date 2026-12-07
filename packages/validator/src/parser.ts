import { FormPath, isArr, isBool, isFn, isStr } from '@formvk/shared'

import { getValidateLocale, getValidateRules } from './registry'
import { render } from './template'
import type {
  IRegistryLocaleMessages,
  IValidatorOptions,
  IValidatorRules,
  Validator,
  ValidatorDescription,
  ValidatorFunction,
  ValidatorParsedFunction,
} from './types'
import { isValidateResult } from './types'

function getRuleMessage(rule: IValidatorRules, type: string, validateMessages?: IRegistryLocaleMessages) {
  if (rule.message) return rule.message
  const path = rule.format || type
  // 表单级消息优先于当前语言的内置 locale，未命中的 key 继续回退到全局 locale
  const formMessage = validateMessages ? FormPath.getIn(validateMessages, path) : undefined
  if (isStr(formMessage)) return formMessage
  return getValidateLocale(path)
}

export function parseValidatorDescription<Context = unknown>(
  description: ValidatorDescription<Context>
): IValidatorRules<Context> {
  if (!description) return {}
  let rules: IValidatorRules<Context> = {}
  if (isStr(description)) {
    rules.format = description
  } else if (isFn(description)) {
    rules.validator = description
  } else {
    rules = Object.assign(rules, description)
  }
  return rules
}

export function parseValidatorDescriptions<Context = unknown>(
  validator?: Validator<Context>
): IValidatorRules<Context>[] {
  if (!validator) return []
  const array = isArr(validator) ? validator : [validator]
  return array.map(description => {
    return parseValidatorDescription(description)
  })
}

export function parseValidatorRules(
  rules: IValidatorRules = {},
  validateMessages?: IRegistryLocaleMessages
): ValidatorParsedFunction[] {
  function getRulesKeys(): string[] {
    const keys: string[] = []
    if ('required' in rules) {
      keys.push('required')
    }
    for (const key in rules) {
      if (key === 'required' || key === 'validator') continue
      keys.push(key)
    }
    if ('validator' in rules) {
      keys.push('validator')
    }
    return keys
  }
  function getContext(context: Record<string, unknown> | undefined, value: unknown) {
    return {
      // 规则对象优先于上下文：规则上的 title 会覆盖上下文注入的 field.title
      ...context,
      ...rules,
      value,
    }
  }
  function createValidate(callback: ValidatorFunction, message: string): ValidatorParsedFunction {
    return async (value, context) => {
      const context_ = getContext(context, value)
      try {
        const results = await callback(value, { ...rules, message }, context_, (message: string, scope: unknown) => {
          return render(
            {
              type: 'error',
              message,
            },
            Object.assign(context_, scope)
          )?.message
        })
        if (isBool(results)) {
          if (!results) {
            return render(
              {
                type: 'error',
                message,
              },
              context_
            )
          }
          return {
            type: 'error',
            message: undefined as unknown as string,
          }
        } else if (results) {
          if (isValidateResult(results)) {
            return render(results, context_)
          }
          return render(
            {
              type: 'error',
              message: results,
            },
            context_
          )
        }

        return {
          type: 'error',
          message: undefined as unknown as string,
        }
      } catch (e) {
        return {
          type: 'error',
          message: ((e as Error)?.message || e) as string,
        }
      }
    }
  }
  return getRulesKeys().reduce<ValidatorParsedFunction[]>((buf, key) => {
    const callback = getValidateRules(key)
    if (callback) {
      const validator = createValidate(callback, getRuleMessage(rules, key, validateMessages))
      return buf.concat(validator)
    }
    return buf
  }, [])
}

export function parseValidator<Context = unknown>(validator?: Validator<Context>, options: IValidatorOptions = {}) {
  if (!validator) return []
  const array = isArr(validator) ? validator : [validator]
  return array.reduce<ValidatorParsedFunction<Context>[]>((buf, description) => {
    const rules = parseValidatorDescription(description)
    const triggerType = rules.triggerType ?? 'onInput'
    if (options?.triggerType && options.triggerType !== triggerType) return buf
    return rules ? buf.concat(parseValidatorRules(rules, options?.validateMessages)) : buf
  }, [])
}
