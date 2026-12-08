import type { Form } from '@formvk/core'

import { createGetterHook } from '../hocs'

export const [FormProvider, useForm] = createGetterHook<Form>('Form')
