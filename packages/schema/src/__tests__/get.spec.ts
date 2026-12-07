import { describe, expect, expectTypeOf, test } from 'vite-plus/test'

import { Schema } from '..'

describe('Schema.get', () => {
  test('标量值原样返回，整串表达式返回 undefined', () => {
    const schema = new Schema({
      type: 'object',
      title: 'Name',
      description: '{{ $form.values.desc }}',
      display: '{{$values.show ? "visible" : "none"}}',
    })

    expect(schema.get('title')).toBe('Name')
    expect(schema.get('description')).toBeUndefined()
    expect(schema.get('display')).toBeUndefined()
    // 只有整串匹配才算表达式，拼接字符串保持原样
    expect(schema.get('title')).toBe('Name')
  })

  test('对象与数组递归过滤表达式，并保留非普通对象', () => {
    const date = new Date()
    const schema = new Schema({
      type: 'string',
      componentProps: {
        label: '{{$values.label}}',
        placeholder: 'Name',
        nested: { a: '{{$values.a}}', b: 1 },
        date,
      },
      enum: ['a', '{{$values.b}}', 1],
    })

    expect(schema.get('componentProps')).toEqual({
      placeholder: 'Name',
      nested: { b: 1 },
      date,
    })
    expect(schema.get('enum')).toEqual(['a', 1])
  })

  test('循环引用复用同一份过滤结果', () => {
    const props: Record<string, any> = { a: 1 }
    props.self = props
    const schema = new Schema({ type: 'object', componentProps: props })

    const result = schema.get('componentProps')!

    expect(result.a).toBe(1)
    expect(result.self).toBe(result)
  })

  test('类型递归去掉表达式分支', () => {
    const schema = new Schema({ type: 'object' })

    expectTypeOf(schema.get('title')).toEqualTypeOf<string | undefined>()
    expectTypeOf(schema.get('description')).toEqualTypeOf<string | undefined>()
    expectTypeOf(schema.get('display')).toEqualTypeOf<'visible' | 'hidden' | 'none' | undefined>()
    expectTypeOf(schema.get('componentProps')).toBeAny()
  })
})
