import type { IFieldFactoryProps, JSXComponent } from '@formvk/core'
import { each, FormPath, isFn, isStr, map } from '@formvk/shared'

import { compile, registerCompiler, shallowCompile, silent } from './compiler'
import { reducePatches, registerPatches } from './patches'
import { getSchemaValue, isFunctionKey, SchemaNestedMap } from './shared'
import { transformFieldProps } from './transformer'
import type {
  ISchema,
  ISchemaTransformerOptions,
  SchemaEnum,
  SchemaKey,
  SchemaProperties,
  SchemaReactions,
  SchemaTypes,
  Slot,
  StripExpression,
} from './types'

export class Schema implements ISchema {
  parent?: Schema
  root?: Schema
  name?: SchemaKey
  title?: ISchema['title']
  description?: ISchema['description']
  default?: ISchema['default']
  readOnly?: ISchema['readOnly']
  writeOnly?: ISchema['writeOnly']
  type?: SchemaTypes
  enum?: SchemaEnum
  const?: ISchema['const']
  multipleOf?: ISchema['multipleOf']
  exclusiveMaximum?: ISchema['exclusiveMaximum']
  maximum?: ISchema['maximum']
  exclusiveMinimum?: ISchema['exclusiveMinimum']
  minimum?: ISchema['minimum']
  maxLength?: ISchema['maxLength']
  minLength?: ISchema['minLength']
  pattern?: ISchema['pattern']
  maxItems?: ISchema['maxItems']
  minItems?: ISchema['minItems']
  uniqueItems?: ISchema['uniqueItems']
  maxProperties?: ISchema['maxProperties']
  minProperties?: ISchema['minProperties']
  required?: ISchema['required']
  format?: ISchema['format']
  $ref?: string
  $namespace?: string

  /** 嵌套 JSON Schema 描述 */
  definitions?: Record<string, Schema>
  properties?: Record<string, Schema>
  items?: Schema | Schema[]
  recordKey?: ISchema['recordKey']
  additionalItems?: Schema
  patternProperties?: Record<string, Schema>
  additionalProperties?: Schema

  /** 字段值 */
  value?: ISchema['value']
  /** 顺序描述 */
  index?: number
  /** 展示状态 */
  display?: ISchema['display']
  /** 校验器 */
  validator?: ISchema['validator']
  /** 装饰器 */
  decorator?: ISchema['decorator']
  /** 装饰器属性 */
  decoratorProps?: ISchema['decoratorProps']
  /** 组件 */
  component?: ISchema['component']
  /** 组件属性 */
  componentProps?: ISchema['componentProps']
  /** 组件响应器 */
  reactions?: SchemaReactions
  /** 内容 */
  content?: ISchema['content']
  data?: ISchema['data']
  visible?: boolean
  hidden?: boolean
  disabled?: boolean
  editable?: boolean
  readPretty?: boolean
  compileOmitted?: string[]
  slotNode?: Slot
  /** 渲染到父组件的具名插槽 */
  slot?: string;

  /** 第三方自定义扩展字段，使用 xKey 形式 */
  [key: `x${string}`]: ISchema[`x${string}`]

  _isJSONSchemaObject = true

  version = '2.0'

  constructor(json: ISchema, parent?: Schema) {
    if (parent) {
      this.parent = parent
      this.root = parent.root
    } else {
      this.root = this
    }
    return this.fromJSON(json) as this
  }

  /**
   * 读取节点上的配置值（`title`、`description`、`componentProps` 等）。
   *
   * `{{...}}` 表达式需要字段挂载后由内核编译，直接读取只会拿到原始表达式字符串，
   * 因此标量表达式返回 undefined；对象与数组会递归过滤表达式属性 / 元素，并兼容循环引用。
   * 返回类型通过 `StripExpression` 递归去掉表达式分支。
   */
  get = <K extends keyof ISchema>(key: K): StripExpression<ISchema[K]> => {
    // 索引到 ISchema 而非 this：ISchema 可被声明合并扩展（如 docs 的自定义字段演示），
    // 类实例本身不会同步声明这些扩展字段。
    return getSchemaValue((this as ISchema)[key]) as StripExpression<ISchema[K]>
  }

  addProperty = (key: SchemaKey, schema: ISchema) => {
    this.properties = this.properties || {}
    this.properties[key] = new Schema(schema, this)
    this.properties[key].name = key
    return this.properties[key]
  }

  removeProperty = (key: SchemaKey) => {
    const schema = this.properties?.[key]
    delete this.properties?.[key]
    return schema
  }

  setProperties = (properties: SchemaProperties) => {
    for (const key in properties) {
      this.addProperty(key, properties[key])
    }
    return this
  }

  addPatternProperty = (key: SchemaKey, schema: ISchema) => {
    if (!schema) return
    this.patternProperties = this.patternProperties || {}
    this.patternProperties[key] = new Schema(schema, this)
    this.patternProperties[key].name = key
    return this.patternProperties[key]
  }

  removePatternProperty = (key: SchemaKey) => {
    const schema = this.patternProperties?.[key]
    delete this.patternProperties?.[key]
    return schema
  }

  setPatternProperties = (properties: SchemaProperties) => {
    if (!properties) return this
    for (const key in properties) {
      this.addPatternProperty(key, properties[key])
    }
    return this
  }

  setAdditionalProperties = (properties: ISchema) => {
    if (!properties) return
    this.additionalProperties = new Schema(properties)
    return this.additionalProperties
  }

  setItems = (schema: ISchema | ISchema[]) => {
    if (!schema) return
    if (Array.isArray(schema)) {
      this.items = schema.map(item => new Schema(item, this))
    } else {
      this.items = new Schema(schema, this)
    }
    return this.items
  }

  setAdditionalItems = (items: ISchema) => {
    if (!items) return
    this.additionalItems = new Schema(items, this)
    return this.additionalItems
  }

  findDefinitions = (ref: string) => {
    if (!ref || !this.root || !isStr(ref)) return
    if (!ref.startsWith('#/')) return
    return FormPath.getIn(this.root, ref.substring(2).split('/'))
  }

  mapProperties = <T>(callback?: (schema: Schema, key: SchemaKey, index: number) => T): T[] => {
    return Schema.getOrderProperties(this).map(({ schema, key }, index) => {
      return callback?.(schema, key, index) as T
    })
  }

  mapPatternProperties = <T>(callback?: (schema: Schema, key: SchemaKey, index: number) => T): T[] => {
    return Schema.getOrderProperties(this, 'patternProperties').map(({ schema, key }, index) => {
      return callback?.(schema, key, index) as T
    })
  }

  reduceProperties = <P, R>(
    callback?: (buffer: P, schema: Schema, key: SchemaKey, index: number) => R,
    predicate?: P
  ): R => {
    let results: unknown = predicate
    Schema.getOrderProperties(this, 'properties').forEach(({ schema, key }, index) => {
      results = callback?.(results as P, schema, key, index)
    })
    return results as R
  }

  reducePatternProperties = <P, R>(
    callback?: (buffer: P, schema: Schema, key: SchemaKey, index: number) => R,
    predicate?: P
  ): R => {
    let results: unknown = predicate
    Schema.getOrderProperties(this, 'patternProperties').forEach(({ schema, key }, index) => {
      results = callback?.(results as P, schema, key, index)
    })
    return results as R
  }

  compile = (scope?: unknown) => {
    const schema = new Schema({}, this.parent)
    const target = schema as unknown as Record<string, unknown>
    each(this, (value, key) => {
      if (isFn(value) && !isFunctionKey(key)) return
      if (key === 'parent' || key === 'root') return
      if (!SchemaNestedMap[key]) {
        target[key] = value ? compile(value, scope) : value
      } else {
        target[key] = value ? shallowCompile(value, scope) : value
      }
    })
    return schema
  }

  fromJSON = (json: ISchema) => {
    if (!json) return this
    if (Schema.isSchemaInstance(json)) return json
    each(reducePatches(json), (value: unknown, key: string) => {
      if (isFn(value) && !isFunctionKey(key)) return
      if (key === 'properties') {
        this.setProperties(value as SchemaProperties)
      } else if (key === 'patternProperties') {
        this.setPatternProperties(value as SchemaProperties)
      } else if (key === 'additionalProperties') {
        this.setAdditionalProperties(value as ISchema)
      } else if (key === 'items') {
        this.setItems(value as ISchema | ISchema[])
      } else if (key === 'additionalItems') {
        this.setAdditionalItems(value as ISchema)
      } else if (key === '$ref') {
        this.fromJSON(this.findDefinitions(value as string))
      } else {
        ;(this as unknown as Record<string, unknown>)[key] = value
      }
    })
    return this
  }

  toJSON = (recursion = true): ISchema => {
    const results: Record<string, unknown> = {}
    each(this, (value: unknown, key: string) => {
      if ((isFn(value) && !isFunctionKey(key)) || key === 'parent' || key === 'root') return
      if (key === 'properties' || key === 'patternProperties') {
        if (!recursion) return
        results[key] = map(value as Record<string, Schema>, (item: Schema) => item?.toJSON?.())
      } else if (key === 'additionalProperties' || key === 'additionalItems') {
        if (!recursion) return
        results[key] = (value as Schema)?.toJSON?.()
      } else if (key === 'items') {
        if (!recursion) return
        if (Array.isArray(value)) {
          results[key] = value.map((item: Schema) => item?.toJSON?.())
        } else {
          results[key] = (value as Schema)?.toJSON?.()
        }
      } else {
        results[key] = value
      }
    })
    return results as ISchema
  }

  toFieldProps = (options?: ISchemaTransformerOptions): IFieldFactoryProps<JSXComponent, JSXComponent> => {
    return transformFieldProps(this, options)
  }

  static getOrderProperties = (schema: ISchema = {}, propertiesName: keyof ISchema = 'properties') => {
    const orderProperties: Array<{ schema: Schema; key: string }> = []
    const unorderProperties: Array<{ schema: Schema; key: string }> = []
    const properties = schema[propertiesName] as Record<string, Schema> | undefined
    for (const key in properties) {
      const item = properties[key]
      const index = item?.['index']
      if (index !== undefined && !Number.isNaN(Number(index))) {
        orderProperties[Number(index)] = { schema: item, key }
      } else {
        unorderProperties.push({ schema: item, key })
      }
    }
    return orderProperties.concat(unorderProperties).filter(item => !!item)
  }

  static compile = (expression: unknown, scope?: unknown) => {
    return compile(expression, scope)
  }

  static shallowCompile = (expression: unknown, scope?: unknown) => {
    return shallowCompile(expression, scope)
  }

  static isSchemaInstance = (value: unknown): value is Schema => {
    return value instanceof Schema
  }

  static registerCompiler = registerCompiler

  static registerPatches = registerPatches

  static silent = silent
}
