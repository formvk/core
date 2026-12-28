import { createForm, createSchema, FormProvider, SchemaField } from '@formvk/react'
import { Button } from '@formvk/shadcn-react'
import { useState } from 'react'

import { fragment as f, OptionsProvider } from './components'

interface MemberValues {
  id?: string
  name?: string
  email?: string
}

interface ArrayListValues {
  members: MemberValues[]
}

// New rows carry a stable id so recordKey can keep their component instances across delete/reorder.
// The counter lives in the factory closure, so remounting the demo restarts from the same values.
function createArrayListSchema() {
  let memberUid = 1
  function createMember() {
    return { id: `member-${++memberUid}` }
  }

  return createSchema<ArrayListValues>({
    members: f.ArrayItems(
      f.Object({
        // Hidden but part of the item model: recordKey needs a declared key
        id: f.Input({ hidden: true }),
        name: f.Input({
          title: 'Name',
          required: true,
          validator: [{ required: true, message: 'Name is required' }],
          componentProps: { placeholder: 'Jane' },
        }),
        email: f.Input({
          title: 'Email',
          componentProps: { placeholder: 'jane@example.com' },
        }),
      }),
      {
        title: 'Members',
        // The default decorator only applies to string fields; arrays must opt in explicitly
        decorator: 'FormItem',
        // `id` is immutable per row, so it is safe as the rendering key
        recordKey: 'id',
        componentProps: {
          addText: 'Add member',
          removeText: 'Remove',
          moveUpText: 'Move up',
          moveDownText: 'Move down',
          createItem: createMember,
        },
      }
    ),
  })
}

export default function ArrayListDemo() {
  const [schema] = useState(createArrayListSchema)
  const [form] = useState(() =>
    createForm<ArrayListValues>({
      values: {
        members: [{ id: 'member-1', name: 'Alice', email: 'alice@example.com' }],
      },
    })
  )
  const [submitted, setSubmitted] = useState('')

  async function onSubmit() {
    try {
      setSubmitted(JSON.stringify(await form.submit(), null, 2))
    } catch {
      setSubmitted('Please fix the highlighted fields.')
    }
  }

  return (
    <OptionsProvider>
      <FormProvider form={form}>
        <div className="dr-demo">
          <SchemaField schema={schema} />
          <div className="dr-actions">
            <Button type="button" onClick={onSubmit}>
              Submit
            </Button>
          </div>
          {submitted ? (
            <div className="dr-result">
              <pre>{submitted}</pre>
            </div>
          ) : null}
        </div>
      </FormProvider>
    </OptionsProvider>
  )
}
