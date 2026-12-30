// Change made-up numbers by hand and watch the picture follow.
import { useState } from 'react'
import { GameScreen } from '../index.js'
import { createState } from '../../logic.js'

export function Lab() {
  const [state, setState] = useState(() => createState())
  const [crop, setCrop] = useState(null)
  const [drill, setDrill] = useState(false)
  const edit = (i, change) =>
    setState({ ...state, farmers: state.farmers.map((f, n) => (n === i ? { ...f, ...change } : f)) })
  const slider = (name, value, min, max, onChange) => (
    <label>
      {name} {value}
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
  return (
    <>
      <GameScreen
        history={[state]}
        crop={crop}
        drill={drill}
        onCrop={setCrop}
        onDrill={() => setDrill(!drill)}
        onNext={() => setState({ ...state, season: state.season + 1 })}
        onFinish={() => setState(createState())}
      />
      <aside className="bw bw-lab">
        {slider('Water depth', state.waterDepth, 5, 80, (waterDepth) => setState({ ...state, waterDepth }))}
        {slider('Season', state.season, 1, 10, (season) => setState({ ...state, season }))}
        {Object.keys(state.rules).map((rule) => (
          <label key={rule}>
            <input
              type="checkbox"
              style={{ width: 'auto' }}
              checked={state.rules[rule]}
              onChange={(e) => setState({ ...state, rules: { ...state.rules, [rule]: e.target.checked } })}
            />{' '}
            {rule}
          </label>
        ))}
        {state.farmers.map((f, i) => (
          <fieldset key={f.name}>
            <legend>{f.name}</legend>
            {slider('Well', f.wellDepth, 40, 140, (wellDepth) => edit(i, { wellDepth }))}
            {slider('Money', f.money, -200, 1500, (money) => edit(i, { money }))}
            <select value={f.crop} aria-label={`${f.name} crop`} onChange={(e) => edit(i, { crop: e.target.value })}>
              <option>paddy</option>
              <option>maize</option>
              <option>pulses</option>
            </select>
          </fieldset>
        ))}
      </aside>
    </>
  )
}
