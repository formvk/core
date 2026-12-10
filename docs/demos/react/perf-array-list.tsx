import {
  createForm,
  createSchema,
  createSchemaOptions,
  FormProvider,
  SchemaField,
  isDataField,
  onFieldMount,
  observer,
  type ArrayField,
  type ISchema,
  type SchemaCreator,
} from '@formvk/react'
import { useEffect, useRef, useState } from 'react'

import { PerfRows, FormItem, components } from './components'
import { countMismatchedLocalState } from './components/localStateStats'

type Mode = 'index' | 'recordKey'
type Metric = 'validateErrors' | 'mismatched' | 'remount'

// Row-level effects: count how often surviving fields are re-bound when a row is removed,
// which shows whether component/field pairs move together as a whole.
interface DemoRun {
  seed: number
  mounts: number
}

const ROWS = 100
const COLS = 10
// The last column is a required select; leave it empty every 3 rows to spread validation errors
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

function createRun(): DemoRun {
  return { seed: 0, mounts: 0 }
}

function buildValues(run: DemoRun) {
  return {
    users: Array.from({ length: ROWS }, (_, row) => {
      const item: Record<string, unknown> = { id: `user-${++run.seed}` }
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
  // Dynamically assembled property map: every entry is a schema creator so f.Object keeps
  // value inference and the recordKey string narrowing
  const properties: Record<string, SchemaCreator> = {
    // recordKey must be declared in the items schema; hidden only affects rendering, not values
    id: f.Input({ hidden: true }),
  }
  const validator = [{ required: true, message: 'Required' }]
  for (let col = 0; col < COLS; col++) {
    properties[`field${col}`] =
      col === SELECT_COL
        ? f.Field({
            component: 'Select',
            // Reuse the existing FormItem decorator to render validation errors inside the card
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

function createDemoForm(run: DemoRun) {
  return createForm({
    values: buildValues(run),
    effects() {
      // Row-level effects: subscribe on mount, clean up on unmount. Whether removal
      // retriggers them is exactly the difference between the two key modes
      onFieldMount('users.**', field => {
        if (isDataField(field)) run.mounts += 1
      })
    },
  })
}

function formatCount(value?: number) {
  return value === undefined ? '—' : String(value)
}

export default observer(function ValidationAlignmentDemo() {
  // The mutable run state lives inside the component so remounting the demo starts from zero
  const [run] = useState(createRun)
  const [mode, setMode] = useState<Mode>('recordKey')
  const [form, setForm] = useState(() => createDemoForm(run))
  const [schema, setSchema] = useState<ISchema>(() => buildSchema('recordKey'))
  // Switching modes gives FormProvider a new key so the whole subtree remounts with a clean form
  const [generation, setGeneration] = useState(0)
  const [results, setResults] = useState<Record<Mode, Partial<Record<Metric, number>>>>({
    index: {},
    recordKey: {},
  })
  // Field migration/remount happens during render and passive effects; use a sequence number
  // so the parent effect reads the result after the children
  const [removeSeq, setRemoveSeq] = useState(0)
  const lastModeRef = useRef<Mode>('recordKey')

  function record(metric: Metric, value: number, target: Mode = mode) {
    setResults(prev => ({ ...prev, [target]: { ...prev[target], [metric]: value } }))
  }

  useEffect(() => {
    if (!removeSeq) return
    const target = lastModeRef.current
    setResults(prev => ({
      ...prev,
      [target]: {
        ...prev[target],
        remount: run.mounts,
        mismatched: countMismatchedLocalState(),
      },
    }))
  }, [removeSeq, run])

  function rebuild(next: Mode = mode) {
    setMode(next)
    setForm(createDemoForm(run))
    setSchema(buildSchema(next))
    setGeneration(value => value + 1)
  }

  function switchMode(next: Mode) {
    if (next !== mode) rebuild(next)
  }

  async function validateAll() {
    const target = mode
    try {
      await form.validate()
    } catch {
      // A failed validation rejects with form.errors; only used for the stats here
    }
    record('validateErrors', form.errors.length, target)
  }

  function removeFirst() {
    // Query inside the event handler: querying during render tracks form.fields, and fields
    // created by children while switching modes would setState-in-render
    const arrayField = form.query('users').take() as ArrayField | undefined
    if (!arrayField) return
    lastModeRef.current = mode
    run.mounts = 0
    void arrayField.remove(0)
    setRemoveSeq(value => value + 1)
  }

  return (
    <OptionsProvider>
      <FormProvider key={generation} form={form}>
        <div className="dr-demo">
          <SchemaField schema={schema} />
          <div className="dr-perf-toolbar">
            {modeOptions.map(option => (
              <button
                key={option.value}
                type="button"
                className={`dr-btn${option.value !== mode ? ' dr-btn--ghost' : ''}`}
                onClick={() => switchMode(option.value)}
              >
                {option.label}
              </button>
            ))}
            <span className="dr-perf-hint">
              {ROWS} rows × {COLS} columns · one select left empty every {EMPTY_EVERY} rows
            </span>
          </div>
          <table className="dr-perf-table">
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
                  <strong>{formatCount(results.recordKey.validateErrors)}</strong>
                </td>
                <td>{formatCount(results.index.validateErrors)}</td>
              </tr>
              <tr>
                <td>Internal state misplaced (after deleting the first row)</td>
                <td>
                  <strong>{formatCount(results.recordKey.mismatched)}</strong>
                </td>
                <td>{formatCount(results.index.mismatched)}</td>
              </tr>
              <tr>
                <td>Field rebindings (after deleting the first row)</td>
                <td>
                  <strong>{formatCount(results.recordKey.remount)}</strong>
                </td>
                <td>{formatCount(results.index.remount)}</td>
              </tr>
            </tbody>
          </table>
          <div className="dr-actions">
            <button type="button" className="dr-btn" onClick={validateAll}>
              Validate all
            </button>
            <button type="button" className="dr-btn dr-btn--danger" onClick={removeFirst}>
              Delete first row
            </button>
            <button type="button" className="dr-btn dr-btn--ghost" onClick={() => rebuild()}>
              Reset
            </button>
          </div>
          <p className="dr-perf-note">
            One select is left empty every {EMPTY_EVERY} rows. Click “Validate all”, then “Delete first row”: validation
            feedback belongs to field instances, so in both modes the {EMPTY_ROWS} errors stay on the empty rows and
            never get misplaced. The internal-state input only owns component-local state: with index keys the component
            is reused by position, so its content stays where it was and no longer matches the new row's data; with
            recordKey the component moves with its data row, keeping internal state in sync. “Internal state misplaced”
            counts inputs whose content no longer matches the row they render; “Field rebindings” counts how many
            surviving fields are re-bound when the first row is removed.
          </p>
        </div>
      </FormProvider>
    </OptionsProvider>
  )
})
