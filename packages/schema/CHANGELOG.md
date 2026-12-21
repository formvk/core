# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [1.2.0-beta.20](https://github.com/formvk/core/compare/v1.2.0-beta.19...v1.2.0-beta.20) (2026-12-21)

### Performance Improvements

- 添加纯函数标记以优化编译效果 ([1185b6d](https://github.com/formvk/core/commit/1185b6d10dd7737021ca7d997c56ad2e3b8628a3))

# [1.2.0-beta.19](https://github.com/formvk/core/compare/v1.2.0-beta.18...v1.2.0-beta.19) (2026-12-11)

### Bug Fixes

- 兼容 React 19 生产构建无 _owner 属性的情况 ([4102806](https://github.com/formvk/core/commit/41028063ad7cc03b0ec8cbba3e2de85315ca3bcf))

### Features

- 新增 useIsomorphicLayoutEffect 适配 SSR 场景 ([3220207](https://github.com/formvk/core/commit/3220207e8c773ed3b967f7cffbab4b2eaa02e97a))
- **devtools:** 改为按需注入脚本，移除全局常驻注入逻辑 ([8342102](https://github.com/formvk/core/commit/83421029e5cabebe9e9c21c259ca22dd021d49f2))

# [1.2.0-beta.18](https://github.com/formvk/core/compare/v1.2.0-beta.17...v1.2.0-beta.18) (2026-12-08)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.17](https://github.com/formvk/core/compare/v1.2.0-beta.16...v1.2.0-beta.17) (2026-12-08)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.16](https://github.com/formvk/core/compare/v1.2.0-beta.15...v1.2.0-beta.16) (2026-12-08)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.15](https://github.com/formvk/core/compare/v1.2.0-beta.14...v1.2.0-beta.15) (2026-12-07)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.14](https://github.com/formvk/core/compare/v1.2.0-beta.13...v1.2.0-beta.14) (2026-12-03)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.13](https://github.com/formvk/core/compare/v1.2.0-beta.12...v1.2.0-beta.13) (2026-12-03)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.12](https://github.com/formvk/core/compare/v1.2.0-beta.11...v1.2.0-beta.12) (2026-12-02)

### Features

- **schema:** 新增 schema.get 方法递归过滤未编译的表达式 ([63ffb3a](https://github.com/formvk/core/commit/63ffb3a176f15ce86f224481c29617f6a871191d))

# [1.2.0-beta.11](https://github.com/formvk/core/compare/v1.2.0-beta.10...v1.2.0-beta.11) (2026-12-01)

### Features

- 为 autorun 新增 memo 和 effect 方法，扩展响应式能力 ([f92a2ad](https://github.com/formvk/core/commit/f92a2ade069aa6a8db8496026b5845b35810b40a))

# [1.2.0-beta.10](https://github.com/formvk/core/compare/v1.2.0-beta.9...v1.2.0-beta.10) (2026-12-01)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.9](https://github.com/formvk/core/compare/v1.2.0-beta.8...v1.2.0-beta.9) (2026-12-01)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.8](https://github.com/formvk/core/compare/v1.2.0-beta.7...v1.2.0-beta.8) (2026-11-30)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.7](https://github.com/formvk/core/compare/v1.2.0-beta.6...v1.2.0-beta.7) (2026-11-30)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.6](https://github.com/formvk/core/compare/v1.2.0-beta.5...v1.2.0-beta.6) (2026-11-30)

### Bug Fixes

- **schema:** 修复递归类型展开导致的 TS2589 错误 ([b42ec6e](https://github.com/formvk/core/commit/b42ec6e7a51e17482aa7af4adf17a3d1ee462aad))

# [1.2.0-beta.5](https://github.com/formvk/core/compare/v1.2.0-beta.4...v1.2.0-beta.5) (2026-11-30)

### Features

- **schema:** 支持数组 items 为元组类型，新增相关类型定义和测试 ([2a3b675](https://github.com/formvk/core/commit/2a3b6752d16e426b23ac2039eab8600a9e8e2db2))

# [1.2.0-beta.4](https://github.com/formvk/core/compare/v1.2.0-beta.3...v1.2.0-beta.4) (2026-11-20)

### Features

- **schema:** 添加 never 组件映射的类型安全降级处理 ([547c195](https://github.com/formvk/core/commit/547c195ac872ab1a27dca176741ffccff02e5069))

# [1.2.0-beta.3](https://github.com/formvk/core/compare/v1.2.0-beta.2...v1.2.0-beta.3) (2026-11-19)

### Features

- **vue:** 统一 Vue 字段组件使用 v-model 契约 ([07a6f1a](https://github.com/formvk/core/commit/07a6f1a1341ce1948bfc38a03e6b7a149b9efd13))

# [1.2.0-beta.2](https://github.com/formvk/core/compare/v1.2.0-beta.1...v1.2.0-beta.2) (2026-11-19)

**Note:** Version bump only for package @formvk/schema

# [1.2.0-beta.1](https://github.com/formvk/core/compare/v1.2.0-beta.0...v1.2.0-beta.1) (2026-11-18)

### Bug Fixes

- 新增数组稳定键 recordKey 支持，优化数组行组件复用 ([e926b63](https://github.com/formvk/core/commit/e926b634226c8bc837d1271cf9aa40f08aa05ce9))

# [1.2.0-beta.0](https://github.com/formvk/core/compare/v1.1.1...v1.2.0-beta.0) (2026-11-17)

**Note:** Version bump only for package @formvk/schema

## [1.1.1](https://github.com/formvk/core/compare/v1.1.0...v1.1.1) (2026-11-17)

**Note:** Version bump only for package @formvk/schema

# [1.1.0](https://github.com/formvk/core/compare/v1.0.0...v1.1.0) (2026-11-16)

### Features

- 为所有包添加中英双语 README 文件并导出 reactive-react 包 ([22f7b77](https://github.com/formvk/core/commit/22f7b7751e636d4aa8fbc844ec9b286414d4a14f))
- **schema:** 为 createSchema 增加显式值类型注入的重载 ([d6322b6](https://github.com/formvk/core/commit/d6322b65405bb8ac8b731320c6e5089276345769))
- **schema:** 重构 fragment 类型系统，完善泛型与类型推断规则 ([10fa8ee](https://github.com/formvk/core/commit/10fa8eee823089daeab7b60218abbaf25e802f07))

# @formvk/schema

## 1.0.0

### Major Changes

- 65c066c: 添加readme.md文档

### Patch Changes

- Updated dependencies [65c066c]
  - @formvk/core@1.0.0
  - @formvk/reactive@1.0.0
  - @formvk/shared@1.0.0
