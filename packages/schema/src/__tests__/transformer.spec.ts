import type { Field, IFieldFactoryProps, JSXComponent } from '@formvk/core'
import { createForm } from '@formvk/core'
import { isReactive } from '@formvk/reactive'

import { Schema } from '../schema'
import type { ISchema, ISchemaTransformerOptions } from '../types'

function attach<T extends { onMount: () => void }>(target: T | undefined): T {
  target?.onMount()
  return target as T
}

function getFormAndFields(
  field1SchemaProps: Omit<ISchema, 'name'> = {},
  field2SchemaProps: Omit<ISchema, 'name'> = {},
  options: ISchemaTransformerOptions = {}
) {
  const filed1Schema: IFieldFactoryProps<JSXComponent, JSXComponent> = new Schema({
    name: 'field1',
    ...field1SchemaProps,
  } as unknown as ISchema).toFieldProps(options)

  const filed2Schema: IFieldFactoryProps<JSXComponent, JSXComponent> = new Schema({
    name: 'field2',
    ...field2SchemaProps,
  } as unknown as ISchema).toFieldProps(options)

  const form = createForm()
  const field1 = form.createField(filed1Schema)!
  const field2 = form.createField(filed2Schema)!

  return {
    form,
    field1,
    field2,
  }
}

test('baseReaction', () => {
  const { field1, field2 } = getFormAndFields(
    {
      title: 'field1Title',
    },
    {
      title: 'field2Title',
    }
  )

  expect(field1.title).toBe('field1Title')
  expect(field2.title).toBe('field2Title')
})

test('baseReaction with scopes', () => {
  const scopeTitle = 'fieldTitle'
  const scopeDescription = 'fieldDescription'

  const { field1, field2 } = getFormAndFields(
    {
      title: '{{scopeTitle}}',
    },
    {
      description: '{{scopeDescription}}',
    },
    {
      scope: {
        scopeTitle,
        scopeDescription,
      },
    }
  )

  expect(field1.title).toBe(scopeTitle)
  expect(field2.description).toBe(scopeDescription)
})

test('baseReaction maps camelCase extension keys to field state', () => {
  const { field1 } = getFormAndFields({
    component: 'Input',
    componentProps: { placeholder: 'hello' },
    decorator: 'FormItem',
    decoratorProps: { labelCol: 3 },
    display: 'visible',
    pattern: 'readPretty',
    data: { hello: 'world' },
    content: 'content',
  })

  expect(field1.componentType).toBe('Input')
  expect(field1.componentProps).toEqual({ placeholder: 'hello' })
  expect(field1.decoratorType).toBe('FormItem')
  expect(field1.decoratorProps).toEqual({ labelCol: 3 })
  expect(field1.display).toBe('visible')
  expect(field1.pattern).toBe('readPretty')
  expect(field1.readPretty).toBe(true)
  expect(field1.data).toEqual({ hello: 'world' })
  expect(field1.content).toBe('content')
})

test('standard readOnly maps to field readOnly', () => {
  const { field1 } = getFormAndFields({
    readOnly: true,
  })
  expect(field1.readOnly).toBe(true)
})

test('baseReaction compiles expressions in componentProps / decoratorProps / validator keys', () => {
  const { field1 } = getFormAndFields(
    {
      component: 'Input',
      componentProps: {
        placeholder: '{{placeholder}}',
        nested: { deep: '{{deepValue}}' },
      },
      decorator: 'FormItem',
      decoratorProps: { label: '{{label}}' },
      maxLength: '{{maxLength}}',
    },
    {},
    {
      scope: {
        placeholder: '请输入',
        deepValue: 'deep',
        label: '姓名',
        maxLength: 6,
      },
    }
  )

  expect(field1.componentProps).toEqual({
    placeholder: '请输入',
    nested: { deep: 'deep' },
  })
  expect(field1.decoratorProps).toEqual({ label: '姓名' })
  expect(field1.validator).toContainEqual({ maxLength: 6 })
})

test('baseReaction keeps componentProps keys containing path syntax characters', () => {
  const onChange = () => {}
  const { field1 } = getFormAndFields({
    component: 'Input',
    componentProps: {
      // ':' 是路径语法字符，写入字段状态时不能被截断成 onUpdate
      'onUpdate:modelValue': onChange,
    },
  })

  expect(field1.componentProps['onUpdate:modelValue']).toBe(onChange)
  expect(field1.componentProps).not.toHaveProperty('onUpdate')
})

test('baseReaction maps index to field order', () => {
  const schema = new Schema({
    type: 'object',
    properties: {
      aa: {
        name: 'aa',
        index: 1,
      },
      bb: {
        name: 'bb',
        index: 0,
      },
    },
  })
  expect(schema.mapProperties((_schema, key) => key)).toEqual(['bb', 'aa'])
})

test('userReactions with target(state)', () => {
  const field2Title = 'field2Title'
  const { field2 } = getFormAndFields({
    reactions: {
      target: 'field2',
      fulfill: {
        state: {
          title: field2Title,
        },
      },
    },
  })

  expect(field2.title).toBe(field2Title)
})

test('userReactions with target(schema)', () => {
  const field2Data = 'fieldData'
  const { field2 } = getFormAndFields({
    reactions: {
      target: 'field2',
      fulfill: {
        schema: {
          data: field2Data,
        },
      },
    },
  })

  expect(field2.data).toBe(field2Data)
})

test('userReactions with target(runner)', () => {
  const mockFn = vi.fn()
  const field2Title = 'field2Title'
  const { field2 } = getFormAndFields(
    {
      reactions: {
        target: 'field2',
        fulfill: {
          run: `$target.title='${field2Title}';fn()`,
        },
      },
    },
    {},
    {
      scope: {
        fn: mockFn,
      },
    }
  )

  expect(mockFn).toHaveBeenCalledTimes(1)
  expect(field2.title).toBe(field2Title)
})

test('userReactions without target(state)', () => {
  const field1Title = 'field1Title'
  const { field1 } = getFormAndFields({
    reactions: {
      fulfill: {
        state: {
          title: field1Title,
        },
      },
    },
  })

  expect(field1.title).toBe(field1Title)
})

test('userReactions without target(state) keeps keys containing path syntax characters', () => {
  const onChange = () => {}
  const { field1 } = getFormAndFields({
    reactions: {
      fulfill: {
        state: {
          componentProps: {
            'onUpdate:modelValue': onChange,
          },
        },
      },
    },
  })

  expect(field1.componentProps['onUpdate:modelValue']).toBe(onChange)
  expect(field1.componentProps).not.toHaveProperty('onUpdate')
})

test('userReactions without target(schema)', () => {
  const field1Data = 'fieldData'
  const { field1 } = getFormAndFields({
    reactions: {
      fulfill: {
        schema: {
          data: field1Data,
        },
      },
    },
  })

  expect(field1.data).toBe(field1Data)
})

test('userReactions without target(runner)', () => {
  const mockFn = vi.fn()
  const { field1 } = getFormAndFields(
    {
      reactions: {
        fulfill: {
          run: `$self.__target__=$target;fn()`,
        },
      },
    },
    {},
    {
      scope: {
        fn: mockFn,
      },
    }
  )

  expect(mockFn).toHaveBeenCalledTimes(1)
  expect((field1 as unknown as { __target__?: unknown }).__target__).toBe(null)
})

test('userReactions with condition', () => {
  const mockFn = vi.fn()
  const { field1 } = getFormAndFields(
    {
      value: true,
      reactions: {
        when: '$self.value===true',
        fulfill: {
          run: 'mockFn($self.value)',
        },
        otherwise: {
          run: 'mockFn($self.value)',
        },
      },
    },
    {},
    {
      scope: {
        mockFn,
      },
    }
  )

  expect(mockFn).toHaveBeenNthCalledWith(1, true)

  field1.value = false

  expect(mockFn).toHaveBeenNthCalledWith(2, false)
})

test('userReactions with condition(wrong type)', () => {
  const field1Value = 'field1Value'
  const mockFn = vi.fn()
  getFormAndFields(
    {
      value: field1Value,
      reactions: {
        dependencies: 'value' as unknown as string[],
        fulfill: {
          run: 'mockFn($deps, $dependencies)',
        },
      },
    },
    {},
    {
      scope: {
        mockFn,
      },
    }
  )

  expect(mockFn).toHaveBeenNthCalledWith(1, [], [])
})

test('userReactions with condition(array)', () => {
  const field1Value = 'field1Value'
  const field2Value = 'field2Value'
  const field1Title = 'field1Title'
  const field1Description = 'field1Description'
  const mockFn = vi.fn()

  getFormAndFields(
    {
      title: field1Title,
      description: field1Description,
      value: field1Value,
    },
    {
      value: field2Value,
      reactions: {
        dependencies: [
          'field2',
          {
            name: 1 as unknown as string,
            source: 'field1',
          },
          {
            name: '2',
            source: 'field1#title',
          },
          {
            name: '3',
            source: 'field1',
            property: 'description',
          },
        ],
        fulfill: {
          run: `mockFn($deps)`,
        },
      },
    },
    {
      scope: {
        mockFn,
      },
    }
  )

  expect(mockFn).toHaveBeenNthCalledWith(1, [field2Value, field1Value, field1Title, field1Description])
})

test('userReactions with condition(object)', () => {
  const field2Value = 'field2Value'
  const field1Title = 'field1Title'
  const mockFn = vi.fn()

  getFormAndFields(
    {
      title: field1Title,
    },
    {
      value: field2Value,
      reactions: {
        dependencies: {
          key1: 'field1#title',
          key2: 'field2',
        },
        fulfill: {
          run: `mockFn($deps)`,
        },
      },
    },
    {
      scope: {
        mockFn,
      },
    }
  )

  expect(mockFn).toHaveBeenNthCalledWith(1, {
    key1: field1Title,
    key2: field2Value,
  })
})

test('userReactions with user-defined effects', () => {
  const field2Value = 'field2Value'
  const field1Title = 'field1Title'
  const mockFn = vi.fn()

  const { field2 } = getFormAndFields(
    {
      title: field1Title,
      reactions: {
        target: 'field2',
        fulfill: {
          run: `mockFn($target.value)`,
        },
        effects: ['onFieldInit'],
      },
    },
    {
      value: field2Value,
    },
    {
      scope: {
        mockFn,
      },
    }
  )

  expect(mockFn).toHaveBeenCalledTimes(1)
  expect(mockFn).toHaveBeenNthCalledWith(1, field2Value)

  field2.value = field1Title
  expect(mockFn).toHaveBeenCalledTimes(1)
})

test('userReactions with effects 在同一 schema 被多个字段复用时都会注册', () => {
  const mockFn = vi.fn()
  const schema = new Schema({
    type: 'string',
    reactions: {
      fulfill: {
        run: 'mockFn($self.value)',
      },
      effects: ['onFieldInit'],
    },
  } as unknown as ISchema)

  const form = createForm()
  const field1 = form.createField({ ...schema.toFieldProps({ scope: { mockFn } }), name: 'field1', value: 'a' })!
  const field2 = form.createField({ ...schema.toFieldProps({ scope: { mockFn } }), name: 'field2', value: 'b' })!

  expect(field1.value).toBe('a')
  expect(field2.value).toBe('b')
  expect(mockFn).toHaveBeenCalledTimes(2)
  expect(mockFn).toHaveBeenNthCalledWith(1, 'a')
  expect(mockFn).toHaveBeenNthCalledWith(2, 'b')
})

test('userReactions with function type', () => {
  const componentProps = {
    prop: 1,
  }
  let reactiveValue: unknown = {}
  const { field1 } = getFormAndFields({
    reactions: (field, baseScope) => {
      baseScope.$props(componentProps)
      reactiveValue = baseScope.$reactive({})
    },
  })

  expect(field1.componentProps).toMatchObject(componentProps)
  expect(isReactive(reactiveValue)).toBe(true)
})

test('$reactive 不传 deps 时跨重跑复用实例', () => {
  const instances: unknown[] = []
  const { field1 } = getFormAndFields({
    default: 'a',
    reactions: (field, baseScope) => {
      const dep = (field as Field).value
      instances.push(baseScope.$reactive({ dep }))
    },
  })

  expect(instances).toHaveLength(1)
  field1.value = 'b'
  field1.value = 'c'
  expect(instances).toHaveLength(3)
  expect(instances[1]).toBe(instances[0])
  expect(instances[2]).toBe(instances[0])
})

test('$shallow/$shallowRef 提供浅响应式对象与引用', () => {
  const shallowInstances: unknown[] = []
  const refs: Array<{ value: unknown }> = []
  const { field1 } = getFormAndFields({
    default: 'a',
    reactions: (field, baseScope) => {
      const dep = (field as Field).value
      shallowInstances.push(baseScope.$shallow({ dep }))
      refs.push(baseScope.$shallowRef(dep))
    },
  })

  expect(isReactive(shallowInstances[0])).toBe(true)
  expect(refs[0].value).toBe('a')

  field1.value = 'b'
  expect(isReactive(shallowInstances[1])).toBe(true)
  expect(shallowInstances[1]).toBe(shallowInstances[0])
  expect(refs[1]).toBe(refs[0])
})

test('userReactions 的 $reactive/$memo/$effect 支持 deps', async () => {
  const instances: unknown[] = []
  const memoValues: number[] = []
  const effectRuns: string[] = []
  let memoRuns = 0
  const { field1 } = getFormAndFields({
    default: 'a',
    reactions: (field, baseScope) => {
      const dep = (field as Field).value
      instances.push(baseScope.$reactive({ dep }, [dep]))
      memoValues.push(
        baseScope.$memo(() => {
          memoRuns++
          return memoRuns
        }, [dep])
      )
      baseScope.$effect(() => {
        effectRuns.push(dep)
      }, [dep])
    },
  })

  await Promise.resolve()
  expect(instances).toHaveLength(1)
  expect(memoValues).toEqual([1])
  expect(effectRuns).toEqual(['a'])

  field1.value = 'b'
  await Promise.resolve()
  expect(instances).toHaveLength(2)
  expect(instances[1]).not.toBe(instances[0])
  expect(memoValues).toEqual([1, 2])
  expect(effectRuns).toEqual(['a', 'b'])
})

test('userReactions with $lookup $record $records $index', () => {
  const initialValues = {
    array: [
      { a: 1, b: 2 },
      { a: 3, b: 4 },
    ],
  }
  const form = attach(
    createForm({
      initialValues,
    })
  )

  form.createArrayField({
    name: 'array',
  })
  form.createObjectField({
    name: '0',
    basePath: 'array',
  })
  form.createObjectField({
    name: '1',
    basePath: 'array',
  })

  const field0aSchema = new Schema({
    name: 'array.0.a',
    reactions: `{{$self.title = $record.b}}`,
  } as unknown as ISchema).toFieldProps({})

  const field0bSchema = new Schema({
    name: 'array.0.b',
    reactions: '{{$self.title = $lookup.array[0].a}}',
  } as unknown as ISchema).toFieldProps({})

  const field1aSchema = new Schema({
    name: 'array.1.a',
    reactions: '{{$self.title = $records[$index].b}}',
  } as unknown as ISchema).toFieldProps({})

  const field1bSchema = new Schema({
    name: 'array.1.b',
    reactions: `{{$self.title = $record.$lookup.array[$record.$index].a}}`,
  } as unknown as ISchema).toFieldProps({})

  const field0a = attach(form.createField(field0aSchema))
  const field0b = attach(form.createField(field0bSchema))
  const field1a = attach(form.createField(field1aSchema))
  const field1b = attach(form.createField(field1bSchema))

  expect(field0a.title).toEqual(2)
  expect(field0b.title).toEqual(1)
  expect(field1a.title).toEqual(4)
  expect(field1b.title).toEqual(3)
})

test('userReactions with primary type record', () => {
  const initialValues = {
    array: [1, 2, 3],
  }

  const form = attach(
    createForm({
      initialValues,
    })
  )

  const field0Schema = new Schema({
    name: 'array.0',
    reactions: `{{$self.title = $record}}`,
  } as unknown as ISchema).toFieldProps({})

  const field1Schema = new Schema({
    name: 'array.1',
    reactions: '{{$self.title = $record}}',
  } as unknown as ISchema).toFieldProps({})

  form.createArrayField({
    name: 'array',
  })
  const field0 = attach(form.createField(field0Schema))
  const field1 = attach(form.createField(field1Schema))
  expect(field0.title).toEqual(1)
  expect(field1.title).toEqual(2)
})

test('array schema recordKey maps to ArrayField', () => {
  const form = createForm()
  const field = attach(
    form.createArrayField(
      new Schema({
        type: 'array',
        name: 'array',
        recordKey: 'id',
        value: [{ id: 'aa' }, { id: 'bb' }],
      }).toFieldProps()
    )
  )

  expect(field.recordKey).toBe('id')
  expect(field.getRecordKey(0)).toBe('aa')
  expect(field.getRecordKey(1)).toBe('bb')
  expect(field.getRecordKey(2)).toBe(2)
})

test('array schema recordKey keeps function value', () => {
  const recordKey = (record: { id?: string }, index: number) => record.id ?? `row-${index}`
  const form = createForm()
  const field = attach(
    form.createArrayField(
      new Schema({
        type: 'array',
        name: 'array',
        recordKey,
        value: [{ id: 'aa' }, {}],
      }).toFieldProps()
    )
  )

  expect(field.recordKey).toBe(recordKey)
  expect(field.getRecordKey(0)).toBe('aa')
  expect(field.getRecordKey(1)).toBe('row-1')
})
