import type { UnpluginInstance } from 'unplugin'

import { FormvkPlugins } from './index'

const rspack: UnpluginInstance<undefined, false>['rspack'] = FormvkPlugins.rspack

export default rspack
