import { createForm, createSchema, FormProvider, SchemaField, observer } from '@formvk/react'
import { useState } from 'react'

import { fragment as f, OptionsProvider } from '../components'

interface SchemaObjectValues {
  profile: {
    name: string
    role: string
  }
}

const schema = createSchema<SchemaObjectValues>({
  profile: f.Object({
    name: f.Input({ title: '姓名' }),
    role: f.Select({
      title: '角色',
      componentProps: {
        options: [
          { label: '开发', value: 'developer' },
          { label: '设计', value: 'designer' },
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
          <div className="dr-result">取值: {JSON.stringify(form.values)}</div>
        </FormProvider>
      </div>
    </OptionsProvider>
  )
})
