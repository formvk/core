<script setup lang="ts">
import { createForm, FormProvider, createSchema, SchemaField } from '@formvk/vue'

import { fragment as f, OptionsProvider } from '../components'

interface SchemaObjectValues {
  profile: {
    name: string
    role: string
  }
}

const form = createForm<SchemaObjectValues>({
  values: { profile: { name: 'Alice', role: 'developer' } },
})

const schema = createSchema<SchemaObjectValues>({
  profile: f.Object({
    name: f.Input({ title: '姓名' }),
    role: f.Select({
      title: '角色',
      componentProps: {
        options: [
          { label: '开发', value: 'developer' },
          { label: '设计', value: 'designer' },
        ],
      },
    }),
  }),
})
</script>

<template>
  <OptionsProvider>
    <FormProvider :form="form">
      <div class="dv-demo">
        <SchemaField :schema="schema" />
        <div class="dv-result">取值: {{ JSON.stringify(form.values) }}</div>
      </div>
    </FormProvider>
  </OptionsProvider>
</template>
