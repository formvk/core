import type { Form, GeneralField } from '@formvk/core'
import type { Schema } from '@formvk/schema'

import type { ISchemaFieldRuntimeOptions, SchemaScope } from '../types'
import { createGetterHook } from './createGetterHook'

export const [FormContextProvider, useForm] = createGetterHook<Form>('Form')

export const [FieldContextProvider, useField] = createGetterHook<GeneralField>('Field')

export const [SchemaContextProvider, useFieldSchema] = createGetterHook<Schema>('Schema')

export const [SchemaExpressionScopeProvider, useExpressionScope] = createGetterHook<SchemaScope>('ExpressionScope')

/** SchemaField / RecursionField 向下传递的运行时选项（components 与 scope 已合并）。 */
export const [SchemaOptionsContextProvider, useSchemaOptions] =
  createGetterHook<ISchemaFieldRuntimeOptions>('SchemaOptions')

/** createSchemaOptions 返回的 OptionsProvider 注入的选项，SchemaField 读取后与自身 props 合并。 */
export const [ProvidedSchemaOptionsProvider, useProvidedSchemaOptions] =
  createGetterHook<ISchemaFieldRuntimeOptions>('SchemaOptionsProvider')
