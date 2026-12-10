import { expect, test } from 'vite-plus/test'

import { isObj, isReactElement } from '../checkers'

test('isObj 排除 null 与 undefined', () => {
  expect(isObj(null)).toBe(false)
  expect(isObj(undefined)).toBe(false)
  expect(isObj({})).toBe(true)
  expect(isObj([])).toBe(true)
})

test('isReactElement 兼容 React 19 生产构建（元素没有 _owner）', () => {
  const productionElement = {
    $$typeof: Symbol.for('react.transitional.element'),
    type: 'div',
    key: null,
    ref: null,
    props: {},
  }
  expect(isReactElement(productionElement)).toBe(true)
  expect(isReactElement({ type: 'div' })).toBe(false)
  expect(isReactElement(null)).toBe(false)
})
