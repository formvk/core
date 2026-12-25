import type { UnpluginInstance } from 'unplugin'

import { FormvkPlugins } from './index'

const vite: UnpluginInstance<undefined, false>['vite'] = FormvkPlugins.vite

export default vite
