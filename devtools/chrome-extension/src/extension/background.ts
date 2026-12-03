import type { DevtoolsMessage } from '../shared/messages'
import { PANEL_CONNECTION } from '../shared/messages'

/**
 * background service worker 是 content script 与 devtools 面板之间的中转：
 * - 面板通过长连接注册自己关心的 tabId
 * - content script 的每条消息按 sender.tab.id 路由到对应面板
 */
const connections = new Map<number, chrome.runtime.Port>()

chrome.runtime.onConnect.addListener((port: chrome.runtime.Port) => {
  if (port.name !== PANEL_CONNECTION) return

  const extensionListener = (message: { name: string; tabId: number }) => {
    // 初始连接消息不携带 tab 信息，需要面板显式上报
    if (message.name === 'init') {
      connections.set(message.tabId, port)
    }
  }

  port.onMessage.addListener(extensionListener)

  port.onDisconnect.addListener((disconnectedPort: chrome.runtime.Port) => {
    disconnectedPort.onMessage.removeListener(extensionListener)
    for (const [tabId, connectedPort] of connections) {
      if (connectedPort === disconnectedPort) {
        connections.delete(tabId)
        break
      }
    }
  })
})

chrome.runtime.onMessage.addListener((request: DevtoolsMessage, sender: chrome.runtime.MessageSender) => {
  const tabId = sender.tab?.id
  if (tabId !== undefined && connections.has(tabId)) {
    connections.get(tabId)!.postMessage(request)
  }
  return true
})
