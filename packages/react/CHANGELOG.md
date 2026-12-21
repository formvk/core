# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [1.2.0-beta.20](https://github.com/formvk/core/compare/v1.2.0-beta.19...v1.2.0-beta.20) (2026-12-21)

### Features

- 实现 scope 懒合并，保留原型链与响应式更新 ([860143e](https://github.com/formvk/core/commit/860143e4660e82bd40c7c9c6c8b81ba07e12ecb1))

### Performance Improvements

- 添加纯函数标记以优化编译效果 ([1185b6d](https://github.com/formvk/core/commit/1185b6d10dd7737021ca7d997c56ad2e3b8628a3))

# [1.2.0-beta.19](https://github.com/formvk/core/compare/v1.2.0-beta.18...v1.2.0-beta.19) (2026-12-11)

### Bug Fixes

- 兼容 React 19 生产构建无 _owner 属性的情况 ([4102806](https://github.com/formvk/core/commit/41028063ad7cc03b0ec8cbba3e2de85315ca3bcf))

### Features

- 新增 useIsomorphicLayoutEffect 适配 SSR 场景 ([3220207](https://github.com/formvk/core/commit/3220207e8c773ed3b967f7cffbab4b2eaa02e97a))
- **devtools:** 改为按需注入脚本，移除全局常驻注入逻辑 ([8342102](https://github.com/formvk/core/commit/83421029e5cabebe9e9c21c259ca22dd021d49f2))

# [1.2.0-beta.18](https://github.com/formvk/core/compare/v1.2.0-beta.17...v1.2.0-beta.18) (2026-12-08)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.17](https://github.com/formvk/core/compare/v1.2.0-beta.16...v1.2.0-beta.17) (2026-12-08)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.16](https://github.com/formvk/core/compare/v1.2.0-beta.15...v1.2.0-beta.16) (2026-12-08)

### Features

- 新增 markRaw 工具并标记核心类为原始对象 ([469dbfc](https://github.com/formvk/core/commit/469dbfcf2fc63a353045a42f38b9bdc1eec30161))
- 新增表格弹窗模型上下文及递增加载模式 ([303d444](https://github.com/formvk/core/commit/303d44479fc2330ef8d92867ab98e4a67e43a3d2))

# [1.2.0-beta.15](https://github.com/formvk/core/compare/v1.2.0-beta.14...v1.2.0-beta.15) (2026-12-07)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.14](https://github.com/formvk/core/compare/v1.2.0-beta.13...v1.2.0-beta.14) (2026-12-03)

### Bug Fixes

- **react:** 修复无默认插槽时覆盖 componentProps.children 的问题 ([7ca1beb](https://github.com/formvk/core/commit/7ca1beb8af2c2c643f992bffcc5a5ef7775f14ea))

# [1.2.0-beta.13](https://github.com/formvk/core/compare/v1.2.0-beta.12...v1.2.0-beta.13) (2026-12-03)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.12](https://github.com/formvk/core/compare/v1.2.0-beta.11...v1.2.0-beta.12) (2026-12-02)

### Features

- 新增 useExpressionScope 钩子及相关文档和测试 ([8416341](https://github.com/formvk/core/commit/841634175e6da337181a46b397348aa0fdae8207))

# [1.2.0-beta.11](https://github.com/formvk/core/compare/v1.2.0-beta.10...v1.2.0-beta.11) (2026-12-01)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.10](https://github.com/formvk/core/compare/v1.2.0-beta.9...v1.2.0-beta.10) (2026-12-01)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.9](https://github.com/formvk/core/compare/v1.2.0-beta.8...v1.2.0-beta.9) (2026-12-01)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.8](https://github.com/formvk/core/compare/v1.2.0-beta.7...v1.2.0-beta.8) (2026-11-30)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.7](https://github.com/formvk/core/compare/v1.2.0-beta.6...v1.2.0-beta.7) (2026-11-30)

### Bug Fixes

- 修复 context 缺失时引用变化导致下游 useMemo 击穿的问题 ([5c7949e](https://github.com/formvk/core/commit/5c7949e2fe30aa8bc93eeec0674df5a6a3814969))

# [1.2.0-beta.6](https://github.com/formvk/core/compare/v1.2.0-beta.5...v1.2.0-beta.6) (2026-11-30)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.5](https://github.com/formvk/core/compare/v1.2.0-beta.4...v1.2.0-beta.5) (2026-11-30)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.4](https://github.com/formvk/core/compare/v1.2.0-beta.3...v1.2.0-beta.4) (2026-11-20)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.3](https://github.com/formvk/core/compare/v1.2.0-beta.2...v1.2.0-beta.3) (2026-11-19)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.2](https://github.com/formvk/core/compare/v1.2.0-beta.1...v1.2.0-beta.2) (2026-11-19)

**Note:** Version bump only for package @formvk/react

# [1.2.0-beta.1](https://github.com/formvk/core/compare/v1.2.0-beta.0...v1.2.0-beta.1) (2026-11-18)

### Bug Fixes

- 新增数组稳定键 recordKey 支持，优化数组行组件复用 ([e926b63](https://github.com/formvk/core/commit/e926b634226c8bc837d1271cf9aa40f08aa05ce9))

# [1.2.0-beta.0](https://github.com/formvk/core/compare/v1.1.1...v1.2.0-beta.0) (2026-11-17)

**Note:** Version bump only for package @formvk/react

## [1.1.1](https://github.com/formvk/core/compare/v1.1.0...v1.1.1) (2026-11-17)

### Bug Fixes

- **react:** 修复插槽传递方式，将slots改为同名props传递 ([4c0f4ba](https://github.com/formvk/core/commit/4c0f4bab47023b857bda0c05133fce10fb93c462))

# [1.1.0](https://github.com/formvk/core/compare/v1.0.0...v1.1.0) (2026-11-16)

### Features

- 为所有包添加中英双语 README 文件并导出 reactive-react 包 ([22f7b77](https://github.com/formvk/core/commit/22f7b7751e636d4aa8fbc844ec9b286414d4a14f))
- **schema:** 为 createSchema 增加显式值类型注入的重载 ([d6322b6](https://github.com/formvk/core/commit/d6322b65405bb8ac8b731320c6e5089276345769))

# @formvk/react

## 1.0.0

### Major Changes

- 65c066c: 添加readme.md文档

### Patch Changes

- Updated dependencies [65c066c]
  - @formvk/core@1.0.0
  - @formvk/reactive@1.0.0
  - @formvk/reactive-react@1.0.0
  - @formvk/schema@1.0.0
  - @formvk/shared@1.0.0
