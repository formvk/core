import { defineConfig } from 'vite'

/**
 * backend（MAIN 世界）配置。
 * 与 content 同理，IIFE 单入口、零 import，运行在页面主世界安装全局调试钩子。
 */
export default defineConfig({
  build: {
    outDir: new URL('./dist', import.meta.url).pathname,
    emptyOutDir: false,
    rolldownOptions: {
      input: new URL('./src/extension/backend.ts', import.meta.url).pathname,
      output: {
        format: 'iife',
        entryFileNames: 'js/backend.js',
      },
    },
  },
})
