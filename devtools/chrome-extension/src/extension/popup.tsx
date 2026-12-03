import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

import '../app/popup.css'
import { HOOK_NAME } from '../shared/messages'

/**
 * 工具栏弹窗：展示当前标签页是否检测到 formvk 表单，并引导用户打开 DevTools 面板。
 */
function Popup() {
  const [hasInstance, setHasInstance] = useState<boolean | null>(null)

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      const tabId = tabs[0]?.id
      if (tabId === undefined) {
        setHasInstance(false)
        return
      }
      chrome.scripting.executeScript(
        {
          target: { tabId },
          func: (hookName: string) => Boolean((window as any)[hookName]?.hasFormvkInstance),
          args: [HOOK_NAME],
        },
        results => {
          // chrome:// 等受限页面不允许内容脚本注入，此时按未检测到处理
          if (chrome.runtime.lastError || !results) {
            setHasInstance(false)
            return
          }
          setHasInstance(Boolean(results[0]?.result))
        }
      )
    })
  }, [])

  return (
    <div className="fv-popup">
      <div className="fv-popup__brand">
        <img src="icons/128x128.png" alt="Formvk" className="fv-popup__logo" />
        <span>Formvk DevTools</span>
      </div>
      {hasInstance === null ? (
        <p className="fv-popup__text">检测中…</p>
      ) : hasInstance ? (
        <p className="fv-popup__text fv-popup__text--ok">
          已检测到表单实例，请打开浏览器开发者工具切换到 Formvk 面板。
        </p>
      ) : (
        <p className="fv-popup__text">当前页面未检测到 formvk 表单。</p>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Popup />)
