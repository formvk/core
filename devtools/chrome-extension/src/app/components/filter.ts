import type { TreeNode } from '../types'

const defaultMatcher = (filterText: string, node: TreeNode) => {
  return node.name.toLowerCase().includes(filterText.toLowerCase())
}

const findNode = (node: TreeNode, filter: string, matcher: typeof defaultMatcher): boolean => {
  return (
    matcher(filter, node) ||
    Boolean(node.children && node.children.length && node.children.some(child => findNode(child, filter, matcher)))
  )
}

export const filterTree = (
  node: TreeNode,
  filter: string,
  matcher: typeof defaultMatcher = defaultMatcher
): TreeNode => {
  if (matcher(filter, node) || !node.children) {
    return node
  }
  const filtered = node.children
    .filter(child => findNode(child, filter, matcher))
    .map(child => filterTree(child, filter, matcher))
  return { ...node, children: filtered }
}

export const expandFilteredNodes = (
  node: TreeNode,
  filter: string,
  matcher: typeof defaultMatcher = defaultMatcher
): TreeNode => {
  const children = node.children
  if (!children || children.length === 0) {
    return { ...node, toggled: false }
  }
  const childrenWithMatches = children.filter(child => findNode(child, filter, matcher))
  const shouldExpand = childrenWithMatches.length > 0
  if (shouldExpand) {
    return {
      ...node,
      toggled: true,
      children: childrenWithMatches.map(child => expandFilteredNodes(child, filter, matcher)),
    }
  }
  return { ...node, toggled: shouldExpand }
}
