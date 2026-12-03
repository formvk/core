import { defineManifest } from '@crxjs/vite-plugin'

/**
 * 扩展清单的唯一事实来源，@crxjs 据此驱动整个构建并产出 dist/manifest.json。
 * 路径相对 Vite root（包根）解析：HTML 入口与 src 同级放在包根，故用裸文件名；
 * 脚本位于 src/extension 下，带 src 前缀。icons 在 public 目录，原样拷贝到 dist 且不做哈希。
 * 产物 HTML 与 icons 均落在 dist 根，与 devtools.ts 中硬编码的运行时路径（devpanel.html、icons/*）对齐。
 */
export const manifest = defineManifest({
  manifest_version: 3,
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
  content_scripts: [
    {
      matches: ['<all_urls>'],
      js: ['src/extension/content.ts'],
      run_at: 'document_start',
      all_frames: true,
    },
    {
      matches: ['<all_urls>'],
      js: ['src/extension/backend.ts'],
      run_at: 'document_start',
      all_frames: true,
      // backend 运行在页面主世界安装全局钩子，必须是零 import 的自包含 IIFE
      world: 'MAIN',
    },
  ],
  devtools_page: 'devtools.html',
  side_panel: {
    default_path: 'sidepanel.html',
  },
  permissions: ['scripting', 'sidePanel'],
  host_permissions: ['file://*/*', 'http://*/*', 'https://*/*'],
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;",
  },
})
