import './style.less'
import { FormProvider, SchemaField } from '@formvk/vue'
import { defineComponent } from 'vue'

import { Button } from '../button'
import type { SearchProps } from '../model-types'

export type { SearchProps }

export const Search = defineComponent(
  (props: SearchProps) => () => {
    const { model, schema, searchText = '搜索', resetText = '重置' } = props
    async function onReset() {
      await model.form.reset()
      await model.resetSearch()
    }

    return (
      <div data-formvk="vue" data-slot="search">
        <FormProvider form={model.form}>
          <SchemaField schema={schema} />
        </FormProvider>
        <Button type="button" onClick={() => void model.onSearch().catch(() => {})}>
          {searchText}
        </Button>
        <Button type="button" variant="outline" onClick={onReset}>
          {resetText}
        </Button>
      </div>
    )
  },
  { name: 'FormvkSearch', props: ['model', 'schema', 'searchText', 'resetText'] }
)
