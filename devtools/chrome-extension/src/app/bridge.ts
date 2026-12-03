/**
 * 面板宿主桥接：App 只依赖该接口，不直接触碰 chrome.devtools，
 * 以便同一套 UI 同时运行在 DevTools 面板（inspectedWindow.eval）
 * 与 Side Panel（chrome.scripting 主世界注入）两种宿主中。
 */
export interface PanelBridge {
  /** 选中字段时，把字段或表单实例挂到被检查页面的 window.$vm */
  setVm: (fieldPath: string, formId: string) => void
}
