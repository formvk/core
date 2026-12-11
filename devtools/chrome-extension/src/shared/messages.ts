/**
 * 扩展三层上下文（主世界 backend / 隔离世界 content / 侧边栏面板）之间的消息约定。
 * 主世界与 content script 之间走 window.postMessage，content 与面板之间走 chrome.runtime。
 */

/** 主世界挂到全局的调试钩子名，与 @formvk/core 中 Form.onMount/onUnmount 读取的键保持一致 */
export const HOOK_NAME = '__FORMVK_DEV_TOOLS_HOOK__' as const

/** window.postMessage 的来源标记，content script 只转发该来源的消息 */
export const INJECT_SOURCE = '@formvk-devtools-inject-script'

/** 侧边栏面板与 background service worker 建立长连接的端口名 */
export const PANEL_CONNECTION = '@formvk-devtools-panel-script'

/**
 * crxjs standaloneFiles 的稳定产物路径。
 * 扩展采用按需注入：面板/弹窗打开时用 chrome.scripting.executeScript 注入，
 * 不再通过 manifest.content_scripts 常驻所有页面。
 */
export const CONTENT_SCRIPT_FILE = 'src/extension/content.js'
export const BACKEND_SCRIPT_FILE = 'src/extension/backend.js'

export type DevtoolsMessageType = 'init' | 'install' | 'update' | 'uninstall'

export interface DevtoolsMessage {
  source: typeof INJECT_SOURCE
  type: DevtoolsMessageType
  /** Form 实例 id */
  id?: string
  /** JSON.stringify 后的 form graph，避免跨上下文传递响应式代理 */
  graph?: string
}

/**
 * 主世界调试钩子挂到 window 后的对外形状。
 * popup / sidepanel 的注入脚本只消费这几个成员，表单实例的内部结构留在 backend 内。
 */
export interface FormvkHook {
  hasFormvkInstance: boolean
  store: Record<string, unknown>
  openDevtools: () => void
  closeDevtools: () => void
  update: () => void
  setVm: (fieldPath: string, formId: string) => void
}

declare global {
  interface Window {
    [HOOK_NAME]?: FormvkHook
    /** backend 暴露到控制台的当前选中字段/表单实例，供开发者手动检视 */
    $vm?: unknown
  }
}
