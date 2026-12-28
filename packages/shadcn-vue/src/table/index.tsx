import './style.less'
import { defineComponent, type SetupContext } from 'vue'

import { Button } from '../button'

export interface TableColumn {
  key: string
  title: string
}

export interface TableAction<TRecord> {
  label: string
  danger?: boolean
  onClick: (record: TRecord) => void
}

export interface TablePagination {
  current: number
  pageSize: number
  total: number
}

export interface TableProps<TRecord> {
  columns: TableColumn[]
  records: TRecord[]
  actions?: TableAction<TRecord>[]
  pagination?: TablePagination
  empty?: string
  actionsTitle?: string
  prevText?: string
  nextText?: string
  createText?: string
  onPageChange?: (current: number) => void
  onCreate?: () => void
}

function toCellText(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : ''
}

export const Table = defineComponent(
  <TRecord,>(props: TableProps<TRecord>, { slots }: SetupContext) =>
    () => {
      const {
        columns,
        records,
        actions,
        pagination,
        empty = '暂无数据',
        actionsTitle = '操作',
        prevText = '上一页',
        nextText = '下一页',
        createText,
        onPageChange,
        onCreate,
      } = props
      const toolbar = slots.toolbar?.()
      const pageCount = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize)) : 1

      return (
        <div data-formvk="vue" data-slot="table">
          {toolbar ? (
            <div data-formvk="vue" data-slot="table-toolbar">
              {toolbar}
            </div>
          ) : null}

          <table data-formvk="vue" data-slot="table-table">
            <thead>
              <tr>
                {columns.map(column => (
                  <th key={column.key}>{column.title}</th>
                ))}
                {actions?.length ? <th>{actionsTitle}</th> : null}
              </tr>
            </thead>
            <tbody>
              {records.map((record, index) => {
                // 动态列按字典读取单元格；表格不依赖具体记录结构，读取边界统一收窄
                const row = record as Record<string, unknown>
                const id = row.id
                return (
                  <tr key={typeof id === 'string' || typeof id === 'number' ? String(id) : String(index)}>
                    {columns.map(column => (
                      <td key={column.key}>{toCellText(row[column.key])}</td>
                    ))}
                    {actions?.length ? (
                      <td data-formvk="vue" data-slot="table-actions">
                        {actions.map(action => (
                          <Button
                            key={action.label}
                            type="button"
                            variant={action.danger ? 'danger' : 'outline'}
                            onClick={() => action.onClick(record)}
                          >
                            {action.label}
                          </Button>
                        ))}
                      </td>
                    ) : null}
                  </tr>
                )
              })}
              {records.length === 0 ? (
                <tr>
                  <td data-formvk="vue" data-slot="table-empty" colspan={columns.length + (actions?.length ? 1 : 0)}>
                    {empty}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>

          {pagination || createText ? (
            <div data-formvk="vue" data-slot="table-footer">
              {pagination ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pagination.current <= 1}
                    onClick={() => onPageChange?.(pagination.current - 1)}
                  >
                    {prevText}
                  </Button>
                  <span>
                    {pagination.current} / {pageCount}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pagination.current >= pageCount}
                    onClick={() => onPageChange?.(pagination.current + 1)}
                  >
                    {nextText}
                  </Button>
                </>
              ) : null}
              {createText ? (
                <Button type="button" data-table-action="create" onClick={onCreate}>
                  {createText}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      )
    },
  {
    name: 'FormvkTable',
    props: [
      'columns',
      'records',
      'actions',
      'pagination',
      'empty',
      'actionsTitle',
      'prevText',
      'nextText',
      'createText',
      'onPageChange',
      'onCreate',
    ],
  }
)
