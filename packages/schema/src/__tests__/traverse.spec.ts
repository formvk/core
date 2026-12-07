import { FormPath } from '@formvk/shared'

import { traverse, traverseSchema } from '../shared'
import type { ISchema } from '../types'

test('traverseSchema', () => {
  const visited: unknown[] = []
  const omitted: unknown[] = []
  traverseSchema(
    {
      type: 'string',
      title: '{{aa}}',
      required: true,
      validator: 'phone',
      compileOmitted: ['title'],
      default: {
        input: 123,
      },
    },
    (value, path, omitCompile) => {
      if (omitCompile) {
        omitted.push(value)
      } else {
        visited.push(path)
      }
    }
  )
  expect(visited).toEqual([['validator'], ['type'], ['required'], ['default']])
  expect(omitted).toEqual(['{{aa}}'])
})

test('traverseSchema visits custom extension functions', () => {
  const visited: Array<[string, unknown]> = []
  function fn() {}
  traverseSchema({ type: 'string', xCustomFn: fn } as unknown as ISchema, (value, path) => {
    visited.push([path.join('.'), value])
  })
  expect(visited.some(([path]) => path === 'xCustomFn')).toBeTruthy()
})

test('traverse circular reference', () => {
  const a: {
    dd: { mm: unknown }
    bb: { cc: { dd: number } }
    kk: { toJS: () => void }
  } = {
    dd: {
      mm: null,
    },
    bb: {
      cc: {
        dd: 123,
      },
    },
    kk: {
      toJS() {},
    },
  }
  a.dd.mm = a
  traverse(a, () => {})
  traverseSchema(a as unknown as ISchema, () => {})
})

test('traverse none circular reference', () => {
  const dd = {
    mm: null,
  }
  const a = {
    dd,
    bb: {
      dd,
    },
  }
  const paths: Array<Array<string | number>> = []
  traverse(a, (value, path) => {
    paths.push(path)
  })
  traverseSchema(a as unknown as ISchema, () => {})
  expect(paths.some(path => FormPath.parse(path).includes('dd.mm'))).toBeTruthy()
  expect(paths.some(path => FormPath.parse(path).includes('bb.dd.mm'))).toBeTruthy()
})
