import { RecursionField, useField, useFieldSchema, observer, type ArrayField } from '@formvk/react'

import { RowMemo } from './RowMemo'

import './dr-perf-rows.css'

export interface PerfRowsProps {
  memoLabel?: string
}

export const PerfRows = observer((props: PerfRowsProps) => {
  const field = useField<ArrayField>()
  const schema = useFieldSchema()

  const items = Array.isArray(field?.value) ? field.value : []
  const itemSchema = schema?.items

  // 支持 JSON Schema 元组 items：按下标取 schema，越界时回退最后一项
  function getItemSchema(index: number) {
    if (Array.isArray(itemSchema)) return itemSchema[index] ?? itemSchema[itemSchema.length - 1]
    return itemSchema
  }

  return (
    <div className="dr-perf-array">
      {items.map((item, index) => {
        const currentSchema = getItemSchema(index)
        return (
          // 优先使用 recordKey 生成的稳定键；未配置 recordKey 时退回下标
          <div key={field?.getRecordKey(index) ?? index} className="dr-perf-array__row">
            {/* 位置与数据 id 一起显示：删除首行后可以直观看出内部状态挂在哪份数据上 */}
            <span className="dr-perf-array__index">
              #{index} · {String(item?.id ?? '')}
            </span>
            {/* 纯内部状态控件，不写回表单；用来观察组件实例是否随数据行移动 */}
            <RowMemo seed={String(item?.id ?? '')} label={props.memoLabel} />
            {currentSchema ? <RecursionField schema={currentSchema} name={index} /> : null}
          </div>
        )
      })}
    </div>
  )
})

PerfRows.displayName = 'PerfRows'
