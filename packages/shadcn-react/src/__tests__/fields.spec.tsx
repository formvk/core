import { createForm, createSchema, createSchemaOptions, FormProvider, SchemaField } from '@formvk/react'
import { fireEvent, render } from '@testing-library/react'

import { FormItem, RadioGroup } from '..'

it('keeps option types when writing to the schema field and blocks a read-only change', async () => {
  const { fragment, OptionsProvider } = createSchemaOptions({
    components: { RadioGroup },
    voidComponents: { FormItem },
    defaultDecorator: 'FormItem',
  })
  const options = [
    { label: 'Text', value: '1' },
    { label: 'Number', value: 1 },
    { label: 'False', value: false },
  ]
  const schema = createSchema({
    choice: fragment.RadioGroup({ title: 'Choice', componentProps: { options } }),
    fixed: fragment.RadioGroup({ title: 'Fixed', pattern: 'readOnly', componentProps: { options } }),
  })
  const form = createForm({ values: { choice: '1', fixed: '1' } })
  const view = render(
    <OptionsProvider>
      <FormProvider form={form}>
        <SchemaField schema={schema} />
      </FormProvider>
    </OptionsProvider>
  )
  try {
    const groups = view.getAllByRole('radiogroup')
    expect(groups[0].getAttribute('aria-labelledby')).toBeTruthy()
    fireEvent.click(view.getAllByRole('radio', { name: 'Number' })[0])
    expect(form.values.choice).toBe(1)
    fireEvent.click(view.getAllByRole('radio', { name: 'False' })[0])
    fireEvent.click(view.getAllByRole('radio', { name: 'Number' })[1])
    expect(await form.submit()).toEqual({ choice: false, fixed: '1' })
  } finally {
    view.unmount()
  }
})
