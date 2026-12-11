import { useForm, observer } from '@formvk/react'

// 在 <FormProvider> 内、<SchemaField> 外渲染：底部工具栏，读写同一个表单模型
export const SubmitBar = observer(() => {
  const form = useForm()

  return (
    <div>
      {/* 校验失败时 submit / validate 会 reject，事件回调里显式吞掉，避免未处理拒绝 */}
      <button type="button" disabled={form.submitting} onClick={() => void form.submit().catch(() => {})}>
        创建团队
      </button>
      <button type="button" onClick={() => void form.validate('members.*.email').catch(() => {})}>
        仅校验邀请邮箱
      </button>
    </div>
  )
})
