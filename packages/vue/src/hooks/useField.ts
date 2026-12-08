import type { GeneralField } from '@formvk/core'

import { createContextHook } from '../hocs/createContextHook'

export const [FieldProvider, useField] = createContextHook<GeneralField>('Field')
