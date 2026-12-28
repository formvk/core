import '@formvk/shadcn-react/styles.css'
import { observer } from '@formvk/react'
import { autorun, batch, computed, observable } from '@formvk/reactive'
import { Button } from '@formvk/shadcn-react'
import { useEffect, useState } from 'react'

import '../components/demo.css'

export default observer(function ReactivityDemo() {
  // state 放在组件内，重新挂载 demo 时会从 0 开始
  const [state] = useState(() => observable({ count: 0, step: 1 }))
  const [doubled] = useState(() => computed(() => state.count * 2))
  const [log, setLog] = useState('')

  // autorun 与框架无关：在 useEffect 中启动、卸载时清理即可
  useEffect(() => {
    const dispose = autorun(() => {
      setLog(`autorun 触发 → count = ${state.count}, doubled = ${doubled.value}`)
    })
    return () => dispose()
  }, [])

  function increment() {
    state.count += state.step
  }

  function addTwice() {
    batch(() => {
      state.count += 1
      state.count += 1
    })
  }

  function toggleStep() {
    state.step = state.step === 1 ? 5 : 1
  }

  return (
    <div className="dr-demo">
      <p>
        count: <strong>{state.count}</strong> · step: {state.step} · doubled: <strong>{doubled.value}</strong>
      </p>
      <div className="dr-actions">
        <Button type="button" onClick={increment}>
          +{state.step}
        </Button>
        <Button type="button" variant="outline" onClick={addTwice}>
          batch +2
        </Button>
        <Button type="button" variant="outline" onClick={toggleStep}>
          step → {state.step === 1 ? 5 : 1}
        </Button>
      </div>
      <div className="dr-result">
        <pre>{log}</pre>
      </div>
    </div>
  )
})
