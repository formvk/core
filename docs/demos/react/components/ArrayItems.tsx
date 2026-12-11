import { RecursionField, useField, useFieldSchema, observer, type ArrayField } from '@formvk/react'

import './dr-array-items.css'

export interface ArrayItemsProps {
  addText?: string
  removeText?: string
  /** 新增数组项；配合 schema 的 recordKey 生成稳定键 */
  createItem?: () => unknown
}

export const ArrayItems = observer((props: ArrayItemsProps) => {
  const field = useField<ArrayField>()
  const schema = useFieldSchema()

  const value = field?.value as unknown[] | undefined
  const items = Array.isArray(value) ? value : []
  const itemSchema = schema?.items

  // 支持 JSON Schema 元组 items：按下标取 schema，越界时回退最后一项
  function getItemSchema(index: number) {
    if (Array.isArray(itemSchema)) return itemSchema[index] ?? itemSchema[itemSchema.length - 1]
    return itemSchema
  }

  function add() {
    void field?.push(props.createItem ? props.createItem() : {})
  }

  function remove(index: number) {
    void field?.remove(index)
  }

  return (
    <div className="dr-array">
      {items.map((_item, index) => {
        const currentSchema = getItemSchema(index)
        return (
          // 优先使用 recordKey 生成的稳定键，删除/重排时保留行组件实例
          <div key={field?.getRecordKey(index) ?? index} className="dr-array__item">
            <div className="dr-array__header">
              <span>#{index + 1}</span>
              <button type="button" className="dr-btn dr-btn--danger" onClick={() => remove(index)}>
                {props.removeText ?? '删除'}
              </button>
            </div>
            {currentSchema ? <RecursionField schema={currentSchema} name={index} /> : null}
          </div>
        )
      })}
      <div>
        <button type="button" className="dr-btn dr-btn--ghost" onClick={add}>
          {props.addText ?? '添加一项'}
        </button>
      </div>
    </div>
  )
})

ArrayItems.displayName = 'ArrayItems'
