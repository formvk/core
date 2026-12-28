import './style.less'
import { RecursionField, useField, useFieldSchema, type ArrayField } from '@formvk/vue'
import { defineComponent, type PropType } from 'vue'

export interface ArrayItemsProps {
  createItem?: () => unknown
  addText?: string
  removeText?: string
  moveUpText?: string
  moveDownText?: string
}

export const ArrayItems = defineComponent({
  name: 'ArrayItems',
  inheritAttrs: false,
  props: {
    createItem: Function as PropType<() => unknown>,
    addText: { type: String, default: '添加' },
    removeText: { type: String, default: '删除' },
    moveUpText: { type: String, default: '上移' },
    moveDownText: { type: String, default: '下移' },
  },
  setup(props) {
    const source = useField<ArrayField>(),
      schema = useFieldSchema()
    const button = (text: string, fn: () => unknown, disabled = false) => (
      <button type="button" disabled={disabled} onClick={fn}>
        {text}
      </button>
    )
    return () => {
      const field = source.value,
        items = schema.value.items,
        editable = field.pattern === 'editable'
      return (
        <div data-formvk="vue" data-slot="array">
          {(field.value ?? []).map((_: unknown, index: number) => {
            const item = Array.isArray(items) ? (items[index] ?? items.at(-1)) : items
            return (
              <div key={field.getRecordKey(index) ?? index} data-formvk="vue" data-slot="row">
                {item && <RecursionField schema={item} name={index} />}
                {editable && [
                  button(props.moveUpText, () => field.move(index, index - 1), !index),
                  button(props.moveDownText, () => field.move(index, index + 1), index + 1 === field.value?.length),
                  button(props.removeText, () => field.remove(index)),
                ]}
              </div>
            )
          })}
          {editable && button(props.addText, () => field.push(props.createItem ? props.createItem() : {}))}
        </div>
      )
    }
  },
})
