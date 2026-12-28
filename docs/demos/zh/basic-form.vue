<script setup lang="ts">
import { Button } from '@formvk/shadcn-vue'
import { createForm, FormProvider, createSchema, SchemaField } from '@formvk/vue'
import { ref } from 'vue'

import { fragment as f, OptionsProvider } from '../components'

interface BasicFormValues {
  username: string
  role: string
  subscribe: boolean
  bio: string
}

const form = createForm<BasicFormValues>({
  values: {
    username: '',
    role: '',
    subscribe: false,
    bio: '',
  },
})

const submitted = ref('')

const schema = createSchema<BasicFormValues>({
  username: f.Input({
    title: '用户名',
    required: true,
    validator: [
      { required: true, message: '请输入用户名' },
      { minLength: 3, message: '至少输入 3 个字符' },
    ],
    componentProps: { placeholder: '请输入用户名' },
  }),
  role: f.Select({
    title: '角色',
    required: true,
    validator: [{ required: true, message: '请选择角色' }],
    componentProps: {
      placeholder: '请选择角色',
      options: [
        { label: '开发', value: 'developer' },
        { label: '设计', value: 'designer' },
        { label: '产品经理', value: 'pm' },
      ],
    },
  }),
  subscribe: f.Checkbox({
    title: '订阅产品更新',
  }),
  bio: f.Textarea({
    title: '个人简介',
    componentProps: { placeholder: '简单介绍一下自己', rows: 3 },
  }),
})

async function onSubmit() {
  try {
    const values = await form.submit()
    submitted.value = JSON.stringify(values, null, 2)
  } catch {
    submitted.value = '请修正高亮的字段。'
  }
}

function onReset() {
  form.reset()
  submitted.value = ''
}
</script>

<template>
  <OptionsProvider>
    <FormProvider :form="form">
      <div class="dv-demo">
        <SchemaField :schema="schema" />
        <div class="dv-actions">
          <Button :disabled="form.submitting" @click="onSubmit">
            {{ form.submitting ? '提交中…' : '提交' }}
          </Button>
          <Button variant="outline" @click="onReset">重置</Button>
        </div>
        <div v-if="submitted" class="dv-result">
          <pre>{{ submitted }}</pre>
        </div>
      </div>
    </FormProvider>
  </OptionsProvider>
</template>
