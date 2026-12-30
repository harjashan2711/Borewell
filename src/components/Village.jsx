import { useEffect, useRef, useState } from 'react'
import { VillageFlat } from './VillageFlat.jsx'
import { dryness, isDry, metres } from './gameInfo.js'
import { prefersStill } from './hooks.js'

function describe(state, guess) {
  const wells = state.farmers
    .map((f) => `${f.name} ${f.wellDepth} metres${isDry(f, state.waterDepth) ? ', dry' : ''}`)
    .join('; ')
  return `Village cut open to show the ground. Water ${metres(state.waterDepth)} down. Wells: ${wells}.${guess === null ? '' : ` Your guess: ${guess} m.`}`
}

/**
 * The village in 3D. `history` is every state so far; the last one is drawn, and the
 * earlier ones leave a line where the water used to be. `guess` marks a depth in metres.
 */
export function Village({ history, guess = null, compact = false, drillPending = false, children }) {
  const host = useRef(null)
  const village = useRef(null)
  const latest = useRef(null)
  const [flat, setFlat] = useState(false)
  const state = history.at(-1)

  useEffect(() => {
    latest.current = { state: history.at(-1), past: history.slice(0, -1).map((s) => s.waterDepth), guess, drillPending }
    village.current?.update(latest.current)
  }, [history, guess, drillPending])

  useEffect(() => {
    let left = false
    import('./village3d/world.js')
      .then(({ createVillage }) => {
        if (left) return
        village.current = createVillage(host.current, { compact, still: prefersStill() })
        village.current.update(latest.current)
      })
      .catch((error) => {
        console.warn('3D village unavailable, drawing it flat instead.', error)
        if (!left) setFlat(true)
      })
    return () => {
      left = true
      village.current?.dispose()
      village.current = null
    }
  }, [compact])

  if (flat) return <VillageFlat {...{ history, guess, compact, drillPending, children }} />

  return (
    <div className="bw bw-village is-3d">
      <div className="bw-haze" style={{ opacity: dryness(state) }} />
      <div className="bw-canvas" ref={host} role="img" aria-label={describe(state, guess)} />
      {children}
    </div>
  )
}
