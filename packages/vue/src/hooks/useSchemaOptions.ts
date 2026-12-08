import { createContextHook } from '../hocs'
import type { ISchemaFieldRuntimeOptions } from '../types'

/** SchemaField / RecursionField 向下传递的运行时选项（components 与 scope 已合并）。 */
export const [SchemaOptionsProvider, useSchemaOptions] = createContextHook<ISchemaFieldRuntimeOptions>('SchemaOptions')
