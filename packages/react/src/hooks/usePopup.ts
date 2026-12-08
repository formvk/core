import type { PopupModel } from '@formvk/models'

import { createContextHook } from '../hocs'

/** 弹窗模型上下文 */
export const [PopupProvider, usePopup] = createContextHook<PopupModel>('Popup')
