/* oxlint-disable typescript/no-explicit-any -- 对象字段公开泛型默认值（Value=Record<string, any> 与组件 props）需保持 any：未显式指定时允许任意对象值与组件 props，收窄会破坏公开 API */
import { reaction } from '@formvk/reactive'

import { cleanupObjectChildren } from '../shared/internals'
import type { FormPathPattern, IFieldProps, JSXComponent } from '../types'
import { Field } from './Field'
import type { Form } from './Form'

export class ObjectField<
  Value extends object = Record<string, any>,
  ComponentProps = any,
  DecoratorProps = any,
  IRecord extends object = any,
> extends Field<Value, ComponentProps, DecoratorProps, IRecord> {
  displayName = 'ObjectField'
  private additionalProperties: string[] = []
  constructor(
    address: FormPathPattern,
    props: IFieldProps<JSXComponent, JSXComponent, unknown, Value>,
    form: Form,
    designable?: boolean
  ) {
    super(address, props, form, designable)
    this.makeAutoCleanable()
  }

  protected makeAutoCleanable() {
    if (this.designable) return
    this.disposers.push(
      reaction(
        () => Object.keys(this.value || {}),
        newKeys => {
          const filterKeys = this.additionalProperties.filter(key => !newKeys.includes(key))
          cleanupObjectChildren(this, filterKeys)
        }
      )
    )
  }

  addProperty = (key: string, value: unknown) => {
    this.form.setValuesIn(this.path.concat(key), value)
    if (!this.additionalProperties.includes(key)) {
      this.additionalProperties.push(key)
    }
    return this.onInput(this.value)
  }

  removeProperty = (key: string) => {
    this.form.deleteValuesIn(this.path.concat(key))
    const index = this.additionalProperties.indexOf(key)
    if (index > -1) {
      this.additionalProperties.splice(index, 1)
    }
    return this.onInput(this.value)
  }

  existProperty = (key: string) => {
    return this.form.existValuesIn(this.path.concat(key))
  }
}
