import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

import '../app/theme.css'
import '../app/popup.css'
import { BACKEND_SCRIPT_FILE, CONTENT_SCRIPT_FILE, HOOK_NAME } from '../shared/messages'

/**
 * 工具栏弹窗：展示当前标签页是否检测到 formvk 表单。
 * 命中表单时提供按钮，经 sidePanel API 在用户手势下直接打开侧边栏面板。
 */
function Popup() {
  const [hasInstance, setHasInstance] = useState<boolean | null>(null)
  const [tabId, setTabId] = useState<number | undefined>()
  const [openError, setOpenError] = useState('')

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      const activeTabId = tabs[0]?.id
      setTabId(activeTabId)
      if (activeTabId === undefined) {
        setHasInstance(false)
        return
      }
      const target = { tabId: activeTabId, allFrames: true }
      // 按需注入：扩展不再常驻页面脚本，先注入再检测
      void (async () => {
        await chrome.scripting.executeScript({ target, files: [CONTENT_SCRIPT_FILE] }).catch(() => {})
        await chrome.scripting.executeScript({ target, files: [BACKEND_SCRIPT_FILE], world: 'MAIN' }).catch(() => {})
        chrome.scripting.executeScript(
          {
            target,
            // 钩子由 MAIN 世界的 backend 挂到页面 window 上，必须在主世界执行才能读到
            world: 'MAIN',
            func: (hookName: typeof HOOK_NAME) => Boolean(window[hookName]?.hasFormvkInstance),
            args: [HOOK_NAME],
          },
          results => {
            // chrome:// 等受限页面不允许内容脚本注入，此时按未检测到处理
            if (chrome.runtime.lastError || !results) {
              setHasInstance(false)
              return
            }
            // 任意 frame（含 iframe 中的 demo）检测到表单即视为命中
            setHasInstance(results.some(item => item.result === true))
          }
        )
      })()
    })
  }, [])

  // 必须在点击手势的同步调用栈内触发，tabId 已在挂载时备好，不插入前置 await
  const handleOpenPanel = () => {
    if (tabId === undefined) return
    chrome.sidePanel
      .open({ tabId })
      .then(() => window.close())
      .catch((error: Error) => setOpenError(error.message))
  }

  return (
    <div className="fv-popup">
      <div className="fv-popup__brand">
        <img src="icons/128x128.png" alt="Formvk" className="fv-popup__logo" />
        <span>Formvk DevTools</span>
      </div>
      {hasInstance === null ? (
        <p className="fv-popup__text">检测中…</p>
      ) : hasInstance ? (
        <>
          <p className="fv-popup__text fv-popup__text--ok">已检测到表单实例。</p>
          <button type="button" className="fv-popup__action" onClick={handleOpenPanel}>
            在侧边栏中打开 Formvk
          </button>
          {openError && <p className="fv-popup__text fv-popup__text--error">{openError}</p>}
        </>
      ) : (
        <p className="fv-popup__text">当前页面未检测到 formvk 表单。</p>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Popup />)
