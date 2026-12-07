import { defineConfig } from 'vite-plus'

export default defineConfig({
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
})
