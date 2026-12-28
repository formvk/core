import { createForm, createSchema, createSchemaOptions, FormProvider, SchemaField } from '@formvk/vue'
import { mount } from '@vue/test-utils'
import { expect, it } from 'vite-plus/test'
import { nextTick } from 'vue'

import { ArrayItems, Checkbox, FormItem, Input, PreviewText, RadioGroup, Select, Switch, Textarea } from '..'

it('renders readPretty previews for fields, enum options and arrays', async () => {
  const { fragment: f, OptionsProvider } = createSchemaOptions({
    components: { Input, Textarea, Select, RadioGroup, Checkbox, Switch },
    voidComponents: { FormItem },
    arrayComponents: { ArrayItems },
    defaultDecorator: 'FormItem',
  })
  const schema = createSchema({
    name: f.Input({ title: 'Name' }),
    note: f.Textarea({ title: 'Note' }),
    role: f.Select({
      title: 'Role',
      enum: [
        { label: '管理员', value: 1 },
        { label: '成员', value: 2 },
      ],
    }),
    level: f.RadioGroup({
      title: 'Level',
      enum: [
        { label: '选项 1', value: '1' },
        { label: '选项 2', value: '2' },
      ],
    }),
    agree: f.Checkbox({ title: 'Agree' }),
    active: f.Switch({ title: 'Active' }),
    members: f.ArrayItems(f.Object({ email: f.Input({ title: 'Email' }) }), {
      title: 'Members',
      decorator: 'FormItem',
    }),
  })
  const form = createForm({
    values: {
      name: 'Ada',
      note: 'hello',
      role: 1,
      level: '1',
      agree: true,
      active: false,
      members: [{ email: 'a@b.com' }],
    },
    pattern: 'readPretty',
  })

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
    expect(
      view.element.querySelector(
        'input, textarea, button, [role="combobox"], [role="checkbox"], [role="switch"], [role="radiogroup"]'
      )
    ).toBeNull()
    expect(view.findAll('[data-slot="preview"]').map(node => node.text())).toEqual([
      'Ada',
      'hello',
      '管理员',
      '选项 1',
      '是',
      '否',
      'a@b.com',
    ])
    expect(view.find('[data-slot="array"]').attributes('disabled')).toBeUndefined()
    expect(view.text()).not.toContain('添加')

    form.setPattern('editable')
    await nextTick()
    expect(view.element.querySelectorAll('input, textarea, [role="combobox"], [role="radiogroup"]').length).toBe(5)
  } finally {
    view.unmount()
  }
})

it('PreviewText resolves option labels and supports formatting and placeholders', async () => {
  const view = mount(PreviewText, { props: { value: 0, options: [{ label: 'Zero', value: 0 }] } })
  try {
    expect(view.text()).toBe('Zero')
    await view.setProps({ value: undefined, options: undefined })
    expect(view.text()).toBe('-')
    await view.setProps({ value: true, options: undefined, format: (next: unknown) => (next ? 'Yes' : 'No') })
    expect(view.text()).toBe('Yes')
  } finally {
    view.unmount()
  }
})
