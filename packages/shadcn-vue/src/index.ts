import { ArrayItems } from './array-items'
import { Checkbox } from './checkbox'
import { FormItem } from './form-item'
import { Input } from './input'
import { RadioGroup } from './radio-group'
import { Select } from './select'
import { Switch } from './switch'
import { Textarea } from './textarea'

export const fieldComponents = { Input, Textarea, Select, RadioGroup, Checkbox, Switch }
export const voidComponents = { FormItem }
export const arrayComponents = { ArrayItems }

export * from './basic-form'
export { Button, type ButtonProps } from './button'
export { DialogPanel, type DialogPanelProps } from './dialog'
export { PreviewText, type PreviewTextProps } from './preview'
export { Textarea, type TextareaProps } from './textarea'
export { Checkbox, type CheckboxProps } from './checkbox'
export { Switch, type SwitchProps } from './switch'
export { RadioGroup, type RadioGroupProps } from './radio-group'
export { ArrayItems, type ArrayItemsProps } from './array-items'
export { Table, type TableAction, type TableColumn, type TablePagination, type TableProps } from './table'
export { Search, type SearchProps } from './search'
export { Popup, type PopupProps } from './popup'
export type { Option, OptionValue } from './options'
