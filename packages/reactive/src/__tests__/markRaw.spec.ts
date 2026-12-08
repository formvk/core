import { reactive } from '@vue/reactivity'

import { markRaw } from '../markRaw'
import { observable } from '../observable'

test('markRaw() 标记对象后 reactive / observable 不再代理，且保持原始引用', () => {
  const raw = { count: 1 }
  const marked = markRaw(raw)

  expect(marked).toBe(raw)
  expect(reactive(marked)).toBe(raw)
  expect(observable({ marked }).marked).toBe(raw)
})

test('markRaw() 非对象入参原样返回', () => {
  expect(markRaw(1)).toBe(1)
  expect(markRaw('x')).toBe('x')
  expect(markRaw(null)).toBeNull()
  expect(markRaw(undefined)).toBeUndefined()
})

test('@markRaw 装饰类：实例与子类实例都不被 reactive / observable 代理', () => {
  @markRaw
  class Model {
    config = { count: 1 }
  }
  class SubModel extends Model {}

  const model = new Model()
  const subModel = new SubModel()

  expect(reactive(model)).toBe(model)
  expect(reactive(subModel)).toBe(subModel)
  expect(observable({ model }).model).toBe(model)
})

test('@markRaw 装饰普通字段：初始值保持原始引用，不被 reactive 代理', () => {
  const initial = { count: 1 }

  class Model {
    @markRaw config = initial
  }
  const model = new Model()

  expect(model.config).toBe(initial)
  expect(reactive({ config: model.config }).config).toBe(initial)
})

test('@markRaw 装饰 accessor 字段：初始值与重新赋值都保持原始引用', () => {
  const initial = { count: 1 }

  class Model {
    @markRaw accessor config = initial
  }
  const model = new Model()

  expect(model.config).toBe(initial)
  expect(reactive({ config: model.config }).config).toBe(initial)

  const next = { count: 2 }
  model.config = next
  expect(model.config).toBe(next)
  expect(reactive({ config: model.config }).config).toBe(next)
})

test('@markRaw 装饰基础类型与 null 时原样保留', () => {
  class Model {
    @markRaw accessor num = 1
    @markRaw flag = true
    @markRaw accessor nil: object | null = null
  }
  const model = new Model()

  expect(model.num).toBe(1)
  expect(model.flag).toBe(true)
  expect(model.nil).toBeNull()

  model.num = 2
  expect(model.num).toBe(2)
})

test('@markRaw 装饰方法与取值器时原样透传', () => {
  // 类型声明只覆盖 field/accessor，运行时对其他 kind 透传，故按既有约定转 any 验证运行时行为
  const markRawDecorator = markRaw as unknown as (value: unknown, context: { kind: string }) => void

  class Store {
    @markRawDecorator
    ping() {
      return 1
    }

    @markRawDecorator
    get label() {
      return 'markRaw'
    }
  }

  const store = new Store()
  expect(store.ping()).toBe(1)
  expect(store.label).toBe('markRaw')
})
