import { createGetterHook } from '../hocs'
import type { ISchemaFieldRuntimeOptions } from '../types'

/** createSchemaOptions 返回的 OptionsProvider 注入的选项，SchemaField 读取后与自身 props 合并。 */
export const [ProvidedSchemaOptionsProvider, useProvidedSchemaOptions] =
  createGetterHook<ISchemaFieldRuntimeOptions>('SchemaOptionsProvider')
