import { INJECT_SOURCE } from '../shared/messages'

/**
 * content script 运行在扩展隔离世界，可访问 chrome.runtime，但读不到页面主世界的 JS 对象。
 * 这里只做桥接：把 backend 通过 window.postMessage 发出的图数据转发给 background service worker。
 */
window.addEventListener(
  'message',
  event => {
    const { source, ...payload } = event.data ?? {}
    if (source === INJECT_SOURCE) {
      void chrome.runtime.sendMessage({
        source,
        ...payload,
      })
    }
  },
  false
)
