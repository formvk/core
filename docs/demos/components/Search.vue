<script setup lang="ts">
import type { TableModel } from '@formvk/models'
import { createSchemaOptions, FormProvider, type ISchema, SchemaField } from '@formvk/vue'

import { ArrayItems, components, FormItem } from './index'

const props = withDefaults(
  defineProps<{
    model: TableModel
    schema: ISchema
    searchText?: string
    resetText?: string
  }>(),
  { searchText: '搜索', resetText: '重置' }
)

const { OptionsProvider } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { ArrayItems },
  defaultDecorator: 'FormItem',
})

async function onReset() {
  await props.model.form.reset()
  await props.model.resetSearch()
}
</script>

<template>
  <OptionsProvider>
    <span class="dv-search">
      <FormProvider :form="model.form">
        <SchemaField :schema="schema" />
      </FormProvider>
      <button class="dv-search__btn" @click="model.onSearch()">{{ searchText }}</button>
      <button class="dv-search__btn dv-search__btn--ghost" @click="onReset">{{ resetText }}</button>
    </span>
  </OptionsProvider>
</template>

<style>
.dv-search {
  display: flex;
  flex: 1;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

/* Schema 字段在工具栏里横向排布：文档站由主题提供基础样式，这里补齐沙箱所需的部分 */
.dv-search .dv-field {
  display: grid;
  flex: 1;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 8px;
  align-items: center;
  min-width: 0;
  margin-bottom: 0;
}

.dv-search .dv-field__label {
  padding-top: 0;
  font-size: 14px;
  font-weight: 400;
  line-height: 1.5714;
  color: var(--dv-demo-text-1, #1f1f1f);
  white-space: nowrap;
}

.dv-search .dv-field__control {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.dv-search .dv-field__error {
  font-size: 12px;
  color: var(--dv-demo-danger, #ff4d4f);
}

.dv-search__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 32px;
  padding: 4px 15px;
  border: 1px solid var(--dv-demo-brand, #1677ff);
  border-radius: 6px;
  font-size: 14px;
  font-weight: 400;
  line-height: 1.5714;
  color: var(--dv-demo-on-brand, #fff);
  cursor: pointer;
  background-color: var(--dv-demo-brand, #1677ff);
  transition:
    background-color 0.2s,
    border-color 0.2s,
    color 0.2s;
}

.dv-search__btn:hover {
  border-color: #4096ff;
  background-color: #4096ff;
}

.dv-search__btn--ghost {
  color: var(--dv-demo-text-1, #1f1f1f);
  background-color: var(--dv-demo-bg, #fff);
  border-color: var(--dv-demo-border, #d9d9d9);
}

.dv-search__btn--ghost:hover {
  border-color: #4096ff;
  color: #4096ff;
  background-color: var(--dv-demo-bg, #fff);
}

.dark .dv-search__btn--ghost,
.dark .dv-search__btn--ghost:hover {
  background-color: transparent;
}
</style>
