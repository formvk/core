import type { PopupModel } from '@formvk/models'

import { createGetterHook } from '../hocs'

/** 弹窗模型上下文 */
export const [PopupProvider, usePopup] = createGetterHook<PopupModel>('Popup')
