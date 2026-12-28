import { Input } from '@formvk/shadcn-react'
import { useState } from 'react'

import './dr-row-memo.css'

export interface RowMemoProps {
  seed: string
  /** 覆盖卡片内的提示文案；默认中文，英文 demo 传入英文文案 */
  label?: string
}

/**
 * 内部状态控件：初始值来自行数据，之后完全由组件自己持有，不回写表单。
 * 用来观察 index key 按下标复用组件实例时，内部状态是否还停在原来的位置。
 */
export function RowMemo(props: RowMemoProps) {
  const [draft, setDraft] = useState(() => props.seed)

  return (
    <label className="dr-row-memo">
      <span>{props.label ?? '内部状态'}</span>
      <Input
        value={draft}
        data-memo-seed={props.seed}
        onChange={value => setDraft(typeof value === 'string' ? value : '')}
      />
    </label>
  )
}
