<script setup lang="ts" generic="IValues extends object">
import type { PopupModel } from '@formvk/models'
import { createSchemaOptions, FormProvider, type ISchema, SchemaField } from '@formvk/vue'

import { ArrayItems, components, FormItem } from './index'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog'

const props = withDefaults(
  defineProps<{
    model: PopupModel<IValues>
    schema: ISchema
    title?: string
    okText?: string
    cancelText?: string
  }>(),
  { okText: '保存', cancelText: '取消' }
)

const { OptionsProvider } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { ArrayItems },
  defaultDecorator: 'FormItem',
})

async function onSubmit() {
  try {
    await props.model.onSubmit()
  } catch {
    // 校验失败时字段自身会展示错误，弹窗保持打开
  }
}

function onOpenChange(open: boolean) {
  if (!open) props.model.close()
}
</script>

<template>
  <OptionsProvider>
    <Dialog :open="model.visible" @update:open="onOpenChange">
      <DialogContent class="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle :class="title ? undefined : 'sr-only'">{{ title ?? '表单' }}</DialogTitle>
          <DialogDescription class="sr-only">{{ title ?? '表单' }}</DialogDescription>
        </DialogHeader>
        <div class="dv-popup">
          <FormProvider :form="model.form">
            <SchemaField :schema="schema" />
          </FormProvider>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="model.close()">{{ cancelText }}</Button>
          <Button @click="onSubmit">{{ okText }}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </OptionsProvider>
</template>

<style>
/*
 * 弹窗内部仍按 FormItem 的两列布局排字段；遮罩、面板与按钮统一交给 shadcn Dialog / Button。
 */
.dv-popup {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 4px 24px 16px;
}

.dv-popup .dv-field {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 2px 10px;
  align-items: start;
  margin-bottom: 0;
}

.dv-popup .dv-field__label {
  padding-top: 6px;
  font-size: 14px;
  font-weight: 400;
  line-height: 1.5714;
  color: var(--dv-demo-text-1, #1f1f1f);
}

.dv-popup .dv-field__required {
  margin-right: 4px;
  font-style: normal;
  color: var(--dv-demo-danger, #ff4d4f);
}

.dv-popup .dv-field__control {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.dv-popup .dv-field__description {
  font-size: 12px;
  color: var(--dv-demo-text-2, #8c8c8c);
}

.dv-popup .dv-field__error {
  font-size: 12px;
  color: var(--dv-demo-danger, #ff4d4f);
}
</style>
