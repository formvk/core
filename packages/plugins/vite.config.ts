import { defineConfig } from 'vite-plus'

export default defineConfig({
  pack: {
    entry: [
      'src/index.ts',
      'src/vite.ts',
      'src/webpack.ts',
      'src/rspack.ts',
      'src/rollup.ts',
      'src/rolldown.ts',
      'src/esbuild.ts',
    ],
    format: ['esm'],
    dts: { tsconfig: './tsconfig.build.json' },
    sourcemap: true,
    minify: false,
    target: 'esnext',
    platform: 'node',
    fixedExtension: false,
  },
  test: {
    globals: true,
    environment: 'node',
  },
})
