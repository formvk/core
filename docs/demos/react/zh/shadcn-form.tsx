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
  name: f.Input({ title: '姓名', required: true }),
  role: f.Select({
    title: '角色',
    componentProps: {
      placeholder: '请选择',
      clearLabel: '清空',
      options: [
        { label: '管理员', value: 1 },
        { label: '成员', value: 2 },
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
          <Submit>提交</Submit>
          <Reset>重置</Reset>
          <output>{result}</output>
        </Form>
      </FormProvider>
    </OptionsProvider>
  )
}
