interface TabsProps {
  count: number
  current: number
  onChange: (index: number) => void
}

export function Tabs(props: TabsProps) {
  return (
    <div className="fv-tabs">
      {Array.from({ length: props.count }, (_item, index) => (
        <div
          key={index}
          className={`fv-tabs__item${props.current === index ? ' fv-tabs__item--active' : ''}`}
          onClick={() => props.onChange(index)}
        >
          Form#{index + 1}
        </div>
      ))}
    </div>
  )
}
