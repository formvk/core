import type { GeneralField } from '@formvk/core'

import { createGetterHook } from '../hocs/createGetterHook'

export const [FieldProvider, useField] = createGetterHook<GeneralField>('Field')
