import { createForm, createSchema, FormProvider, SchemaField, observer } from '@formvk/react'
import { useState } from 'react'

import { fragment as f, OptionsProvider } from './components'

interface SchemaObjectValues {
  profile: {
    name: string
    role: string
  }
}

const schema = createSchema<SchemaObjectValues>({
  profile: f.Object({
    name: f.Input({ title: 'Name' }),
    role: f.Select({
      title: 'Role',
      componentProps: {
        options: [
          { label: 'Developer', value: 'developer' },
          { label: 'Designer', value: 'designer' },
        ],
      },
    }),
  }),
})

export default observer(function SchemaObjectDemo() {
  const [form] = useState(() =>
    createForm<SchemaObjectValues>({ values: { profile: { name: 'Alice', role: 'developer' } } })
  )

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
