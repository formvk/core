import type { TableModel } from '@formvk/models'

import { createContextHook } from '../hocs'

/** 表格模型上下文 */
export const [TableProvider, useTable] = createContextHook<TableModel>('Table')
