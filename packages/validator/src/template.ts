import { FormPath, isFn, isStr } from '@formvk/shared'

import { getValidateMessageTemplateEngine } from './registry'
import type { IValidateResult, IValidatorRules } from './types'

export function render(result: IValidateResult, rules: IValidatorRules): IValidateResult {
  const { message } = result
  if (isStr(message)) {
    const template = getValidateMessageTemplateEngine()
    if (isFn(template)) {
      result.message = template(message, rules) as string
    }
    result.message = result.message.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, $0) => {
      return FormPath.getIn(rules, $0) ?? ''
    })
  }
  return result
}
