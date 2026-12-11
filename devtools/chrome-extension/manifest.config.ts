import { defineManifest } from '@crxjs/vite-plugin'

/**
 * 扩展清单的唯一事实来源，@crxjs 据此驱动整个构建并产出 dist/manifest.json。
 * 路径相对 Vite root（包根）解析：HTML 入口与 src 同级放在包根，故用裸文件名；
 * 脚本位于 src/extension 下，带 src 前缀。icons 在 public 目录，原样拷贝到 dist 且不做哈希。
 */
export const manifest = defineManifest({
  manifest_version: 3,
  // side_panel 需要 Chrome 114+
  minimum_chrome_version: '116',
  name: 'Formvk DevTools',
  short_name: 'Formvk DevTools',
  version: '0.1.0',
  description: "Formvk DevTools for debugging application's form state changes.",
  homepage_url: 'https://github.com/formvk/core',
  icons: {
    '16': 'icons/16x16.png',
    '48': 'icons/48x48.png',
    '128': 'icons/128x128.png',
  },
  action: {
    default_icon: 'icons/128x128.png',
    default_title: 'Formvk DevTools',
    default_popup: 'popup.html',
  },
  background: {
    service_worker: 'src/extension/background.ts',
    type: 'module',
  },
  // 说明：以下两条仅作为构建入口，让 crxjs 产出稳定的 IIFE 产物（src/extension/*.js）。
  // matches 指向保留域名，不会命中任何真实页面；运行时由面板/弹窗通过 chrome.scripting 按需注入。
  // 不使用 content_scripts + <all_urls> 常驻注入，也不申请 file:// 等主机权限。
  content_scripts: [
    {
      matches: ['https://formvk-devtools.invalid/*'],
      js: ['src/extension/content.ts'],
      run_at: 'document_start',
      all_frames: true,
    },
    {
      matches: ['https://formvk-devtools.invalid/*'],
      js: ['src/extension/backend.ts'],
      run_at: 'document_start',
      all_frames: true,
      world: 'MAIN',
    },
  ],
  side_panel: {
    default_path: 'sidepanel.html',
  },
  // 按需注入：content/backend 由面板或弹窗通过 chrome.scripting.executeScript 注入当前标签页，
  // 不再用 content_scripts 常驻所有页面，也不申请 file:// 等主机权限
  permissions: ['activeTab', 'scripting', 'sidePanel'],
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;",
  },
})
