import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from '../app'
import type { PanelBridge } from '../app/bridge'
import type { FormGraph } from '../app/types'
import { HOOK_NAME, PANEL_CONNECTION } from '../shared/messages'
import type { DevtoolsMessage } from '../shared/messages'

/**
 * Side Panel 宿主：chrome.devtools API 仅在 DevTools 窗口内可用，
 * 侧边栏通过 chrome.scripting 以 MAIN world 注入的方式调用页面钩子，
 * 数据通道仍复用 background 的 PANEL_CONNECTION 长连接（按 tabId 路由）。
 * 以下注入函数会被序列化到页面上下文执行，不能引用外层作用域，参数一律走 args；
 * window 上的钩子类型已在 messages.ts 通过全局声明合并增强，这里直接按名读取。
 */
function injectOpenDevtools(hookName: typeof HOOK_NAME) {
  window[hookName]?.openDevtools()
}

function injectUpdate(hookName: typeof HOOK_NAME) {
  window[hookName]?.update()
}

function injectSetVm(hookName: typeof HOOK_NAME, fieldPath: string, formId: string) {
  const hook = window[hookName]
  // 注入会在所有 frame 执行，仅在持有该表单实例的 frame 上操作
  if (hook?.store[formId]) hook.setVm(fieldPath, formId)
}

const Sidepanel = () => {
  const [dataSource, setDataSource] = useState<FormGraph[]>([])
  const [tabId, setTabId] = useState<number | undefined>()

  useEffect(() => {
    let disposed = false
    let connection: chrome.runtime.Port | undefined

    void chrome.tabs.query({ active: true, currentWindow: true }).then(tabs => {
      const activeTabId = tabs[0]?.id
      if (disposed || activeTabId === undefined) return
      setTabId(activeTabId)

      const target = { tabId: activeTabId, allFrames: true }

      // 必须先连端口、上报 tabId、挂好监听，再触发页面钩子拉数据。
      // background 只按已注册的 connections 路由且不缓冲消息，
      // 若 update 回流早于 init 注册，首批全量数据会被静默丢弃。
      const port = chrome.runtime.connect({ name: PANEL_CONNECTION })
      connection = port
      port.postMessage({ name: 'init', tabId: activeTabId })

      const store = new Map<string, FormGraph>()
      const update = () => setDataSource(Array.from(store.values()))
      const listener = (message: DevtoolsMessage) => {
        const { type, id, graph } = message
        if (type === 'init') {
          store.clear()
          void chrome.scripting.executeScript({ target, world: 'MAIN', func: injectOpenDevtools, args: [HOOK_NAME] })
        } else if (type !== 'uninstall') {
          if (id && graph) store.set(id, JSON.parse(graph))
        } else if (id) {
          store.delete(id)
        }
        update()
      }
      port.onMessage.addListener(listener)

      // 路由就绪后再标记面板打开，并主动拉取一次全量状态
      void chrome.scripting.executeScript({ target, world: 'MAIN', func: injectOpenDevtools, args: [HOOK_NAME] })
      void chrome.scripting.executeScript({ target, world: 'MAIN', func: injectUpdate, args: [HOOK_NAME] })
    })

    return () => {
      disposed = true
      connection?.disconnect()
    }
  }, [])

  // Side Panel 宿主：用主世界注入替代 inspectedWindow.eval
  const bridge: PanelBridge = {
    setVm: (fieldPath, formId) => {
      if (tabId === undefined) return
      void chrome.scripting.executeScript({
        target: { tabId, allFrames: true },
        world: 'MAIN',
        func: injectSetVm,
        args: [HOOK_NAME, fieldPath, formId],
      })
    },
  }

  return <App dataSource={dataSource} bridge={bridge} />
}

createRoot(document.getElementById('root')!).render(<Sidepanel />)
