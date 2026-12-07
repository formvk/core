/* oxlint-disable typescript/no-explicit-any -- 验证器公共契约：泛型 Context 默认 any 保持既有调用方的上下文推断，规则接口支持任意扩展字段，validator 入参/返回值承载任意表单值 */
export type ValidatorFormats =
  | 'url'
  | 'email'
  | 'ipv6'
  | 'ipv4'
  | 'number'
  | 'integer'
  | 'idcard'
  | 'qq'
  | 'phone'
  | 'money'
  | 'zh'
  | 'date'
  | 'zip'
  | (string & {})

export interface IValidateResult {
  type: 'error' | 'warning' | 'success' | (string & {})
  message: string
}

export interface IValidateResults {
  error?: string[]
  warning?: string[]
  success?: string[]
}

export function isValidateResult(obj: any): obj is IValidateResult {
  return !!obj['type'] && !!obj['message']
}

export type ValidatorFunctionResponse = string | boolean | IValidateResult | undefined | null

export type ValidatorFunction<Context = any> = (
  value: any,
  rule: IValidatorRules<Context>,
  ctx: Context,
  render: (message: string, scope?: any) => string
) => ValidatorFunctionResponse | Promise<ValidatorFunctionResponse>

export type ValidatorParsedFunction<Context = any> = (
  value: any,
  ctx?: Context
) => IValidateResult | Promise<IValidateResult> | null

export type ValidatorTriggerType = 'onInput' | 'onFocus' | 'onBlur' | (string & {})

export interface IValidatorRules<Context = any> {
  triggerType?: ValidatorTriggerType
  format?: ValidatorFormats
  validator?: ValidatorFunction<Context>
  required?: boolean
  pattern?: RegExp | string
  max?: number
  maximum?: number
  maxItems?: number
  minItems?: number
  maxLength?: number
  minLength?: number
  exclusiveMaximum?: number
  exclusiveMinimum?: number
  minimum?: number
  min?: number
  len?: number
  whitespace?: boolean
  enum?: any[]
  const?: any
  multipleOf?: number
  uniqueItems?: boolean
  maxProperties?: number
  minProperties?: number
  message?: string
  /** 消息插值中的字段标题，优先于校验上下文里的字段 title */
  title?: string
  [key: string]: any
}

export interface IRegistryLocaleMessages {
  [key: string]: string | IRegistryLocaleMessages
}

export interface IRegistryLocales {
  [language: string]: IRegistryLocaleMessages
}

export interface IRegistryRules<Context = any> {
  [key: string]: ValidatorFunction<Context>
}

export interface IRegistryFormats {
  [key: string]: string | RegExp
}

export type ValidatorDescription<Context = any> =
  | ValidatorFormats
  | ValidatorFunction<Context>
  | IValidatorRules<Context>

export type MultiValidator<Context = any> = ValidatorDescription<Context>[]

export type Validator<Context = any> = ValidatorDescription<Context> | MultiValidator<Context>

export interface IValidatorOptions<Context = any> {
  validateFirst?: boolean
  triggerType?: ValidatorTriggerType
  context?: Context
  /** 表单级消息，按规则 / 格式 key 覆盖当前语言的全局 locale */
  validateMessages?: IRegistryLocaleMessages
}
