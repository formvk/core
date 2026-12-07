import type { Path } from './index'
interface INode {
  type?: string
  after?: Node
  depth?: number
}

export type Node =
  | IdentifierNode
  | WildcardOperatorNode
  | GroupExpressionNode
  | RangeExpressionNode
  | DestructorExpressionNode
  | ObjectPatternNode
  | ArrayPatternNode
  | DotOperatorNode
  | ExpandOperatorNode
  | INode

export type IdentifierNode = {
  type: 'Identifier'
  value: string
  arrayIndex?: boolean
} & INode

export type IgnoreExpressionNode = {
  type: 'IgnoreExpression'
  value: string
} & INode

export type DotOperatorNode = {
  type: 'DotOperator'
} & INode

export type WildcardOperatorNode = {
  type: 'WildcardOperator'
  filter?: GroupExpressionNode | RangeExpressionNode
  optional?: boolean
} & INode

export type ExpandOperatorNode = {
  type: 'ExpandOperator'
} & INode

export type GroupExpressionNode = {
  type: 'GroupExpression'
  value: Node[]
  isExclude?: boolean
} & INode

export type RangeExpressionNode = {
  type: 'RangeExpression'
  start?: IdentifierNode
  end?: IdentifierNode
} & INode

export type DestructorExpressionNode = {
  type: 'DestructorExpression'
  value?: ObjectPatternNode | ArrayPatternNode
  source?: string
} & INode

export type ObjectPatternNode = {
  type: 'ObjectPattern'
  properties: ObjectPatternPropertyNode[]
} & INode

export type ObjectPatternPropertyNode = {
  type: 'ObjectPatternProperty'
  key: IdentifierNode
  value?: ObjectPatternNode[] | ArrayPatternNode[] | IdentifierNode
} & INode

export type ArrayPatternNode = {
  type: 'ArrayPattern'
  elements: ObjectPatternNode[] | ArrayPatternNode[] | IdentifierNode[]
} & INode

export type DestructorRule = {
  key: string | number
  path: Array<number | string>
}

export type MatcherFunction = ((path: Pattern) => boolean) & {
  path: Path
}

export type Pattern = string | number | Path | Segments | MatcherFunction | RegExp

export type DestructorRules = DestructorRule[]

export type Segments = Array<string | number>

export function isType<T>(type: string) {
  return (obj: unknown): obj is T => {
    return typeof obj === 'object' && obj !== null && (obj as { type?: string }).type === type
  }
}

export const isIdentifier = isType<IdentifierNode>('Identifier')

export const isIgnoreExpression = isType<IgnoreExpressionNode>('IgnoreExpression')

export const isDotOperator = isType<DotOperatorNode>('DotOperator')

export const isWildcardOperator = isType<WildcardOperatorNode>('WildcardOperator')

export const isExpandOperator = isType<ExpandOperatorNode>('ExpandOperator')

export const isGroupExpression = isType<GroupExpressionNode>('GroupExpression')

export const isRangeExpression = isType<RangeExpressionNode>('RangeExpression')

export const isDestructorExpression = isType<DestructorExpressionNode>('DestructorExpression')

export const isObjectPattern = isType<ObjectPatternNode>('ObjectPattern')

export const isObjectPatternProperty = isType<ObjectPatternPropertyNode>('ObjectPatternProperty')

export const isArrayPattern = isType<ArrayPatternNode>('ArrayPattern')

export type KeyType = string | number | symbol

export type IAccessors = {
  get?: (source: unknown, key: KeyType) => unknown
  set?: (source: unknown, key: KeyType, value: unknown) => unknown
  has?: (source: unknown, key: KeyType) => boolean
  delete?: (source: unknown, key: KeyType) => unknown
}

export type IRegistry = {
  accessors?: IAccessors
}
