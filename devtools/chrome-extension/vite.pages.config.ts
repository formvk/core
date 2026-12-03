import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const root = new URL('./src/extension', import.meta.url).pathname

/**
 * 扩展页面与 service worker 配置：
 * popup / devtools / devpanel 三个 HTML 页面与 background 走 ESM，
 * React 运行时以共享 chunk 形式加载（manifest 已声明 service_worker type: module）。
 * root 指向 src/extension 让 HTML 产物扁平化输出到 dist 根，与 manifest 中的引用路径对齐。
 */
export default defineConfig({
  root,
  publicDir: new URL('./public', import.meta.url).pathname,
  plugins: [react()],
  build: {
    outDir: new URL('./dist', import.meta.url).pathname,
    rolldownOptions: {
      input: {
        popup: new URL('./src/extension/popup.html', import.meta.url).pathname,
        devtools: new URL('./src/extension/devtools.html', import.meta.url).pathname,
        devpanel: new URL('./src/extension/devpanel.html', import.meta.url).pathname,
        sidepanel: new URL('./src/extension/sidepanel.html', import.meta.url).pathname,
        background: new URL('./src/extension/background.ts', import.meta.url).pathname,
      },
      output: {
        entryFileNames: 'js/[name].js',
        chunkFileNames: 'js/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
})
