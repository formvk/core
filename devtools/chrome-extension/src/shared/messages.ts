/**
 * 扩展三层上下文（主世界 backend / 隔离世界 content / devtools 面板）之间的消息约定。
 * 主世界与 content script 之间走 window.postMessage，content 与面板之间走 chrome.runtime。
 */

/** 主世界挂到全局的调试钩子名，与 @formvk/core 中 Form.onMount/onUnmount 读取的键保持一致 */
export const HOOK_NAME = '__FORMVK_DEV_TOOLS_HOOK__'

/** window.postMessage 的来源标记，content script 只转发该来源的消息 */
export const INJECT_SOURCE = '@formvk-devtools-inject-script'

/** devtools 面板与 background service worker 建立长连接的端口名 */
export const PANEL_CONNECTION = '@formvk-devtools-panel-script'

export type DevtoolsMessageType = 'init' | 'install' | 'update' | 'uninstall'

export interface DevtoolsMessage {
  source: typeof INJECT_SOURCE
  type: DevtoolsMessageType
  /** Form 实例 id */
  id?: string
  /** JSON.stringify 后的 form graph，避免跨上下文传递响应式代理 */
  graph?: string
}
