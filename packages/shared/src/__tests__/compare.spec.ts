import { expect, test } from 'vite-plus/test'

import { isEqual } from '../compare'

test('isEqual 深比较普通对象与数组', () => {
  expect(isEqual({ a: 1, b: [1, 2] }, { a: 1, b: [1, 2] })).toBe(true)
  expect(isEqual({ a: 1 }, { a: 2 })).toBe(false)
})

test('isEqual 跳过 React 元素循环的 _owner（兼容 React 18）', () => {
  const owner: Record<string, unknown> = {}
  owner.self = owner
  const element = (ownerRef: unknown) => ({
    $$typeof: Symbol.for('react.element'),
    type: 'div',
    key: null,
    ref: null,
    props: {},
    _owner: ownerRef,
  })
  expect(isEqual(element(owner), element({ other: true }))).toBe(true)
})
