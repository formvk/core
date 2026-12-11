<script setup lang="ts">
import { createForm, FormProvider, createSchema, SchemaField } from '@formvk/vue'

import { fragment as f, OptionsProvider } from './components'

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
    name: f.Input({ title: 'Name' }),
    role: f.Select({
      title: 'Role',
      componentProps: {
        options: [
          { label: 'Developer', value: 'developer' },
          { label: 'Designer', value: 'designer' },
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
        <div class="dv-result">values: {{ JSON.stringify(form.values) }}</div>
      </div>
    </FormProvider>
  </OptionsProvider>
</template>
