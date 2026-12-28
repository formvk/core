import vueJsx from '@vitejs/plugin-vue-jsx'
import { defineConfig, lazyPlugins } from 'vite-plus'

import { stripComponentLess } from '../../scripts/shadcn-pack'

export default defineConfig({
  plugins: lazyPlugins(() => [vueJsx()]),
  pack: {
    entry: 'src/index.ts',
    unbundle: true,
    format: ['esm'],
    dts: { tsconfig: './tsconfig.build.json' },
    sourcemap: true,
    minify: false,
    target: 'esnext',
    platform: 'browser',
    plugins: [stripComponentLess(), vueJsx()],
  },
  test: {
    globals: true,
    environment: 'happy-dom',
  },
})
