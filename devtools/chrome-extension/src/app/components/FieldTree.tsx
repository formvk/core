import { useEffect, useMemo, useRef, useState } from 'react'

import type { FieldState, FormGraph, TreeNode } from '../types'
import { expandFilteredNodes, filterTree } from './filter'
import { SearchBox } from './SearchBox'

/** 取地址最近的、在图中存在的祖先键；'' 为 Form 根节点键 */
function getParentKey(key: string, dataSource: FormGraph): string {
  const segments = key.split('.')
  while (segments.length > 0) {
    segments.pop()
    const candidate = segments.join('.')
    if (candidate === '' && dataSource[''] !== undefined) return ''
    if (candidate && dataSource[candidate] !== undefined) return candidate
  }
  return ''
}

function createTree(dataSource: FormGraph | undefined): TreeNode | null {
  if (!dataSource || dataSource[''] === undefined) return null
  const root: TreeNode = {
    name: 'Form',
    path: '',
    toggled: true,
    active: false,
    data: dataSource[''],
  }
  const index = new Map<string, TreeNode>([['', root]])

  Object.keys(dataSource).forEach(key => {
    if (key === '') return
    const parentKey = getParentKey(key, dataSource)
    const parent = index.get(parentKey)
    if (!parent) return
    const node: TreeNode = {
      name: key.slice(parentKey ? parentKey.length + 1 : 0),
      path: key,
      toggled: true,
      active: false,
      data: dataSource[key],
    }
    parent.children = parent.children || []
    parent.children.push(node)
    index.set(key, node)
  })
  return root
}

function toText(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : ''
}

function getTitle(data: FieldState): string {
  const title = data.title
  if (!title) return ''
  if (typeof title === 'object') return toText((title as { title?: unknown }).title)
  return toText(title)
}

interface TreeRowProps {
  node: TreeNode
  depth: number
  activePath: string
  collapsed: Set<string>
  keyword: string
  onToggle: (node: TreeNode) => void
  onSelect: (node: TreeNode) => void
}

function TreeRow(props: TreeRowProps) {
  const { node, depth, activePath, collapsed, keyword, onToggle, onSelect } = props
  const hasChildren = Boolean(node.children && node.children.length)
  // 搜索模式下展开态由过滤结果的 node.toggled 决定（命中路径一律展开）；
  // 浏览模式下才读取用户手动维护的 collapsed 集合
  const isCollapsed = keyword ? !node.toggled : collapsed.has(node.path)
  const isActive = activePath === node.path

  return (
    <>
      <div
        className={`fv-tree__row${isActive ? ' fv-tree__row--active' : ''}`}
        style={{ paddingLeft: 8 + depth * 16 }}
        onClick={() => onSelect(node)}
      >
        <span
          className={`fv-tree__arrow${hasChildren ? '' : ' fv-tree__arrow--hidden'}${isCollapsed ? '' : ' fv-tree__arrow--expanded'}`}
          onClick={event => {
            event.stopPropagation()
            if (hasChildren) onToggle(node)
          }}
        >
          ▶
        </span>
        <span className="fv-tree__name">{node.name}</span>
        <span className="fv-tree__title">{getTitle(node.data)}</span>
      </div>
      {hasChildren && !isCollapsed && (
        <div>
          {node.children!.map(child => (
            <TreeRow
              key={child.path}
              node={child}
              depth={depth + 1}
              activePath={activePath}
              collapsed={collapsed}
              keyword={keyword}
              onToggle={onToggle}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </>
  )
}

interface FieldTreeProps {
  dataSource: FormGraph | undefined
  onSelect: (path: string) => void
}

export function FieldTree(props: FieldTreeProps) {
  const [activePath, setActivePath] = useState('')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [keyword, setKeyword] = useState('')
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fullTree = useMemo(() => createTree(props.dataSource), [props.dataSource])

  // 同一表单的 graph 推送（每次字段变更都会产生新对象）不应清空折叠态与选中高亮，
  // 仅在切换到另一个表单实例（根节点 id 变化）时重置
  const formId = props.dataSource?.['']?.id
  const prevFormIdRef = useRef(formId)
  useEffect(() => {
    if (prevFormIdRef.current !== formId) {
      prevFormIdRef.current = formId
      setActivePath('')
      setCollapsed(new Set())
    }
  }, [formId])

  const viewTree = useMemo(() => {
    if (!fullTree) return null
    if (!keyword) return fullTree
    return expandFilteredNodes(filterTree(fullTree, keyword), keyword)
  }, [fullTree, keyword])

  const handleSearch = (value: string) => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => setKeyword(value.trim()), 100)
  }

  const handleToggle = (node: TreeNode) => {
    setCollapsed(previous => {
      const next = new Set(previous)
      if (next.has(node.path)) next.delete(node.path)
      else next.add(node.path)
      return next
    })
  }

  const handleSelect = (node: TreeNode) => {
    setActivePath(node.path)
    props.onSelect(node.path)
  }

  return (
    <div className="fv-tree">
      <div className="fv-tree__toolbar">
        <SearchBox onSearch={handleSearch} />
      </div>
      <div className="fv-tree__body">
        {viewTree ? (
          <TreeRow
            node={viewTree}
            depth={0}
            activePath={activePath}
            collapsed={collapsed}
            keyword={keyword}
            onToggle={handleToggle}
            onSelect={handleSelect}
          />
        ) : (
          <div className="fv-tree__empty">暂无表单数据</div>
        )}
      </div>
    </div>
  )
}
