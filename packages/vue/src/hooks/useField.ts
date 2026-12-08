import type { GeneralField } from '@formvk/core'

import { createGetterHook } from '../hocs'

export const [FieldProvider, useField] = createGetterHook<GeneralField>('Field')
