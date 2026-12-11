import { INJECT_SOURCE } from '../shared/messages'

const CONTENT_FLAG = '__FORMVK_CONTENT_SCRIPT_INSTALLED__'

/**
 * content script 运行在扩展隔离世界，可访问 chrome.runtime，但读不到页面主世界的 JS 对象。
 * 这里只做桥接：把 backend 通过 window.postMessage 发出的图数据转发给 background service worker。
 * 按需注入会在同一页面重复执行本文件，用 window 标记保证监听器只挂一次。
 */
if (!(window as unknown as Record<string, unknown>)[CONTENT_FLAG]) {
  ;(window as unknown as Record<string, unknown>)[CONTENT_FLAG] = true
  window.addEventListener(
    'message',
    event => {
      // 只接受当前 window 发出的消息，避免同页 iframe 伪造 backend 消息
      if (event.source !== window) return
      const { source, ...payload } = event.data ?? {}
      if (source === INJECT_SOURCE) {
        void chrome.runtime
          .sendMessage({
            source,
            ...payload,
          })
          .catch(() => {})
      }
    },
    false
  )
}
