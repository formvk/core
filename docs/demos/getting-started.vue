<script setup lang="ts">
import { createForm, FormProvider, createSchema, SchemaField } from '@formvk/vue'

import { fragment as f, OptionsProvider } from './components'

interface GettingStartedValues {
  username: string
}

const form = createForm<GettingStartedValues>({
  values: { username: 'alice' },
})

const schema = createSchema<GettingStartedValues>({
  username: f.Input({
    title: 'Username',
    componentProps: { placeholder: 'Your name' },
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
