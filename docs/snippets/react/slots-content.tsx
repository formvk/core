import type { ReactNode } from 'react'

// #region slot-card
// 具名插槽 header 作为同名 prop 传入，默认插槽始终落到 children
function Card(props: { header?: ReactNode; children?: ReactNode }) {
  return (
    <section className="card">
      <header className="card__header">{props.header}</header>
      <div className="card__body">{props.children}</div>
    </section>
  )
}
// #endregion

// #region content-default
// 字符串、React 元素或组件类型都进入 default 插槽，最终映射到 props.children
const stringContent = {
  component: Card,
  content: '卡片正文',
}
// #endregion

// #region content-named
// 普通对象按 key 拆成具名插槽，default 键仍然映射到 children
const namedContent = {
  component: Card,
  content: {
    header: '卡片标题',
    default: '卡片正文',
  },
}
// #endregion

// #region content-props
// 没有 default 插槽时不会注入 children，componentProps.children 被原样保留
const childrenFromProps = {
  component: Card,
  componentProps: { children: '正文来自 componentProps' },
}
// #endregion

void stringContent
void namedContent
void childrenFromProps
