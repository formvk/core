import type { Form, GeneralField } from '@formvk/core'
import type { PopupModel, TableModel } from '@formvk/models'
import type { Schema } from '@formvk/schema'

import type { ISchemaFieldRuntimeOptions, SchemaScope } from '../types'
import { createGetterHook } from './createGetterHook'

export const [FormContextProvider, useForm] = createGetterHook<Form>('Form')

export const [FieldContextProvider, useField] = createGetterHook<GeneralField>('Field')

export const [SchemaContextProvider, useFieldSchema] = createGetterHook<Schema>('Schema')

/** 表达式作用域：deep 模式下与外层 scope 惰性合并，内层同名变量优先。 */
export const [SchemaExpressionScopeProvider, useExpressionScope] = createGetterHook<SchemaScope>(
  'ExpressionScope',
  true
)

/** SchemaField / RecursionField 向下传递的运行时选项（components 与 scope 已合并）。 */
export const [SchemaOptionsContextProvider, useSchemaOptions] =
  createGetterHook<ISchemaFieldRuntimeOptions>('SchemaOptions')

/** createSchemaOptions 返回的 OptionsProvider 注入的选项，SchemaField 读取后与自身 props 合并。 */
export const [ProvidedSchemaOptionsProvider, useProvidedSchemaOptions] =
  createGetterHook<ISchemaFieldRuntimeOptions>('SchemaOptionsProvider')

/** 表格模型上下文 */
export const [TableContextProvider, useTable] = createGetterHook<TableModel>('Table')

/** 弹窗模型上下文 */
export const [PopupContextProvider, usePopup] = createGetterHook<PopupModel>('Popup')
