import type { UnpluginInstance } from 'unplugin'

import { FormvkPlugins } from './index'

const esbuild: UnpluginInstance<undefined, false>['esbuild'] = FormvkPlugins.esbuild

export default esbuild
