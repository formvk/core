import { useState } from 'react'

import type { PanelBridge } from './bridge'
import { FieldTree } from './components/FieldTree'
import { JsonView } from './components/JsonView'
import { Tabs } from './components/Tabs'
import type { FormGraph } from './types'

import './theme.css'
import './app.css'

interface AppProps {
  dataSource: FormGraph[]
  bridge: PanelBridge
}

export function App(props: AppProps) {
  const { dataSource, bridge } = props
  const [current, setCurrent] = useState(0)
  const [selectedPath, setSelectedPath] = useState('')

  const safeCurrent = Math.min(current, dataSource.length - 1)
  const graph = dataSource[safeCurrent]
  const selectedState = graph ? (graph[selectedPath] ?? graph[''] ?? {}) : {}
  const formId = graph?.['']?.id

  const handleSelect = (path: string) => {
    setSelectedPath(path)
    if (formId === undefined) return
    // 把选中的字段 / 表单实例挂到页面 $vm，便于在控制台直接检视
    bridge.setVm(path, formId)
  }

  if (!dataSource.length) {
    return (
      <div className="fv-app fv-app--empty">
        <p>未检测到 formvk 表单</p>
        <p className="fv-app__hint">请确认页面已挂载 FormProvider，且扩展在页面打开前已启用。</p>
      </div>
    )
  }

  return (
    <div className="fv-app">
      <div className="fv-app__left">
        <Tabs
          count={dataSource.length}
          current={safeCurrent}
          onChange={index => {
            setCurrent(index)
            setSelectedPath('')
          }}
        />
        <FieldTree dataSource={graph} onSelect={handleSelect} />
      </div>
      <div className="fv-app__right">
        <JsonView src={selectedState} name={(selectedState as { displayName?: string }).displayName} />
      </div>
    </div>
  )
}
