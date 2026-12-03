import { useState } from 'react'

const DEFAULT_EXPAND_DEPTH = 1

function getValueType(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value
}

function PrimitiveValue(props: { value: unknown }) {
  const type = getValueType(props.value)
  if (type === 'string') {
    return <span className="fv-json__string">&quot;{String(props.value)}&quot;</span>
  }
  if (type === 'number') return <span className="fv-json__number">{String(props.value)}</span>
  if (type === 'boolean') return <span className="fv-json__boolean">{String(props.value)}</span>
  if (type === 'null') return <span className="fv-json__null">null</span>
  if (type === 'undefined') return <span className="fv-json__null">undefined</span>
  return <span className="fv-json__string">{String(props.value)}</span>
}

interface JsonNodeProps {
  name?: string
  value: unknown
  depth: number
}

function JsonNode(props: JsonNodeProps) {
  const { name, value, depth } = props
  const isArray = Array.isArray(value)
  const isObject = value !== null && typeof value === 'object'
  const collapsible = isArray || isObject
  const [expanded, setExpanded] = useState(depth < DEFAULT_EXPAND_DEPTH)

  if (!collapsible) {
    return (
      <div className="fv-json__row" style={{ paddingLeft: depth * 14 }}>
        {name !== undefined && <span className="fv-json__key">{name}: </span>}
        <PrimitiveValue value={value} />
      </div>
    )
  }

  const entries = isArray
    ? (value as unknown[]).map((item, index) => [String(index), item] as const)
    : Object.entries(value as object)
  const bracket = isArray ? ['[', ']'] : ['{', '}']

  return (
    <div className="fv-json__row" style={{ paddingLeft: depth * 14 }}>
      <span className="fv-json__toggle" onClick={() => setExpanded(previous => !previous)}>
        {expanded ? '▼' : '▶'}
      </span>
      {name !== undefined && <span className="fv-json__key">{name}: </span>}
      <span className="fv-json__bracket">
        {bracket[0]}
        {!expanded && ` ${entries.length} ${isArray ? 'items' : 'keys'} ${bracket[1]}`}
      </span>
      {expanded && (
        <>
          <div>
            {entries.map(([childName, childValue]) => (
              <JsonNode key={childName} name={childName} value={childValue} depth={depth + 1} />
            ))}
          </div>
          <span style={{ paddingLeft: depth * 14 }} className="fv-json__bracket">
            {bracket[1]}
          </span>
        </>
      )}
    </div>
  )
}

interface JsonViewProps {
  src: unknown
  name?: string
}

export function JsonView(props: JsonViewProps) {
  return (
    <div className="fv-json">
      <JsonNode name={props.name} value={props.src} depth={0} />
    </div>
  )
}
