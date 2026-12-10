import { observable } from '@formvk/reactive'

import { Schema } from '../schema'
import { createDataSource, isExtensionKey, isNoNeedCompileObject } from '../shared'

test('isNoNeedCompileObject', () => {
  expect(isNoNeedCompileObject({})).toBeFalsy()
  expect(isNoNeedCompileObject({ $$typeof: null, _owner: null })).toBeTruthy()
  // React 19 生产构建的元素没有 _owner
  expect(
    isNoNeedCompileObject({ $$typeof: Symbol.for('react.transitional.element'), type: 'div', props: {} })
  ).toBeTruthy()
  expect(isNoNeedCompileObject({ _isAMomentObject: true })).toBeTruthy()
  expect(isNoNeedCompileObject({ [Symbol.for('__REVA_ACTIONS')]: true })).toBeTruthy()
  expect(isNoNeedCompileObject({ toJSON: () => {} })).toBeTruthy()
  expect(isNoNeedCompileObject({ toJS: () => {} })).toBeTruthy()
  expect(isNoNeedCompileObject(observable({}))).toBeTruthy()
  expect(isNoNeedCompileObject(new Schema({}))).toBeTruthy()
})

test('createDataSource', () => {
  expect(createDataSource(['111'])).toEqual([{ label: '111', value: '111' }])
  expect(createDataSource([{ label: '111', value: '111' }])).toEqual([{ label: '111', value: '111' }])
})

test('isExtensionKey', () => {
  expect(isExtensionKey('xCustomThing')).toBeTruthy()
  expect(isExtensionKey('component')).toBeFalsy()
  expect(isExtensionKey('x')).toBeFalsy()
  expect(isExtensionKey('xyz')).toBeFalsy()
})
