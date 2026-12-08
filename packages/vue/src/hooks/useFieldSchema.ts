import type { Schema } from '@formvk/schema'

import { createGetterHook } from '../hocs'

export const [SchemaProvider, useFieldSchema] = createGetterHook<Schema>('Schema')
