import './style.less'
import { observer, RecursionField, useField, useFieldSchema, type ArrayField } from '@formvk/react'

export interface ArrayItemsProps {
  createItem?: () => unknown
  addText?: string
  removeText?: string
  moveUpText?: string
  moveDownText?: string
}

export const ArrayItems = observer<ArrayItemsProps>(props => {
  const {
    createItem = () => ({}),
    addText = '添加',
    removeText = '删除',
    moveUpText = '上移',
    moveDownText = '下移',
  } = props
  const field = useField<ArrayField>()
  const schema = useFieldSchema()
  const items = schema.items
  const editable = field.pattern === 'editable'
  return (
    <div data-formvk="react" data-slot="array">
      {(field.value ?? []).map((_: unknown, index: number) => {
        const item = Array.isArray(items) ? (items[index] ?? items.at(-1)) : items
        return (
          <div key={field.getRecordKey(index) ?? index} data-formvk="react" data-slot="row">
            {item && <RecursionField name={index} schema={item} />}
            {editable && (
              <>
                <button type="button" disabled={!index} onClick={() => field.move(index, index - 1)}>
                  {moveUpText}
                </button>
                <button
                  type="button"
                  disabled={index + 1 === field.value?.length}
                  onClick={() => field.move(index, index + 1)}
                >
                  {moveDownText}
                </button>
                <button type="button" onClick={() => field.remove(index)}>
                  {removeText}
                </button>
              </>
            )}
          </div>
        )
      })}
      {editable && (
        <button type="button" onClick={() => field.push(createItem())}>
          {addText}
        </button>
      )}
    </div>
  )
})
