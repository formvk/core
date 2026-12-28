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
  name: f.Input({ title: '姓名', required: true }),
  role: f.Select({
    title: '角色',
    componentProps: {
      placeholder: '请选择',
      clearLabel: '清空',
      options: [
        { label: '管理员', value: 1 },
        { label: '成员', value: 2 },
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
        ><SchemaField :schema="schema" /><Submit>提交</Submit><Reset>重置</Reset><output>{{ result }}</output></Form
      ></FormProvider
    ></OptionsProvider
  >
</template>
