export type OptionValue = string | number | boolean
export interface Option {
  value: OptionValue
  label: string
  disabled?: boolean
}
export function encode(value: OptionValue | undefined) {
  return value === undefined ? '' : `${typeof value}:${value}`
}
export function normalize(source: unknown): Option[] {
  if (!Array.isArray(source)) return []
  return source.flatMap((entry: unknown) => {
    const item: Record<string, unknown> =
      entry != null && typeof entry === 'object' ? (entry as Record<string, unknown>) : { value: entry }
    const value = item.value ?? item.key
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') return []
    const label = item.label ?? item.title
    return [
      {
        value,
        label: typeof label === 'string' || typeof label === 'number' ? String(label) : String(value),
        disabled: item.disabled === true,
      },
    ]
  })
}
