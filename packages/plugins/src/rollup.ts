import type { UnpluginInstance } from 'unplugin'

import { FormvkPlugins } from './index'

const rollup: UnpluginInstance<undefined, false>['rollup'] = FormvkPlugins.rollup

export default rollup
