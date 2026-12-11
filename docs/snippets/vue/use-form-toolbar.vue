<script setup lang="ts">
import { useForm } from '@formvk/vue'

// Rendered inside <FormProvider> but outside <SchemaField>:
// a footer toolbar that reads and drives the same form model.
const form = useForm()
</script>

<template>
  <div class="toolbar">
    <!-- submit / validate reject on validation failure; swallow it to avoid unhandled rejections -->
    <button type="button" :disabled="form.submitting" @click="form.submit().catch(() => {})">Create team</button>
    <button type="button" @click="form.validate('members.*.email').catch(() => {})">Validate invites only</button>
  </div>
</template>
