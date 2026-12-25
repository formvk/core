import esbuildPlugin from '../esbuild'
import rolldownPlugin from '../rolldown'
import rollupPlugin from '../rollup'
import rspackPlugin from '../rspack'
import { transformCode } from '../transform'
import vitePlugin from '../vite'
import webpackPlugin from '../webpack'

describe('transformCode', () => {
  test('给块体箭头函数注入 use no memo 并保持缩进', () => {
    const code = [
      "import { observer } from '@formvk/react'",
      '',
      'export const Foo = observer((props: { value?: string }) => {',
      '  return <div>{props.value}</div>',
      '})',
      '',
    ].join('\n')

    const result = transformCode(code, '/src/Foo.tsx')
    expect(result?.code).toBe(
      [
        "import { observer } from '@formvk/react'",
        '',
        'export const Foo = observer((props: { value?: string }) => {',
        "  'use no memo';",
        '  return <div>{props.value}</div>',
        '})',
        '',
      ].join('\n')
    )
    expect(result?.map.mappings).toBeTruthy()
  })

  test('给表达式体箭头函数转块体后注入指令', () => {
    const code = [
      "import { observer } from '@formvk/react'",
      'const Foo = observer(props => <div>{props.value}</div>)',
    ].join('\n')

    const result = transformCode(code, '/src/Foo.jsx')
    expect(result?.code).toBe(
      [
        "import { observer } from '@formvk/react'",
        "const Foo = observer(props => { 'use no memo'; return <div>{props.value}</div> })",
      ].join('\n')
    )
  })

  test('表达式体被括号包裹时保留括号，避免对象字面量被当作块体', () => {
    const code = [
      "import { observer } from '@formvk/react'",
      'const Foo = observer(props => ({ value: props.value }))',
    ].join('\n')

    const result = transformCode(code, '/src/Foo.tsx')
    expect(result?.code).toBe(
      [
        "import { observer } from '@formvk/react'",
        "const Foo = observer(props => { 'use no memo'; return ({ value: props.value }) })",
      ].join('\n')
    )
  })

  test('函数声明与函数变量通过标识符传入 observer 时也能注入', () => {
    const code = [
      "import { observer } from '@formvk/reactive-react'",
      'function Foo(props) {',
      '  return <div>{props.value}</div>',
      '}',
      'const Bar = (props) => <span>{props.value}</span>',
      'export const ObservedFoo = observer(Foo)',
      'export const ObservedBar = observer(Bar)',
    ].join('\n')

    const result = transformCode(code, '/src/Foo.jsx')
    expect(result?.code).toContain("function Foo(props) {\n  'use no memo';\n  return <div>{props.value}</div>\n}")
    expect(result?.code).toContain("const Bar = (props) => { 'use no memo'; return <span>{props.value}</span> }")
  })

  test('支持别名导入与命名空间导入', () => {
    const code = [
      "import { observer as track } from '@formvk/react'",
      "import * as formvk from '@formvk/reactive-react'",
      'const Foo = track((props) => {',
      '  return <div>{props.value}</div>',
      '})',
      'const Bar = formvk.observer((props) => {',
      '  return <span>{props.value}</span>',
      '})',
    ].join('\n')

    const result = transformCode(code, '/src/Foo.tsx')
    expect(result?.code).toContain("const Foo = track((props) => {\n  'use no memo';")
    expect(result?.code).toContain("const Bar = formvk.observer((props) => {\n  'use no memo';")
  })

  test('非 formvk 来源的 observer 不改写', () => {
    const code = [
      "import { observer } from 'mobx-react-lite'",
      'const Foo = observer((props) => {',
      '  return <div>{props.value}</div>',
      '})',
    ].join('\n')

    expect(transformCode(code, '/src/Foo.tsx')).toBeNull()
  })

  test('已显式声明 use no memo 或 use memo 时不重复注入', () => {
    const noMemo = [
      "import { observer } from '@formvk/react'",
      'const Foo = observer((props) => {',
      "  'use no memo'",
      '  return <div>{props.value}</div>',
      '})',
    ].join('\n')
    const memo = [
      "import { observer } from '@formvk/react'",
      'const Foo = observer((props) => {',
      "  'use memo'",
      '  return <div>{props.value}</div>',
      '})',
    ].join('\n')

    expect(transformCode(noMemo, '/src/Foo.tsx')).toBeNull()
    expect(transformCode(memo, '/src/Foo.tsx')).toBeNull()
  })

  test('observer 参数为外部标识符等无法定位函数时跳过', () => {
    const code = [
      "import { observer } from '@formvk/react'",
      "import { External } from './external'",
      'export const Foo = observer(External)',
      'export const Bar = observer(createComponent())',
    ].join('\n')

    expect(transformCode(code, '/src/Foo.tsx')).toBeNull()
  })

  test('未使用 observer 的文件返回 null', () => {
    const code = ['import { useState } from "react"', 'export function Foo() {', '  return <div />', '}'].join('\n')

    expect(transformCode(code, '/src/Foo.tsx')).toBeNull()
  })

  test('支持 .ts 文件（不含 JSX 语法）', () => {
    const code = [
      "import { observer } from '@formvk/react'",
      'export const Foo = observer(function Foo(props: { value?: string }) {',
      '  return props.value',
      '})',
    ].join('\n')

    const result = transformCode(code, '/src/Foo.ts')
    expect(result?.code).toContain(
      "export const Foo = observer(function Foo(props: { value?: string }) {\n  'use no memo';"
    )
  })

  test('保留已有指令序言，use no memo 追加在其后', () => {
    const code = [
      "import { observer } from '@formvk/react'",
      'const Foo = observer(function Foo(props) {',
      "  'use strict'",
      '  return <div>{props.value}</div>',
      '})',
    ].join('\n')

    const result = transformCode(code, '/src/Foo.jsx')
    expect(result?.code).toContain("  'use strict'\n  'use no memo';\n  return <div>{props.value}</div>")
  })
})

describe('各构建工具入口', () => {
  test('vite / rollup / esbuild / webpack / rspack 入口均可创建插件', () => {
    const vite = vitePlugin()
    expect(vite.name).toBe('formvk-react-compiler')
    expect(vite.enforce).toBe('pre')

    expect(rollupPlugin().name).toBe('formvk-react-compiler')
    expect(rolldownPlugin().name).toBe('formvk-react-compiler')
    expect(esbuildPlugin().name).toBe('formvk-react-compiler')
    expect(typeof webpackPlugin().apply).toBe('function')
    expect(typeof rspackPlugin().apply).toBe('function')
  })
})
