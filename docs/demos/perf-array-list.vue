<script setup lang="ts">
import type { ArrayField, ISchema, SchemaCreator } from '@formvk/vue'
import {
  isDataField,
  onFieldMount,
  createForm,
  createSchema,
  createSchemaOptions,
  FormProvider,
  SchemaField,
} from '@formvk/vue'
import { nextTick, reactive, ref, shallowRef } from 'vue'

import { PerfRows, FormItem, components } from './components'
import { countMismatchedLocalState } from './components/localStateStats'

type Mode = 'index' | 'recordKey'
type Metric = 'validateErrors' | 'mismatched' | 'remount'

// 行级 effects：删除行时统计存活字段被重新绑定的次数，用它衡量组件与字段实例的配对是否整体换位
const lifecycle = { mounts: 0 }

const ROWS = 100
const COLS = 10
// 最后一列是 required 下拉框；每隔 3 行留空一个，制造分散的校验错误
const SELECT_COL = COLS - 1
const EMPTY_EVERY = 3

const modeOptions: Array<{ value: Mode; label: string }> = [
  { value: 'recordKey', label: 'recordKey (id)' },
  { value: 'index', label: 'index key (position)' },
]

const { OptionsProvider, fragment: f } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { Rows: PerfRows },
})

const selectOptions = ['A', 'B', 'C'].map(value => ({ label: value, value }))

let seed = 0
function buildValues() {
  return {
    users: Array.from({ length: ROWS }, (_, row) => {
      const item: Record<string, unknown> = { id: `user-${++seed}` }
      for (let col = 0; col < COLS; col++) {
        if (col !== SELECT_COL) {
          item[`field${col}`] = `r${row}c${col}`
        } else {
          item[`field${col}`] = row % EMPTY_EVERY === 1 ? '' : selectOptions[row % selectOptions.length].value
        }
      }
      return item
    }),
  }
}

function buildSchema(mode: Mode): ISchema {
  // 动态拼装的字段集合：元素统一为 schema creator，保留 f.Object 的值推断与 recordKey 字符串收窄
  const properties: Record<string, SchemaCreator> = {
    // recordKey 必须是 items schema 里声明过的字段；hidden 只影响渲染，不影响取值
    id: f.Input({ hidden: true }),
  }
  const validator = [{ required: true, message: 'Required' }]
  for (let col = 0; col < COLS; col++) {
    properties[`field${col}`] =
      col === SELECT_COL
        ? f.Field({
            component: 'Select',
            // 借用现有 FormItem 装饰器把校验错误直接显示在卡片里
            decorator: 'FormItem',
            decoratorProps: { label: 'Pick' },
            componentProps: { options: selectOptions, placeholder: 'Select' },
            validator,
          })
        : f.Input({ validator })
  }
  return createSchema({
    users: f.Rows(f.Object(properties), {
      ...(mode === 'recordKey' ? { recordKey: 'id' } : {}),
      componentProps: { memoLabel: 'Local state' },
    }),
  })
}

function createDemoForm() {
  return createForm({
    values: buildValues(),
    effects() {
      // 行级 effects：挂载时建立订阅、卸载时清理。删除行后是否重复触发，正是两种 key 的差别
      onFieldMount('users.**', field => {
        if (isDataField(field)) lifecycle.mounts += 1
      })
    },
  })
}

const mode = ref<Mode>('recordKey')
const form = shallowRef(createDemoForm())
const schema = shallowRef<ISchema>(buildSchema('recordKey'))
// 切换模式时给 FormProvider 换 key，整棵子树重新挂载，得到一份干净的表单
const generation = ref(0)
const results = reactive<Record<Mode, Partial<Record<Metric, number>>>>({
  index: {},
  recordKey: {},
})

function rebuild(next: Mode = mode.value) {
  mode.value = next
  form.value = createDemoForm()
  schema.value = buildSchema(next)
  generation.value += 1
}

function switchMode(next: Mode) {
  if (next !== mode.value) rebuild(next)
}

async function validateAll() {
  try {
    await form.value.validate()
  } catch {
    // 校验失败会以 form.errors 抛出，这里只用于展示统计
  }
  results[mode.value].validateErrors = form.value.errors.length
}

async function removeFirst() {
  const arrayField = form.value.query('users').take() as ArrayField | undefined
  if (!arrayField) return
  lifecycle.mounts = 0
  arrayField.remove(0)
  await nextTick()
  // 字段迁移/重挂载排在下一个微任务，再等一拍取结果
  await nextTick()
  results[mode.value].remount = lifecycle.mounts
  results[mode.value].mismatched = countMismatchedLocalState()
}

function formatCount(value?: number) {
  return value === undefined ? '—' : String(value)
}
</script>

<template>
  <OptionsProvider>
    <FormProvider :key="generation" :form="form">
      <div class="dv-demo">
        <SchemaField :schema="schema" />
        <div class="dv-perf-toolbar">
          <button
            v-for="option in modeOptions"
            :key="option.value"
            type="button"
            class="dv-btn"
            :class="{ 'dv-btn--ghost': option.value !== mode }"
            @click="switchMode(option.value)"
          >
            {{ option.label }}
          </button>
          <span class="dv-perf-hint">
            {{ ROWS }} rows × {{ COLS }} columns · one select left empty every {{ EMPTY_EVERY }} rows
          </span>
        </div>
        <table class="dv-perf-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>recordKey</th>
              <th>index key</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Validation errors</td>
              <td>
                <strong>{{ formatCount(results.recordKey.validateErrors) }}</strong>
              </td>
              <td>{{ formatCount(results.index.validateErrors) }}</td>
            </tr>
            <tr>
              <td>Internal state misplaced (after deleting the first row)</td>
              <td>
                <strong>{{ formatCount(results.recordKey.mismatched) }}</strong>
              </td>
              <td>{{ formatCount(results.index.mismatched) }}</td>
            </tr>
            <tr>
              <td>Field rebindings (after deleting the first row)</td>
              <td>
                <strong>{{ formatCount(results.recordKey.remount) }}</strong>
              </td>
              <td>{{ formatCount(results.index.remount) }}</td>
            </tr>
          </tbody>
        </table>
        <div class="dv-actions">
          <button type="button" class="dv-btn" @click="validateAll">Validate all</button>
          <button type="button" class="dv-btn dv-btn--danger" @click="removeFirst">Delete first row</button>
          <button type="button" class="dv-btn dv-btn--ghost" @click="rebuild()">Reset</button>
        </div>
        <p class="dv-perf-note">
          One select is left empty every 3 rows. Click “Validate all”, then “Delete first row”: validation feedback
          belongs to field instances, so in both modes the 33 errors stay on the empty rows and never get misplaced. The
          internal-state input only owns component-local state: with index keys the component is reused by position, so
          its content stays where it was and no longer matches the new row's data; with recordKey the component moves
          with its data row, keeping internal state in sync. “Internal state misplaced” counts inputs whose content no
          longer matches the row they render; “Field rebindings” counts how many surviving fields are re-bound when the
          first row is removed.
        </p>
      </div>
    </FormProvider>
  </OptionsProvider>
</template>
