import { defineConfig } from 'vite'

/**
 * content script（隔离世界）配置。
 * content_scripts 不支持 ESM 入口，必须打包成无 import 的自包含 IIFE，
 * 单入口构建并保留 pages 配置已产出的 dist 文件。
 */
export default defineConfig({
  build: {
    outDir: new URL('./dist', import.meta.url).pathname,
    emptyOutDir: false,
    rolldownOptions: {
      input: new URL('./src/extension/content.ts', import.meta.url).pathname,
      output: {
        format: 'iife',
        entryFileNames: 'js/content.js',
      },
    },
  },
})
