// The game screen on the real logic, without the rest of the app.
import { useState } from 'react'
import { playSeason } from '../../bots.js'
import { createState } from '../../logic.js'
import { GameScreen } from '../index.js'

export function Play() {
  const [history, setHistory] = useState(() => [createState()])
  const [crop, setCrop] = useState(null)
  const [drill, setDrill] = useState(false)

  const next = () => {
    setHistory([...history, playSeason(history.at(-1), { crop, drill })])
    setCrop(null)
    setDrill(false)
  }

  return (
    <GameScreen
      history={history}
      crop={crop}
      drill={drill}
      onCrop={setCrop}
      onDrill={() => setDrill(!drill)}
      onNext={next}
      onFinish={() => setHistory([createState()])}
    />
  )
}
