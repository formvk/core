<script setup lang="ts">
import { Button } from '@formvk/shadcn-vue'
import { createForm, FormProvider, createSchema, SchemaField } from '@formvk/vue'
import { ref } from 'vue'

import { fragment as f, OptionsProvider } from './components'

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
    title: 'Username',
    required: true,
    validator: [
      { required: true, message: 'Username is required' },
      { minLength: 3, message: 'Use at least 3 characters' },
    ],
    componentProps: { placeholder: 'alice' },
  }),
  role: f.Select({
    title: 'Role',
    required: true,
    validator: [{ required: true, message: 'Please select a role' }],
    componentProps: {
      placeholder: 'Select a role',
      options: [
        { label: 'Developer', value: 'developer' },
        { label: 'Designer', value: 'designer' },
        { label: 'Product Manager', value: 'pm' },
      ],
    },
  }),
  subscribe: f.Checkbox({
    title: 'Subscribe to product updates',
  }),
  bio: f.Textarea({
    title: 'Bio',
    componentProps: { placeholder: 'Tell us something about yourself', rows: 3 },
  }),
})

async function onSubmit() {
  try {
    const values = await form.submit()
    submitted.value = JSON.stringify(values, null, 2)
  } catch {
    submitted.value = 'Please fix the highlighted fields.'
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
            {{ form.submitting ? 'Submitting…' : 'Submit' }}
          </Button>
          <Button variant="outline" @click="onReset">Reset</Button>
        </div>
        <div v-if="submitted" class="dv-result">
          <pre>{{ submitted }}</pre>
        </div>
      </div>
    </FormProvider>
  </OptionsProvider>
</template>
