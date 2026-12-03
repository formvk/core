import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from '../app'
import type { FormGraph } from '../app/types'
import { HOOK_NAME, PANEL_CONNECTION } from '../shared/messages'
import type { DevtoolsMessage } from '../shared/messages'

const backgroundPageConnection = chrome.runtime.connect({
  name: PANEL_CONNECTION,
})

backgroundPageConnection.postMessage({
  name: 'init',
  tabId: chrome.devtools.inspectedWindow.tabId,
})

chrome.devtools.inspectedWindow.eval(`window.${HOOK_NAME}.openDevtools()`)

const Devpanel = () => {
  const [dataSource, setDataSource] = useState<FormGraph[]>([])

  useEffect(() => {
    const store = new Map<string, FormGraph>()
    const update = () => setDataSource(Array.from(store.values()))

    // 面板首次挂载时主动拉取一次全量状态
    chrome.devtools.inspectedWindow.eval(`window.${HOOK_NAME}.update()`)

    const listener = ({ type, id, graph }: DevtoolsMessage) => {
      if (type === 'init') {
        store.clear()
        chrome.devtools.inspectedWindow.eval(`window.${HOOK_NAME}.openDevtools()`)
      } else if (type !== 'uninstall') {
        if (id && graph) store.set(id, JSON.parse(graph))
      } else if (id) {
        store.delete(id)
      }
      update()
    }
    backgroundPageConnection.onMessage.addListener(listener)
    return () => backgroundPageConnection.onMessage.removeListener(listener)
  }, [])

  return <App dataSource={dataSource} />
}

createRoot(document.getElementById('root')!).render(<Devpanel />)
