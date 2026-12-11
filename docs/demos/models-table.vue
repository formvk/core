<script setup lang="ts">
import { TableModel } from '@formvk/models'
import { createSchema, createSchemaOptions } from '@formvk/vue'
import { onMounted } from 'vue'

import { ArrayItems, components, FormItem } from './components'
import Popup from './components/Popup.vue'
import Search from './components/Search.vue'
import Table from './components/Table.vue'

interface UserRecord {
  id: number
  name: string
  role: string
}

let users: UserRecord[] = [
  { id: 1, name: 'Alice', role: 'developer' },
  { id: 2, name: 'Bob', role: 'designer' },
  { id: 3, name: 'Carol', role: 'pm' },
  { id: 4, name: 'Dave', role: 'developer' },
  { id: 5, name: 'Eve', role: 'designer' },
]
let nextId = 6

const table = new TableModel<UserRecord, {}, { keyword?: string }>({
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

// The popup form and the table share one schema: PopupModel rebuilds the form on every open while the schema stays stable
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

const actions = [
  { label: 'Edit', onClick: (record: UserRecord) => table.editPopup.open(record) },
  { label: 'Delete', danger: true, onClick: (record: UserRecord) => table.onRemove(record) },
]

function onPageChange(current: number) {
  table.onSearch({ ...table.pagination, current })
}

onMounted(() => table.onMount())
</script>

<template>
  <div class="dv-demo">
    <Table
      :columns="columns"
      :records="table.records"
      :actions="actions"
      :pagination="table.pagination"
      empty="No data"
      actions-title="Actions"
      prev-text="Previous"
      next-text="Next"
      create-text="New"
      @create="table.addPopup.open()"
      @page-change="onPageChange"
    >
      <template #toolbar>
        <Search :model="table" :schema="searchSchema" search-text="Search" reset-text="Reset" />
      </template>
    </Table>

    <Popup :model="table.addPopup" :schema="userSchema" title="New user" ok-text="Save" cancel-text="Cancel" />

    <Popup :model="table.editPopup" :schema="userSchema" title="Edit user" ok-text="Save" cancel-text="Cancel" />
  </div>
</template>
