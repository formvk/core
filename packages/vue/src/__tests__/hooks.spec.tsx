import type { GeneralField } from '@formvk/core'
import { onFieldValueChange } from '@formvk/core'
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick, shallowRef } from 'vue'
import type { Ref } from 'vue'

import {
  FormProvider,
  SchemaField,
  createForm,
  useAttach,
  useField,
  useFieldSchema,
  useForm,
  useFormEffects,
  useParentForm,
} from '..'
import { FieldProvider } from '../hooks/useField'
import { FormProvider as FormContextProvider } from '../hooks/useForm'
import { Input, mountWithForm } from './shared'

describe('hooks', () => {
  test('无 Provider 时安全模式读取均返回 undefined 且不报错', () => {
    const Probe = defineComponent({
      name: 'EmptyProbe',
      setup() {
        const form = useForm(true)
        const field = useField(true)
        const schema = useFieldSchema(true)
        const values = useForm('values', true)
        const address = useField(state => state.address, true)
        return () => {
          const empty =
            form.value === undefined &&
            field.value === undefined &&
            schema.value === undefined &&
            values.value === undefined &&
            address.value === undefined
          return <div class="empty-probe">{empty ? 'undefined-undefined-undefined' : 'defined'}</div>
        }
      },
    })

    const wrapper = mount(Probe)
    expect(wrapper.find('.empty-probe').text()).toBe('undefined-undefined-undefined')
  })

  test('无 Provider 时非安全模式读取抛错', () => {
    const UnsafeProbe = defineComponent({
      setup() {
        const form = useForm()
        return () => <div>{String(form.value.submitting)}</div>
      },
    })

    expect(() => mount(UnsafeProbe)).toThrow('[formvk] Form context is not available')
  })

  test('ContextHook 支持 key / selector，Provider 值替换后同步更新', async () => {
    const formRef = shallowRef(createForm({ values: { name: 'Ada' } }))

    const ContextProbe = defineComponent({
      setup() {
        const values = useForm('values')
        const name = useForm(state => String(state.values.name))
        return () => <div class="getter-probe">{`${String(values.value.name)}:${name.value}`}</div>
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () => (
            <FormContextProvider value={formRef.value}>
              <ContextProbe />
            </FormContextProvider>
          )
        },
      })
    )

    expect(wrapper.find('.getter-probe').text()).toBe('Ada:Ada')

    formRef.value = createForm({ values: { name: 'Bob' } })
    await nextTick()
    expect(wrapper.find('.getter-probe').text()).toBe('Bob:Bob')
  })

  test('useFieldSchema 在 RecursionField 内拿到当前节点 schema', () => {
    const SchemaProbe = defineComponent({
      name: 'SchemaProbe',
      setup() {
        const schemaRef = useFieldSchema()
        return () => (
          <div class="schema-probe">{`${String(schemaRef.value?.type)}:${String(schemaRef.value?.name)}`}</div>
        )
      },
    })

    const form = createForm()
    const wrapper = mountWithForm(form, () => (
      <SchemaField
        components={{ SchemaProbe }}
        schema={{
          type: 'object',
          properties: {
            a: { type: 'string', component: 'SchemaProbe' },
          },
        }}
      />
    ))

    expect(wrapper.find('.schema-probe').text()).toBe('string:a')
  })

  test('useFormEffects 注册 effects，卸载后移除生命周期', async () => {
    let count = 0
    const EffectsProbe = defineComponent({
      name: 'EffectsProbe',
      setup() {
        useFormEffects(() => {
          onFieldValueChange('*', () => {
            count++
          })
        })
        return () => <div class="effects-probe" />
      },
    })

    const form = createForm()
    const wrapper = mountWithForm(form, () => (
      <>
        <EffectsProbe />
        <SchemaField
          components={{ Input }}
          schema={{
            type: 'object',
            properties: {
              a: { type: 'string', component: 'Input' },
            },
          }}
        />
      </>
    ))

    form.setValuesIn('a', 'first')
    expect(count).toBe(1)

    wrapper.unmount()
    form.setValuesIn('a', 'second')
    expect(count).toBe(1)
  })

  test('form 实例替换后 effects 重新注册到新表单', async () => {
    const formA = createForm()
    const formB = createForm()
    const addA = vi.spyOn(formA, 'addEffects')
    const removeA = vi.spyOn(formA, 'removeEffects')
    const addB = vi.spyOn(formB, 'addEffects')

    const EffectsProbe = defineComponent({
      name: 'EffectsProbe',
      setup() {
        useFormEffects(() => {
          onFieldValueChange('*', () => {})
        })
        return () => <div class="effects-probe" />
      },
    })

    const current = shallowRef(formA)
    mount(
      defineComponent({
        setup() {
          return () => (
            <FormProvider form={current.value}>
              <EffectsProbe />
            </FormProvider>
          )
        },
      })
    )

    expect(addA).toHaveBeenCalledTimes(1)

    current.value = formB
    await nextTick()

    expect(removeA).toHaveBeenCalled()
    expect(addB).toHaveBeenCalledTimes(1)
  })

  test('useFormEffects 支持 Ref：effects 更新后重新注册并执行新逻辑', async () => {
    let first = 0
    let second = 0
    const firstEffect = () => {
      onFieldValueChange('*', () => {
        first++
      })
    }
    const secondEffect = () => {
      onFieldValueChange('*', () => {
        second++
      })
    }
    const current = shallowRef<(() => void) | undefined>(firstEffect)

    const EffectsProbe = defineComponent({
      name: 'EffectsProbe',
      setup() {
        useFormEffects(current)
        return () => <div class="effects-probe" />
      },
    })

    const form = createForm()
    mountWithForm(form, () => (
      <>
        <EffectsProbe />
        <SchemaField
          components={{ Input }}
          schema={{
            type: 'object',
            properties: {
              a: { type: 'string', component: 'Input' },
            },
          }}
        />
      </>
    ))

    form.setValuesIn('a', 'first')
    expect(first).toBe(1)

    current.value = secondEffect
    await nextTick()

    form.setValuesIn('a', 'second')
    expect(first).toBe(1)
    expect(second).toBe(1)
  })

  test('useParentForm 响应字段引用替换', async () => {
    const form = createForm()
    const fieldRef = shallowRef<GeneralField | undefined>()

    const ParentProbe = defineComponent({
      name: 'ParentProbe',
      setup() {
        const parent = useParentForm()
        return () => <div class="parent-probe">{parent.value?.displayName}</div>
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () => (
            <FormContextProvider value={form}>
              <FieldProvider value={fieldRef.value}>
                <ParentProbe />
              </FieldProvider>
            </FormContextProvider>
          )
        },
      })
    )

    fieldRef.value = form.createObjectField({ name: 'obj' })
    await nextTick()
    expect(wrapper.find('.parent-probe').text()).toBe('ObjectField')

    fieldRef.value = form.createField({ name: 'plain' })
    await nextTick()
    expect(wrapper.find('.parent-probe').text()).toBe('Form')
  })

  test('useAttach 切换 target 时旧值 onUnmount、新值 onMount', async () => {
    const targetA = { onMount: vi.fn(), onUnmount: vi.fn() }
    const targetB = { onMount: vi.fn(), onUnmount: vi.fn() }
    const targetRef = shallowRef(targetA)

    const AttachProbe = defineComponent({
      name: 'AttachProbe',
      setup() {
        useAttach(targetRef)
        return () => <div class="attach-probe" />
      },
    })

    const wrapper = mount(AttachProbe)
    expect(targetA.onMount).toHaveBeenCalledTimes(1)

    targetRef.value = targetB
    await nextTick()
    await nextTick()

    expect(targetA.onUnmount).toHaveBeenCalledTimes(1)
    expect(targetB.onMount).toHaveBeenCalledTimes(1)

    wrapper.unmount()
    expect(targetB.onUnmount).toHaveBeenCalledTimes(1)
  })

  test('useAttach 目标置空时不报错', async () => {
    const targetRef = shallowRef<{ onMount: () => void; onUnmount: () => void } | undefined>({
      onMount: vi.fn(),
      onUnmount: vi.fn(),
    })
    const DetachProbe = defineComponent({
      name: 'DetachProbe',
      setup() {
        useAttach(targetRef as Ref<{ onMount: () => void; onUnmount: () => void }>)
        return () => <div class="detach-probe" />
      },
    })

    const wrapper = mount(DetachProbe)
    targetRef.value = undefined
    await nextTick()

    expect(targetRef.value).toBeUndefined()
    wrapper.unmount()
  })

  test('useFormEffects 无表单上下文时安全跳过', () => {
    const EmptyEffectsProbe = defineComponent({
      name: 'EmptyEffectsProbe',
      setup() {
        useFormEffects(() => {})
        return () => <div class="empty-effects" />
      },
    })

    const wrapper = mount(EmptyEffectsProbe)
    expect(wrapper.find('.empty-effects').exists()).toBe(true)
  })
})
