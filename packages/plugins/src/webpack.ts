import type { UnpluginInstance } from 'unplugin'

import { FormvkPlugins } from './index'

const webpack: UnpluginInstance<undefined, false>['webpack'] = FormvkPlugins.webpack

export default webpack
