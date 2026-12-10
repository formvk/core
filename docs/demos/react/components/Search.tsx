import type { TableModel } from '@formvk/models'
import { createSchemaOptions, FormProvider, type ISchema, SchemaField, observer } from '@formvk/react'

import { ArrayItems, components, FormItem } from './index'

import './dr-search.css'

const { OptionsProvider } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { ArrayItems },
  defaultDecorator: 'FormItem',
})

export interface SearchProps {
  model: TableModel
  schema: ISchema
  searchText?: string
  resetText?: string
}

export const Search = observer(function Search({
  model,
  schema,
  searchText = '搜索',
  resetText = '重置',
}: SearchProps) {
  async function onReset() {
    await model.form.reset()
    await model.resetSearch()
  }

  return (
    <OptionsProvider>
      <span className="dr-search">
        <FormProvider form={model.form}>
          <SchemaField schema={schema} />
        </FormProvider>
        <button type="button" className="dr-search__btn" onClick={() => model.onSearch()}>
          {searchText}
        </button>
        <button type="button" className="dr-search__btn dr-search__btn--ghost" onClick={onReset}>
          {resetText}
        </button>
      </span>
    </OptionsProvider>
  )
})

Search.displayName = 'Search'
