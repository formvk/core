import swc from '@rollup/plugin-swc'
import react from '@vitejs/plugin-react'
import { defineConfig, withFilter, lazyPlugins } from 'vite-plus'

const swcPlugin = () =>
  withFilter(
    swc({
      swc: {
        jsc: {
          parser: { syntax: 'typescript', tsx: true, decorators: true },
          transform: {
            // 使用 2023-11 版标准装饰器；插件默认值是 legacyDecorator: true，需显式关闭
            legacyDecorator: false,
            decoratorVersion: '2023-11',
            react: { runtime: 'automatic' },
          },
        },
      },
    }),
    // 仅当文件包含装饰器时才运行此转换，普通 tsx 的 JSX 交给 @vitejs/plugin-react
    { transform: { code: /^\s*@[\w$.]+/m } }
  )

export default defineConfig({
  // 测试用例中的标准装饰器需要 swc 降级
  plugins: lazyPlugins(() => [react(), swcPlugin()]),
  pack: {
    entry: 'src/index.ts',
    format: ['esm'],
    dts: { tsconfig: './tsconfig.build.json' },
    sourcemap: true,
    minify: false,
    target: 'esnext',
    platform: 'browser',
  },
  test: {
    environment: 'happy-dom',
  },
})
