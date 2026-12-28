import './style.less'
import { useForm } from '@formvk/vue'
import { defineComponent, nextTick, type PropType } from 'vue'

export interface FormProps {
  onFinish?: (values: Record<string, unknown>) => Promise<unknown> | void
  onFailed?: (error: unknown) => void
}

export const Form = defineComponent({
  name: 'Form',
  props: { onFinish: Function as PropType<(values: Record<string, unknown>) => Promise<unknown> | void> },
  emits: ['failed'],
  setup(props, { emit, slots }) {
    const form = useForm()
    let busy = false
    async function submit(event: Event) {
      event.preventDefault()
      if (busy) return
      busy = true
      const el = event.currentTarget as HTMLFormElement
      try {
        await form.value.submit(props.onFinish)
      } catch (error) {
        await nextTick()
        el.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')?.focus()
        emit('failed', error)
      } finally {
        busy = false
      }
    }
    function reset(event: Event) {
      event.preventDefault()
      void form.value.reset()
    }
    return () => (
      <form novalidate data-formvk="vue" data-slot="form" onSubmit={submit} onReset={reset}>
        {slots.default?.()}
      </form>
    )
  },
})
