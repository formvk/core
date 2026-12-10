import { expect, test } from 'vite-plus/test'

import { isObj } from '../checkers'

test('isObj 排除 null 与 undefined', () => {
  expect(isObj(null)).toBe(false)
  expect(isObj(undefined)).toBe(false)
  expect(isObj({})).toBe(true)
  expect(isObj([])).toBe(true)
})
