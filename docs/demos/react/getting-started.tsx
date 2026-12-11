import { createForm, createSchema, FormProvider, SchemaField, observer } from '@formvk/react'
import { useState } from 'react'

import { fragment as f, OptionsProvider } from './components'

interface GettingStartedValues {
  username: string
}

// The schema and component factory are static and built once at module level;
// the form is created lazily inside the component and follows the instance lifecycle

const schema = createSchema<GettingStartedValues>({
  username: f.Input({
    title: 'Username',
    componentProps: { placeholder: 'Your name' },
  }),
})

export default observer(function GettingStartedDemo() {
  const [form] = useState(() => createForm<GettingStartedValues>({ values: { username: 'alice' } }))

  return (
    <OptionsProvider>
      <div className="dr-demo">
        <FormProvider form={form}>
          <SchemaField schema={schema} />
          <div className="dr-result">values: {JSON.stringify(form.values)}</div>
        </FormProvider>
      </div>
    </OptionsProvider>
  )
})
