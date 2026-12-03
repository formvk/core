/** getFormGraph() 中单节点的状态结构；字段较多，这里只约束常用字段，其余放开 */
export interface FieldState {
  displayName?: string
  name?: string
  path?: string
  address?: string
  title?: unknown
  value?: unknown
  id?: string
  [key: string]: unknown
}

/** 一个 Form 对应的图：'' 键为 FormState，其余键为字段地址 */
export type FormGraph = Record<string, FieldState>

export interface TreeNode {
  name: string
  path: string
  toggled: boolean
  active: boolean
  data: FieldState
  children?: TreeNode[]
}
