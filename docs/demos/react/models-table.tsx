import { TableModel } from '@formvk/models'
import { createSchema, createSchemaOptions, observer } from '@formvk/react'
import { useEffect, useState } from 'react'

import { ArrayItems, components, FormItem } from './components'
import { Popup } from './components/Popup'
import { Search } from './components/Search'
import { Table } from './components/Table'

interface UserRecord {
  id: number
  name: string
  role: string
}

const columns = [
  { key: 'id', title: 'ID' },
  { key: 'name', title: 'Name' },
  { key: 'role', title: 'Role' },
]

const { fragment: f } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { ArrayItems },
  defaultDecorator: 'FormItem',
})

const searchSchema = createSchema({
  keyword: f.Input({
    title: 'Keyword',
    componentProps: { placeholder: 'Search by name' },
  }),
})

// The popup form shares one schema: PopupModel rebuilds form on every open,
// while the schema stays stable
const userSchema = createSchema({
  name: f.Input({
    title: 'Name',
    required: true,
    validator: [{ required: true, message: 'Name is required' }],
    componentProps: { placeholder: 'Alice' },
  }),
  role: f.Select({
    title: 'Role',
    required: true,
    validator: [{ required: true, message: 'Role is required' }],
    componentProps: {
      placeholder: 'Select a role',
      options: [
        { label: 'Developer', value: 'developer' },
        { label: 'Designer', value: 'designer' },
        { label: 'Product Manager', value: 'pm' },
      ],
    },
  }),
})

function createTable() {
  // Seed data lives in the component closure, so remounting the demo starts from the same state
  let users: UserRecord[] = [
    { id: 1, name: 'Alice', role: 'developer' },
    { id: 2, name: 'Bob', role: 'designer' },
    { id: 3, name: 'Carol', role: 'pm' },
    { id: 4, name: 'Dave', role: 'developer' },
    { id: 5, name: 'Eve', role: 'designer' },
  ]
  let nextId = 6

  return new TableModel<UserRecord, {}, { keyword?: string }>({
    pagination: { current: 1, pageSize: 3 },
    searchOptions: { values: { keyword: '' } },
    search: async (values, pagination) => {
      const keyword = values.keyword?.toLowerCase() ?? ''
      const filtered = users.filter(user => user.name.toLowerCase().includes(keyword))
      const start = (pagination.current - 1) * pagination.pageSize
      return {
        records: filtered.slice(start, start + pagination.pageSize),
        pagination: { ...pagination, total: filtered.length },
      }
    },
    add: async values => {
      users.unshift({ id: nextId++, name: values.name ?? '', role: values.role ?? 'developer' })
      return true
    },
    edit: async values => {
      const user = users.find(item => item.id === values.id)
      if (user) {
        Object.assign(user, values)
      }
      return true
    },
    remove: async record => {
      users = users.filter(user => user.id !== record.id)
      return true
    },
  })
}

export default observer(function ModelsTableDemo() {
  // The model owns form, pagination and popups; the component only renders it
  const [table] = useState(createTable)

  useEffect(() => {
    table.onMount()
  }, [table])

  const actions = [
    { label: 'Edit', onClick: (record: UserRecord) => table.editPopup.open(record) },
    { label: 'Delete', danger: true, onClick: (record: UserRecord) => table.onRemove(record) },
  ]

  return (
    <div className="dr-demo">
      <Table
        columns={columns}
        records={table.records}
        actions={actions}
        pagination={table.pagination}
        empty="No data"
        actionsTitle="Actions"
        prevText="Previous"
        nextText="Next"
        createText="New"
        onCreate={() => table.addPopup.open()}
        onPageChange={current => table.onSearch({ ...table.pagination, current })}
        toolbar={<Search model={table} schema={searchSchema} searchText="Search" resetText="Reset" />}
      />

      <Popup model={table.addPopup} schema={userSchema} title="New user" okText="Save" cancelText="Cancel" />

      <Popup model={table.editPopup} schema={userSchema} title="Edit user" okText="Save" cancelText="Cancel" />
    </div>
  )
})
