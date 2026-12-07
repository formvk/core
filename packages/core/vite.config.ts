import swc from '@rollup/plugin-swc'
import { defineConfig, withFilter, lazyPlugins } from 'vite-plus'

const swcPlugin = () =>
  withFilter(
    swc({
      swc: {
        jsc: {
          parser: { syntax: 'typescript', decorators: true },
          transform: {
            legacyDecorator: false,
            decoratorVersion: '2023-11',
          },
          externalHelpers: true,
        },
      },
    }),
    {
      transform: { code: /^\s*@[\w$.]+/m },
    }
  )

export default defineConfig({
  // rolldown/oxc 不会降级 accessor 与标准装饰器，这里用 swc 提前转换
  plugins: lazyPlugins(() => [swcPlugin()]),
  pack: {
    entry: 'src/index.ts',
    format: ['esm'],
    dts: { tsconfig: './tsconfig.build.json' },
    sourcemap: true,
    minify: false,
    target: 'esnext',
    platform: 'browser',
    plugins: [swcPlugin()],
  },
})
