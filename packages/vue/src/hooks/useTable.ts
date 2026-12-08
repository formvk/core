import type { TableModel } from '@formvk/models'

import { createGetterHook } from '../hocs'

/** 表格模型上下文 */
export const [TableProvider, useTable] = createGetterHook<TableModel>('Table')
