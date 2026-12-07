export type Context = {
  flag: string
  [key: string]: unknown
}

function ContextType(flag: string, props?: Record<string, unknown>): Context {
  return {
    flag,
    ...props,
  }
}

export const bracketContext = ContextType('[]')

export const bracketArrayContext = ContextType('[\\d]')

export const bracketDContext = ContextType('[[]]')

export const parenContext = ContextType('()')

export const braceContext = ContextType('{}')

export const destructorContext = ContextType('{x}')
