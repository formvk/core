import { createUnplugin } from 'unplugin'

import { transformCode } from './transform'

export { transformCode } from './transform'
export type { ITransformResult } from './transform'

const JS_LIKE_EXTENSIONS = /\.[cm]?[jt]sx?(?:$|\?)/

/**
 * 让被 `observer` 包裹的组件跳过 React Compiler：
 * 在编译前给 `observer(...)` 的函数注入 `'use no memo'` 指令。
 */
export const FormvkPlugins = createUnplugin<undefined, false>(() => ({
  name: 'formvk-react-compiler',
  // 必须早于 React Compiler 执行，先写入指令，编译器才会跳过对应组件
  enforce: 'pre',
  transform: {
    filter: {
      id: {
        include: [JS_LIKE_EXTENSIONS],
        exclude: [/node_modules/, /\.d\.[cm]?ts$/],
      },
    },
    handler(code, id) {
      return transformCode(code, id)
    },
  },
}))

export default FormvkPlugins
