import { createSchemaOptions } from '@formvk/vue'

import '../tailwind.css'
import './demo.css'
import ArrayItems from './ArrayItems.vue'
import Checkbox from './Checkbox.vue'
import FormItem from './FormItem.vue'
import Input from './Input.vue'
import PerfRows from './PerfRows.vue'
import Select from './Select.vue'
import Textarea from './Textarea.vue'

/**
 * 扁平 name → component 映射：
 * 传给 createSchemaOptions 推断 fragment 类型，未声明分类的组件默认按 field 处理；
 * ArrayItems 属于数组组件，FormItem 属于无值组件（decorator），
 * 分别通过工厂的 arrayComponents / voidComponents 组件 map 单独归类并自动合并进运行时映射。
 */
export const components = {
  Input,
  Select,
  Checkbox,
  Textarea,
}

/** 常规 demo 共用的 OptionsProvider 与 fragment，避免每个 demo 各写一份 createSchemaOptions */
export const { OptionsProvider, fragment } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { ArrayItems },
  defaultDecorator: 'FormItem',
})

/** 性能 demo 专用：用 Rows 渲染行级 memo 组件，不设置默认 decorator */
export const { OptionsProvider: PerfOptionsProvider, fragment: perfFragment } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { Rows: PerfRows },
})

export { ArrayItems, Checkbox, Input, PerfRows, Select, Textarea, FormItem }
