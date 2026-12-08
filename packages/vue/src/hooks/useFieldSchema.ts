import type { Schema } from '@formvk/schema'

import { createContextHook } from '../hocs'

export const [SchemaProvider, useFieldSchema] = createContextHook<Schema>('Schema')
