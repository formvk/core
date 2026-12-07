import { Path } from '../'

test('isPathPattern', () => {
  expect(Path.isPathPattern('obj')).toBeTruthy()
  expect(Path.isPathPattern(['obj', 'aa'])).toBeTruthy()
  expect(Path.isPathPattern(/^obj/)).toBeTruthy()

  const matcher = Path.match('obj.aa')
  expect(Path.isPathPattern(matcher)).toBeTruthy()
})
