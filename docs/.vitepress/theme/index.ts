import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'

// Demo 级 Tailwind 入口由两套 demo 的 components/index.ts 各自引入：
// docs/demos/components/index.ts（Vue）与 docs/demos/react/components/index.ts（React）。
import './custom.css'

export default {
  extends: DefaultTheme,
} satisfies Theme
