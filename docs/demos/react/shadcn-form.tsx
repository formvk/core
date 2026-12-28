import '@formvk/shadcn-react/styles.css'
import { createForm, createSchemaOptions, createSchema, FormProvider, SchemaField } from '@formvk/react'
import { Input, Select, Form, FormItem, Submit, Reset } from '@formvk/shadcn-react'
import { useState } from 'react'
const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { Input, Select },
  voidComponents: { FormItem },
  defaultDecorator: 'FormItem',
})
const schema = createSchema({
  name: f.Input({ title: 'Name', required: true }),
  role: f.Select({
    title: 'Role',
    componentProps: {
      placeholder: 'Choose a role',
      clearLabel: 'Clear',
      options: [
        { label: 'Admin', value: 1 },
        { label: 'Member', value: 2 },
      ],
    },
  }),
})
export default function Demo() {
  const [form] = useState(() => createForm())
  const [result, setResult] = useState('')
  return (
    <OptionsProvider>
      <FormProvider form={form}>
        <Form onFinish={values => setResult(JSON.stringify(values))}>
          <SchemaField schema={schema} />
          <Submit>Submit</Submit>
          <Reset>Reset</Reset>
          <output>{result}</output>
        </Form>
      </FormProvider>
    </OptionsProvider>
  )
}
