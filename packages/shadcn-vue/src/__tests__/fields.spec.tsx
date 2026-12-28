import { createForm, createSchema, createSchemaOptions, FormProvider, SchemaField } from '@formvk/vue'
import { mount } from '@vue/test-utils'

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
  const view = mount({
    render: () => (
      <OptionsProvider>
        <FormProvider form={form}>
          <SchemaField schema={schema} />
        </FormProvider>
      </OptionsProvider>
    ),
  })
  try {
    const [choice, fixed] = view.findAll('[role="radiogroup"]')
    expect(choice.attributes('aria-labelledby')).toBeTruthy()
    await choice.findAll('[role="radio"]')[1].trigger('click')
    expect(form.values.choice).toBe(1)
    await choice.findAll('[role="radio"]')[2].trigger('click')
    await fixed.findAll('[role="radio"]')[1].trigger('click')
    expect(await form.submit()).toEqual({ choice: false, fixed: '1' })
  } finally {
    view.unmount()
  }
})
