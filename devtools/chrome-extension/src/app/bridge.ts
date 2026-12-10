/**
 * 面板宿主桥接：App 只依赖该接口，不直接触碰 chrome API，
 * Side Panel 宿主通过 chrome.scripting 向页面主世界注入钩子。
 */
export interface PanelBridge {
  /** 选中字段时，把字段或表单实例挂到被检查页面的 window.$vm */
  setVm: (fieldPath: string, formId: string) => void
}
