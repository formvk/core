import { defineConfig } from 'vite-plus'

export default defineConfig({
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
    globals: true,
  },
})
