import { useForm, observer } from '@formvk/react'

// Rendered inside <FormProvider> but outside <SchemaField>:
// a footer toolbar that reads and drives the same form model.
export const SubmitBar = observer(() => {
  const form = useForm()

  return (
    <div>
      {/* submit / validate reject on validation failure; swallow it to avoid unhandled rejections */}
      <button type="button" disabled={form.submitting} onClick={() => void form.submit().catch(() => {})}>
        Create team
      </button>
      <button type="button" onClick={() => void form.validate('members.*.email').catch(() => {})}>
        Validate invites only
      </button>
    </div>
  )
})
