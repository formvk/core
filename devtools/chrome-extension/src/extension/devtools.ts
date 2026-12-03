import { HOOK_NAME } from '../shared/messages'

/**
 * devtools_page 入口：轮询被检查页面是否存在 formvk 表单实例，
 * 检测到后才创建 Formvk 面板，避免在无关页面空置一个 Tab。
 */
let created = false
let loadCheckInterval: ReturnType<typeof setInterval>

const createPanel = () => {
  if (created) return
  chrome.devtools.inspectedWindow.eval(
    `window.${HOOK_NAME} && window.${HOOK_NAME}.hasFormvkInstance`,
    (hasFormvk: boolean) => {
      if (!hasFormvk || created) return
      created = true
      clearInterval(loadCheckInterval)
      chrome.devtools.panels.create('Formvk', 'icons/128x128.png', 'devpanel.html', () => {})
    }
  )
}

loadCheckInterval = setInterval(createPanel, 1000)
createPanel()
