import type { ReactNode } from 'react'

import './dr-table.css'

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
  toolbar?: ReactNode
  onPageChange?: (current: number) => void
  onCreate?: () => void
}

function toCellText(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : ''
}

export function Table<TRecord>({
  columns,
  records,
  actions,
  pagination,
  empty = '暂无数据',
  actionsTitle = '操作',
  prevText = '上一页',
  nextText = '下一页',
  createText,
  toolbar,
  onPageChange,
  onCreate,
}: TableProps<TRecord>) {
  const pageCount = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize)) : 1

  return (
    <div className="dr-table">
      {toolbar ? <div className="dr-table__toolbar">{toolbar}</div> : null}

      <table className="dr-table__table">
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
                  <td className="dr-table__actions">
                    {actions.map(action => (
                      <button
                        key={action.label}
                        type="button"
                        className={
                          action.danger ? 'dr-table__btn dr-table__btn--danger' : 'dr-table__btn dr-table__btn--ghost'
                        }
                        onClick={() => action.onClick(record)}
                      >
                        {action.label}
                      </button>
                    ))}
                  </td>
                ) : null}
              </tr>
            )
          })}
          {records.length === 0 ? (
            <tr>
              <td className="dr-table__empty" colSpan={columns.length + (actions?.length ? 1 : 0)}>
                {empty}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>

      {pagination || createText ? (
        <div className="dr-table__footer">
          {pagination ? (
            <>
              <button
                type="button"
                className="dr-table__btn dr-table__btn--ghost"
                disabled={pagination.current <= 1}
                onClick={() => onPageChange?.(pagination.current - 1)}
              >
                {prevText}
              </button>
              <span>
                {pagination.current} / {pageCount}
              </span>
              <button
                type="button"
                className="dr-table__btn dr-table__btn--ghost"
                disabled={pagination.current >= pageCount}
                onClick={() => onPageChange?.(pagination.current + 1)}
              >
                {nextText}
              </button>
            </>
          ) : null}
          {createText ? (
            <button type="button" className="dr-table__btn dr-table__create" onClick={onCreate}>
              {createText}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
