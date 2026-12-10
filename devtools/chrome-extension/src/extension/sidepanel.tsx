import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from '../app'
import type { PanelBridge } from '../app/bridge'
import type { FormGraph } from '../app/types'
import { HOOK_NAME, PANEL_CONNECTION } from '../shared/messages'
import type { DevtoolsMessage } from '../shared/messages'

/**
 * Side Panel 宿主：侧边栏不经 chrome.devtools，而是通过 chrome.scripting 以 MAIN world 注入的方式调用页面钩子，
 * 数据通道复用 background 的 PANEL_CONNECTION 长连接（按 tabId 路由）。
 * 以下注入函数会被序列化到页面上下文执行，不能引用外层作用域，参数一律走 args；
 * window 上的钩子类型已在 messages.ts 通过全局声明合并增强，这里直接按名读取。
 */
function injectOpenDevtools(hookName: typeof HOOK_NAME) {
  window[hookName]?.openDevtools()
}

function injectCloseDevtools(hookName: typeof HOOK_NAME) {
  window[hookName]?.closeDevtools()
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
    let currentTabId: number | undefined
    // Side Panel 归属于某个浏览器窗口，只跟随该窗口的标签切换
    let windowId: number | undefined

    const closeHook = (targetTabId: number) => {
      void chrome.scripting
        .executeScript({
          target: { tabId: targetTabId, allFrames: true },
          world: 'MAIN',
          func: injectCloseDevtools,
          args: [HOOK_NAME],
        })
        .catch(() => {})
    }

    // 断开当前标签的端口，并复位页面里的打开标记，避免旧标签继续序列化 graph
    const detach = () => {
      if (currentTabId !== undefined) closeHook(currentTabId)
      connection?.disconnect()
      connection = undefined
      currentTabId = undefined
    }

    const attach = (targetTabId: number) => {
      if (disposed || targetTabId === currentTabId) return
      detach()
      currentTabId = targetTabId
      setTabId(targetTabId)
      setDataSource([])

      const target = { tabId: targetTabId, allFrames: true }

      // 必须先连端口、上报 tabId、挂好监听，再触发页面钩子拉数据。
      // background 只按已注册的 connections 路由且不缓冲消息，
      // 若 update 回流早于 init 注册，首批全量数据会被静默丢弃。
      const port = chrome.runtime.connect({ name: PANEL_CONNECTION })
      connection = port
      port.postMessage({ name: 'init', tabId: targetTabId })

      const store = new Map<string, FormGraph>()
      const update = () => {
        if (!disposed && connection === port) setDataSource(Array.from(store.values()))
      }
      const listener = (message: DevtoolsMessage) => {
        if (connection !== port) return
        const { type, id, graph } = message
        if (type === 'init') {
          store.clear()
          void chrome.scripting.executeScript({ target, world: 'MAIN', func: injectOpenDevtools, args: [HOOK_NAME] })
        } else if (type !== 'uninstall') {
          if (id && graph) {
            try {
              store.set(id, JSON.parse(graph))
            } catch {
              // 忽略非法 graph 消息，避免单条坏消息打断后续监听
            }
          }
        } else if (id) {
          store.delete(id)
        }
        update()
      }
      port.onMessage.addListener(listener)

      // 路由就绪后再标记面板打开，并主动拉取一次全量状态
      void chrome.scripting.executeScript({ target, world: 'MAIN', func: injectOpenDevtools, args: [HOOK_NAME] })
      void chrome.scripting.executeScript({ target, world: 'MAIN', func: injectUpdate, args: [HOOK_NAME] })
    }

    const handleActivated = ({ tabId: activatedTabId, windowId: activatedWindowId }: chrome.tabs.OnActivatedInfo) => {
      if (windowId !== undefined && activatedWindowId !== windowId) return
      attach(activatedTabId)
    }

    const handleUpdated = (updatedTabId: number, changeInfo: chrome.tabs.OnUpdatedInfo) => {
      // 当前标签页完成导航后页面钩子会重建，重新标记面板打开并拉取全量状态
      if (updatedTabId !== currentTabId || changeInfo.status !== 'complete') return
      const target = { tabId: updatedTabId, allFrames: true }
      void chrome.scripting.executeScript({ target, world: 'MAIN', func: injectOpenDevtools, args: [HOOK_NAME] })
      void chrome.scripting.executeScript({ target, world: 'MAIN', func: injectUpdate, args: [HOOK_NAME] })
    }

    // 面板关闭时复位页面里的打开标记
    const handlePageHide = () => {
      if (currentTabId !== undefined) closeHook(currentTabId)
    }

    chrome.tabs.onActivated.addListener(handleActivated)
    chrome.tabs.onUpdated.addListener(handleUpdated)
    window.addEventListener('pagehide', handlePageHide)
    window.addEventListener('beforeunload', handlePageHide)

    void chrome.tabs.query({ active: true, currentWindow: true }).then(tabs => {
      const activeTab = tabs[0]
      if (activeTab?.id === undefined) return
      windowId = activeTab.windowId
      if (currentTabId === undefined) attach(activeTab.id)
    })

    return () => {
      disposed = true
      chrome.tabs.onActivated.removeListener(handleActivated)
      chrome.tabs.onUpdated.removeListener(handleUpdated)
      window.removeEventListener('pagehide', handlePageHide)
      window.removeEventListener('beforeunload', handlePageHide)
      detach()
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
