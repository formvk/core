import { createForm, createSchema, FormProvider, SchemaField, observer } from '@formvk/react'
import { useState } from 'react'

import { fragment as f, OptionsProvider } from '../components'

interface GettingStartedValues {
  username: string
}

// schema 与组件工厂是静态的，模块级只构建一次；form 放进组件内惰性创建，实例随组件生命周期走

const schema = createSchema<GettingStartedValues>({
  username: f.Input({
    title: '用户名',
    componentProps: { placeholder: '请输入用户名' },
  }),
})

export default observer(function GettingStartedDemo() {
  const [form] = useState(() => createForm<GettingStartedValues>({ values: { username: 'alice' } }))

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
