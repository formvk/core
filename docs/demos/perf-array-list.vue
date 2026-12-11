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

// Row-level effects: count how often surviving fields are re-bound when a row is removed,
// measuring whether component/field pairs move together as a whole.
const lifecycle = { mounts: 0 }

const ROWS = 100
const COLS = 10
// The last column is a required select; leave one empty every 3 rows to spread validation errors
const SELECT_COL = COLS - 1
const EMPTY_EVERY = 3
const EMPTY_ROWS = Array.from({ length: ROWS }, (_, row) => row).filter(row => row % EMPTY_EVERY === 1).length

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
  // Dynamically assembled fields: every element is a schema creator, preserving f.Object value inference
  // and recordKey string narrowing
  const properties: Record<string, SchemaCreator> = {
    // recordKey must be a field declared in the items schema; hidden only affects rendering, not values
    id: f.Input({ hidden: true }),
  }
  const validator = [{ required: true, message: 'Required' }]
  for (let col = 0; col < COLS; col++) {
    properties[`field${col}`] =
      col === SELECT_COL
        ? f.Field({
            component: 'Select',
            // Reuse the existing FormItem decorator to show validation errors inside the card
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
      // Row-level effects: subscribe on mount and clean up on unmount.
      // Whether they re-fire after a row is removed is exactly what the two key modes differ on.
      onFieldMount('users.**', field => {
        if (isDataField(field)) lifecycle.mounts += 1
      })
    },
  })
}

const mode = ref<Mode>('recordKey')
const form = shallowRef(createDemoForm())
const schema = shallowRef<ISchema>(buildSchema('recordKey'))
// Change FormProvider's key when switching modes so the whole subtree remounts and starts from a clean form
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
    // Validation failures are thrown as form.errors; here they are only used for the metrics
  }
  results[mode.value].validateErrors = form.value.errors.length
}

async function removeFirst() {
  const arrayField = form.value.query('users').take() as ArrayField | undefined
  if (!arrayField) return
  lifecycle.mounts = 0
  arrayField.remove(0)
  await nextTick()
  // Field move/remount is scheduled in the next microtask, so wait one more tick before reading results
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
          belongs to field instances, so in both modes the {{ EMPTY_ROWS }} errors stay on the empty rows and never get
          misplaced. The internal-state input only owns component-local state: with index keys the component is reused
          by position, so its content stays where it was and no longer matches the new row's data; with recordKey the
          component moves with its data row, keeping internal state in sync. “Internal state misplaced” counts inputs
          whose content no longer matches the row they render; “Field rebindings” counts how many surviving fields are
          re-bound when the first row is removed.
        </p>
      </div>
    </FormProvider>
  </OptionsProvider>
</template>
