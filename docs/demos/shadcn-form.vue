<script setup lang="ts">
import '@formvk/shadcn-vue/styles.css'
import { Input, Select, Form, FormItem, Submit, Reset } from '@formvk/shadcn-vue'
import { createForm, createSchemaOptions, createSchema, FormProvider, SchemaField } from '@formvk/vue'
import { ref } from 'vue'
const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { Input, Select },
  voidComponents: { FormItem },
  defaultDecorator: 'FormItem',
})
const schema = createSchema({
  name: f.Input({ title: 'Name', required: true }),
  role: f.Select({
    title: 'Role',
    componentProps: {
      placeholder: 'Choose a role',
      clearLabel: 'Clear',
      options: [
        { label: 'Admin', value: 1 },
        { label: 'Member', value: 2 },
      ],
    },
  }),
})
const form = createForm()
const result = ref('')
function finish(values: Record<string, unknown>) {
  result.value = JSON.stringify(values)
}
</script>
<template>
  <OptionsProvider
    ><FormProvider :form="form"
      ><Form @finish="finish"
        ><SchemaField :schema="schema" /><Submit>Submit</Submit><Reset>Reset</Reset><output>{{ result }}</output></Form
      ></FormProvider
    ></OptionsProvider
  >
</template>
