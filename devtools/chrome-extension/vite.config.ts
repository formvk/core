import { crx } from '@crxjs/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig, lazyPlugins } from 'vite-plus'

import { manifest } from './manifest.config.ts'

/**
 * 单一构建配置：@crxjs 以 manifest 为入口编排全部 HTML 页面、service worker 与 content script。
 * root / publicDir / outDir 全部沿用 Vite 默认（分别为包根、./public、./dist），
 * HTML 入口放在包根与 src 同级，TS/TSX 源码收敛在 src 下。
 * content / backend 通过 standaloneFiles 构建为无 loader、零 import 的自包含 IIFE。
 */
export default defineConfig({
  plugins: lazyPlugins(() => [
    react(),
    crx({
      manifest,
      contentScripts: {
        standaloneFiles: ['src/extension/content.ts', 'src/extension/backend.ts'],
      },
    }),
  ]),
  build: {
    rolldownOptions: {
      input: {
        // devpanel 仅由 devtools.ts 在运行时经 chrome.devtools.panels.create 引用，
        // 不在 manifest 中，crxjs 不会自动收录，需显式声明为额外 HTML 入口
        devpanel: new URL('./devpanel.html', import.meta.url).pathname,
      },
    },
  },
})
