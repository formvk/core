import { compile, patchCompile, patchSchemaCompile, registerCompiler, shallowCompile, silent } from '../compiler'
import { Schema } from '../schema'
import type { ISchema } from '../types'

test('compile', () => {
  expect(compile('{{123}}xx')).toEqual('{{123}}xx')
  expect(compile('{{123}}  ')).toEqual(123)
  expect(compile('{{123}}')).toEqual(123)
  expect(
    compile({
      hello: '{{123}}',
    })
  ).toEqual({
    hello: 123,
  })
  expect(
    compile({
      array: ['{{123}}'],
    })
  ).toEqual({
    array: [123],
  })
  const date = new Date() as Date & { expression?: string }
  date['expression'] = '{{123}}'
  const compiledDate = compile(date)
  expect(compiledDate).toEqual(date)
  expect(compiledDate['expression']).toEqual('{{123}}')
  const moment = { _isAMomentObject: true, expression: '{{123}}' }
  const compiledMoment = compile(moment)
  expect(compiledMoment).toEqual(moment)
  expect(compiledMoment['expression']).toEqual('{{123}}')
  const react = { _owner: true, $$typeof: true, expression: '{{123}}' }
  const compiledReact = compile(react)
  expect(compiledReact).toEqual(react)
  expect(compiledReact['expression']).toEqual('{{123}}')
  const actions = {
    [Symbol.for('__REVA_ACTIONS')]: true,
    expression: '{{123}}',
  }
  const compiledActions = compile(actions)
  expect(compiledActions).toEqual(actions)
  expect(compiledActions['expression']).toEqual('{{123}}')

  const schema = new Schema({
    type: 'object',
    properties: {
      aa: {
        type: 'string',
        component: 'Input',
        componentProps: '{{123}}',
      },
    },
  })
  const compiledSchema = schema.compile()
  expect(compiledSchema.toJSON()).toEqual(schema.toJSON())
  expect(compiledSchema.properties?.['aa']['componentProps']).toEqual('{{123}}')
  const toJSable = {
    toJS() {
      return {
        aa: 123,
      }
    },
    expression: '{{123}}',
  }

  const compiledToJSable = compile(toJSable)
  expect(compiledToJSable).toEqual(toJSable)
  expect(compiledToJSable['expression']).toEqual('{{123}}')

  const toJSONable = {
    toJSON() {
      return {
        aa: 123,
      }
    },
    expression: '{{123}}',
  }

  const compiledToJSONable = compile(toJSONable)
  expect(compiledToJSONable).toEqual(toJSONable)
  expect(compiledToJSONable['expression']).toEqual('{{123}}')

  const circularRef: { expression: string; self?: unknown } = {
    expression: '{{123}}',
  }
  circularRef.self = circularRef

  const compiledCircularRef = compile(circularRef)
  expect(compiledCircularRef['expression']).toEqual(123)
})

test('shallowCompile', () => {
  expect(shallowCompile('{{123}}xx')).toEqual('{{123}}xx')
  expect(shallowCompile('{{123}}  ')).toEqual(123)
  expect(shallowCompile('{{123}}')).toEqual(123)
  expect(
    shallowCompile({
      hello: '{{123}}',
    })
  ).toEqual({
    hello: '{{123}}',
  })
  expect(
    shallowCompile({
      array: ['{{123}}'],
    })
  ).toEqual({
    array: ['{{123}}'],
  })
  expect(shallowCompile(['{{123}}'])).toEqual(['{{123}}'])
  expect(shallowCompile([{ kk: '{{123}}' }])).toEqual([{ kk: '{{123}}' }])
})

test('unsilent', () => {
  silent(false)
  expect(() => compile('{{ ( }}')).toThrowError()
})

test('silent', () => {
  silent(true)
  expect(() => compile('{{ ( }}')).not.toThrowError()
  silent(false)
})

test('patchCompile', () => {
  const targetState = {
    title: '',
    description: '',
    dataSource: [22],
  }
  patchCompile(
    targetState,
    {
      title: '132',
      description: '{{"Hello world"}}',
      dataSource: [1, 2, 3, '{{333}}'],
      extend: '333',
    },
    {}
  )
  expect(targetState).toEqual({
    title: '132',
    description: 'Hello world',
    dataSource: [1, 2, 3, 333],
  })
})

test('patchCompile keeps state keys containing path syntax characters', () => {
  const onChange = () => {}
  const targetState: { componentProps: Record<string, unknown> } = { componentProps: {} }
  patchCompile(targetState, { componentProps: { 'onUpdate:modelValue': onChange } }, {})

  expect(targetState.componentProps['onUpdate:modelValue']).toBe(onChange)
  expect(targetState.componentProps).not.toHaveProperty('onUpdate')
})

test('patchCompile writes nested componentProps state', () => {
  const targetState: { componentProps: { options?: Array<{ label?: string }> } } = { componentProps: {} }
  patchCompile(targetState, { componentProps: { options: [{ label: '{{"a"}}' }] } }, {})

  expect(Array.isArray(targetState.componentProps.options)).toBe(true)
  expect(targetState.componentProps.options?.[0].label).toBe('a')
})

test('patchSchemaCompile', () => {
  const targetState = {
    title: '',
    description: '',
    dataSource: [22],
  }
  patchSchemaCompile(
    targetState,
    {
      title: '132',
      description: '{{"Hello world"}}',
      enum: [1, 2, 3, '{{333}}'],
      reactions: {
        fulfill: {
          schema: {
            title: 'hello',
          },
        },
      },
      version: '1.2.3',
    },
    {}
  )
  expect(targetState).toEqual({
    title: '132',
    description: 'Hello world',
    dataSource: [
      { label: 1, value: 1 },
      { label: 2, value: 2 },
      { label: 3, value: 3 },
      { label: 333, value: 333 },
    ],
  })
})

test('patchSchemaCompile demand un initialized', () => {
  function setValidatorRule(name: string, value: unknown) {
    targetState[name] = value
  }
  const targetState: Record<string, unknown> = {
    title: '',
    description: '',
    dataSource: [22],
    setValidatorRule,
  }
  patchSchemaCompile(
    targetState,
    {
      title: '132',
      display: undefined,
      hidden: null,
      description: '{{"Hello world"}}',
      enum: [1, 2, 3, '{{333}}'],
      format: 'phone',
      reactions: {
        fulfill: {
          schema: {
            title: 'hello',
          },
        },
      },
      version: '1.2.3',
    } as unknown as ISchema,
    {},
    true
  )
  expect(targetState).toEqual({
    title: '132',
    description: 'Hello world',
    hidden: null,
    format: 'phone',
    setValidatorRule,
    dataSource: [
      { label: 1, value: 1 },
      { label: 2, value: 2 },
      { label: 3, value: 3 },
      { label: 333, value: 333 },
    ],
  })
})

test('patchSchemaCompile demand initialized keeps static keys', () => {
  const targetState: Record<string, unknown> = {
    initialized: true,
    title: '',
    description: '',
    dataSource: [22],
  }
  patchSchemaCompile(
    targetState,
    {
      title: '132',
      description: '{{"Hello world"}}',
      enum: [1, 2, 3],
      version: '1.2.3',
    },
    {},
    true
  )
  // 静态值不回写，表达式值视为动态依赖，仍然回写
  expect(targetState).toEqual({
    initialized: true,
    title: '',
    description: 'Hello world',
    dataSource: [22],
  })
})

test('patchSchemaCompile validator expression', () => {
  const targetState: Record<string, unknown> = {
    title: '',
    validator: [],
  }
  patchSchemaCompile(
    targetState,
    {
      title: '132',
      validator: [
        {
          remoteCheckUniq: '{{field.value}}',
        },
      ],
      version: '1.2.3',
    },
    {
      field: {
        value: 888,
      },
    }
  )
  expect(targetState).toEqual({
    title: '132',
    validator: [{ remoteCheckUniq: 888 }],
  })

  const targetOmitState: Record<string, unknown> = {
    title: '',
    validator: [],
  }
  patchSchemaCompile(
    targetOmitState,
    {
      title: '132',
      compileOmitted: ['validator'],
      validator: [
        {
          remoteCheckUniq: '{{field.value}}',
        },
      ],
      version: '1.2.3',
    },
    {
      field: {
        value: 888,
      },
    }
  )
  expect(targetOmitState).toEqual({
    title: '132',
    validator: [{ remoteCheckUniq: '{{field.value}}' }],
  })
})

test('registerCompiler', () => {
  registerCompiler(() => {
    return 'compiled'
  })
  expect(compile('{{123}}xx')).toEqual('{{123}}xx')
  expect(compile('{{123}}  ')).toEqual('compiled')
  expect(compile('{{123}}')).toEqual('compiled')
  expect(
    compile({
      hello: '{{123}}',
    })
  ).toEqual({
    hello: 'compiled',
  })
  expect(
    compile({
      array: ['{{123}}'],
    })
  ).toEqual({
    array: ['compiled'],
  })
  registerCompiler(null as unknown as Parameters<typeof registerCompiler>[0])
})
