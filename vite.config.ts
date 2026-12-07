import swc from '@rollup/plugin-swc'
import { defineConfig, withFilter } from 'vite-plus'

export default defineConfig({
  plugins: [
    withFilter(
      swc({
        swc: {
          jsc: {
            parser: { syntax: 'typescript', decorators: true },
            transform: {
              decoratorVersion: '2023-11',
            },
          },
        },
      }),
      // 仅当文件包含装饰器时才运行此转换
      { transform: { code: /^\s*@[\w$.]+/m } }
    ),
  ],
  fmt: {
    printWidth: 120,
    tabWidth: 2,
    useTabs: false,
    singleQuote: true,
    semi: false,
    trailingComma: 'es5',
    bracketSpacing: true,
    arrowParens: 'avoid',
    sortImports: true,
    sortPackageJson: true,
    ignorePatterns: ['**/dist/**', '**/vendor/**'],
  },
  lint: {
    plugins: ['eslint', 'typescript', 'import'],
    env: {
      browser: true,
    },
    ignorePatterns: ['**/dist/**', '**/vendor/**'],
    rules: {
      'typescript/consistent-type-imports': 'warn',
      'typescript/no-explicit-any': 'warn',
      'eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      // 合并同源重复 import（自动修复需 vp lint --fix-dangerously）
      'import/no-duplicates': 'warn',
      'vite-plus/prefer-vite-plus-imports': 'error',
    },
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    options: { typeAware: true, typeCheck: true },
  },
  staged: {
    '*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}': ['vp lint --fix', 'vp fmt'],
    '*.{json,jsonc,md,mdx,css,less,scss,html,yml,yaml}': ['vp fmt'],
  },
  test: {
    exclude: ['**/node_modules/**', '**/dist/**', '**/vendor/**'],
    projects: ['packages/*'],
    // Node 的默认 locale 取自 LC_ALL/LANG，中文环境下 validator 会默认加载 zh-CN；
    // 这里把测试 worker 固定为英文环境，保证本地结果与 CI / 英文机器一致
    env: {
      LC_ALL: 'en_US.UTF-8',
      LANG: 'en_US.UTF-8',
    },
  },
})
