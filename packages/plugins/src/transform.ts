import { parse } from '@babel/parser'
import type { ParserPlugin } from '@babel/parser'
import type {
  ArrowFunctionExpression,
  BlockStatement,
  CallExpression,
  FunctionDeclaration,
  FunctionExpression,
  Node,
  Program,
} from '@babel/types'
import MagicString from 'magic-string'

/** 需要识别 observer 导入的来源包 */
const OBSERVER_SOURCES = new Set(['@formvk/react', '@formvk/reactive-react'])

/** React Compiler 的退出指令：写入后该函数不参与编译 */
const NO_MEMO_DIRECTIVE = 'use no memo'

/** 与 React Compiler 相关的指令：已显式声明时不再改写，保留用户意图 */
const COMPILER_DIRECTIVES = new Set(['use memo', NO_MEMO_DIRECTIVE])

type ComponentFunction = FunctionDeclaration | FunctionExpression | ArrowFunctionExpression

interface IObserverBindings {
  /** 具名导入的本地标识符，如 `import { observer as track }` 中的 `track` */
  names: Set<string>
  /** 命名空间导入的本地标识符，如 `import * as formvk` 中的 `formvk` */
  namespaces: Set<string>
}

export interface ITransformResult {
  code: string
  map: ReturnType<MagicString['generateMap']>
}

function resolveParserPlugins(id: string): ParserPlugin[] {
  const cleanId = id.replace(/[?#].*$/, '')
  const plugins: ParserPlugin[] = ['decorators']
  if (/\.[cm]?tsx?$/.test(cleanId)) plugins.push('typescript')
  if (/\.[jt]sx$/.test(cleanId)) plugins.push('jsx')
  return plugins
}

/** 深度遍历 AST；跳过注释节点与位置信息，避免误访问非 AST 字段 */
function walk(value: unknown, visit: (node: Node) => void): void {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit)
    return
  }
  if (!value || typeof value !== 'object') return
  const node = value as { type?: unknown }
  if (typeof node.type !== 'string') return
  if (node.type === 'CommentBlock' || node.type === 'CommentLine') return

  visit(node as Node)
  for (const [key, child] of Object.entries(node)) {
    if (
      key === 'loc' ||
      key === 'extra' ||
      key === 'leadingComments' ||
      key === 'trailingComments' ||
      key === 'innerComments'
    ) {
      continue
    }
    walk(child, visit)
  }
}

function collectObserverBindings(program: Program): IObserverBindings {
  const bindings: IObserverBindings = { names: new Set(), namespaces: new Set() }

  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration') continue
    if (!OBSERVER_SOURCES.has(statement.source.value)) continue

    for (const specifier of statement.specifiers) {
      if (specifier.type === 'ImportSpecifier') {
        const imported = specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value
        if (imported === 'observer') bindings.names.add(specifier.local.name)
      } else if (specifier.type === 'ImportNamespaceSpecifier') {
        bindings.namespaces.add(specifier.local.name)
      }
    }
  }

  return bindings
}

/** 收集模块顶层的函数声明与函数变量，支持 `observer(Foo)` 这种引用式写法 */
function collectLocalFunctions(program: Program): Map<string, ComponentFunction> {
  const functions = new Map<string, ComponentFunction>()

  const register = (node: Node | null | undefined) => {
    if (!node) return
    if (node.type === 'FunctionDeclaration' && node.id) {
      functions.set(node.id.name, node)
      return
    }
    if (node.type !== 'VariableDeclaration') return
    for (const declarator of node.declarations) {
      const init = declarator.init
      if (declarator.id.type !== 'Identifier' || !init) continue
      if (init.type === 'FunctionExpression' || init.type === 'ArrowFunctionExpression') {
        functions.set(declarator.id.name, init)
      }
    }
  }

  for (const statement of program.body) {
    if (statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration') {
      const declaration = statement.declaration
      if (declaration && declaration.type !== 'Identifier') register(declaration)
      continue
    }
    register(statement)
  }

  return functions
}

function isObserverCallee(callee: Node, bindings: IObserverBindings): boolean {
  if (callee.type === 'Identifier') return bindings.names.has(callee.name)
  if (
    callee.type !== 'MemberExpression' ||
    callee.computed ||
    callee.object.type !== 'Identifier' ||
    !bindings.namespaces.has(callee.object.name)
  ) {
    return false
  }
  const property = callee.property
  if (property.type === 'Identifier') return property.name === 'observer'
  return property.type === 'StringLiteral' && property.value === 'observer'
}

function hasCompilerDirective(body: BlockStatement): boolean {
  return body.directives.some(directive => COMPILER_DIRECTIVES.has(directive.value.value))
}

/** 计算函数体首条语句的缩进；单行或空函数体回退到 `{` 所在行缩进加两个空格 */
function resolveIndent(code: string, body: BlockStatement): string {
  const first = body.body[0]
  if (first && typeof first.start === 'number') {
    const lineStart = code.lastIndexOf('\n', first.start - 1) + 1
    const prefix = code.slice(lineStart, first.start)
    if (/^[ \t]+$/.test(prefix)) return prefix
  }

  const bracePos = body.start ?? 0
  const lineStart = code.lastIndexOf('\n', bracePos) + 1
  const prefix = code.slice(lineStart, bracePos)
  const baseIndent = /^[ \t]*/.exec(prefix)?.[0] ?? ''
  return `${baseIndent}  `
}

function injectDirective(s: MagicString, code: string, fn: ComponentFunction): boolean {
  const body = fn.body

  if (body.type === 'BlockStatement') {
    if (hasCompilerDirective(body)) return false
    const indent = resolveIndent(code, body)
    // 追加到已有指令之后，避免破坏 'use strict' 等原有指令序言
    const lastDirective = body.directives[body.directives.length - 1]
    const insertPos = lastDirective ? lastDirective.end! : body.start! + 1
    s.appendLeft(insertPos, `\n${indent}'${NO_MEMO_DIRECTIVE}';`)
    return true
  }

  // 表达式体箭头函数：改写为块体，保留原表达式（含外层括号）
  const extra = (body as { extra?: { parenthesized?: boolean; parenStart?: number } }).extra
  if (extra?.parenthesized && typeof extra.parenStart === 'number') {
    const expression = code.slice(extra.parenStart, fn.end!)
    s.overwrite(extra.parenStart, fn.end!, `{ '${NO_MEMO_DIRECTIVE}'; return ${expression} }`)
    return true
  }

  const expression = code.slice(body.start!, body.end!)
  s.overwrite(body.start!, body.end!, `{ '${NO_MEMO_DIRECTIVE}'; return ${expression} }`)
  return true
}

/**
 * 给被 `observer` 包裹的组件函数注入 `'use no memo'`，让 React Compiler 跳过这些组件。
 * 没有可改写内容时返回 null，方便构建工具直接跳过。
 */
export function transformCode(code: string, id: string): ITransformResult | null {
  if (!code.includes('observer')) return null

  let program: Program
  try {
    program = parse(code, {
      sourceType: 'module',
      sourceFilename: id,
      plugins: resolveParserPlugins(id),
    }).program
  } catch {
    // 无法解析的文件保持原样，避免影响正常构建
    return null
  }

  const bindings = collectObserverBindings(program)
  if (!bindings.names.size && !bindings.namespaces.size) return null

  const localFunctions = collectLocalFunctions(program)
  const targets = new Set<ComponentFunction>()

  walk(program, node => {
    if (node.type !== 'CallExpression') return
    const [first] = (node as CallExpression).arguments
    if (!first || !isObserverCallee((node as CallExpression).callee, bindings)) return

    if (first.type === 'FunctionExpression' || first.type === 'ArrowFunctionExpression') {
      targets.add(first)
    } else if (first.type === 'Identifier') {
      const local = localFunctions.get(first.name)
      if (local) targets.add(local)
    }
  })

  if (!targets.size) return null

  const s = new MagicString(code)
  let changed = false
  for (const target of targets) {
    if (injectDirective(s, code, target)) changed = true
  }
  if (!changed) return null

  return {
    code: s.toString(),
    map: s.generateMap({ hires: true, source: id, includeContent: true }),
  }
}
