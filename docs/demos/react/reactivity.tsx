import { observer } from '@formvk/react'
import { autorun, batch, computed, observable } from '@formvk/reactive'
import { useEffect, useState } from 'react'

import './components/demo.css'

export default observer(function ReactivityDemo() {
  // State lives inside the component so remounting the demo starts from zero
  const [state] = useState(() => observable({ count: 0, step: 1 }))
  const [doubled] = useState(() => computed(() => state.count * 2))
  const [log, setLog] = useState('')

  // autorun is framework-agnostic: start it inside useEffect and dispose it on unmount
  useEffect(() => {
    const dispose = autorun(() => {
      setLog(`autorun fired → count = ${state.count}, doubled = ${doubled.value}`)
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
        <button type="button" className="dr-btn" onClick={increment}>
          +{state.step}
        </button>
        <button type="button" className="dr-btn dr-btn--ghost" onClick={addTwice}>
          batch +2
        </button>
        <button type="button" className="dr-btn dr-btn--ghost" onClick={toggleStep}>
          step → {state.step === 1 ? 5 : 1}
        </button>
      </div>
      <div className="dr-result">
        <pre>{log}</pre>
      </div>
    </div>
  )
})
