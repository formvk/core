import type { Form } from '@formvk/core'

import { createContextHook } from '../hocs'

export const [FormProvider, useForm] = createContextHook<Form>('Form')
