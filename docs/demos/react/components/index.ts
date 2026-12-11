import { createSchemaOptions } from '@formvk/react'

import '../../tailwind.css'
import './demo.css'
import { ArrayItems } from './ArrayItems'
import { Checkbox } from './Checkbox'
import { FormItem } from './FormItem'
import { Input } from './Input'
import { PerfRows } from './PerfRows'
import { Select } from './Select'
import { Textarea } from './Textarea'

/**
 * Flat name → component map: passed to createSchemaOptions for fragment type
 * inference. Unclassified components default to field components; ArrayItems
 * and FormItem are array / void (decorator) components, classified separately
 * via the factory's arrayComponents / voidComponents maps and merged into the
 * runtime map automatically.
 */
export const components = {
  Input,
  Select,
  Checkbox,
  Textarea,
}

/** Shared OptionsProvider / fragment for regular demos */
export const { OptionsProvider, fragment } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { ArrayItems },
  defaultDecorator: 'FormItem',
})

/** Perf demos render rows through the memoized Rows component without a default decorator */
export const { OptionsProvider: PerfOptionsProvider, fragment: perfFragment } = createSchemaOptions({
  components,
  voidComponents: { FormItem },
  arrayComponents: { Rows: PerfRows },
})

export { ArrayItems, Checkbox, Input, PerfRows, Select, Textarea, FormItem }
