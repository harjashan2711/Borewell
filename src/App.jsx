import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { playSeason, replay } from './bots.js'
import { GameScreen } from './components/index.js'
import { NO_RULES, START_DEPTH, createState, isOver } from './logic.js'
import { Predict } from './screens/Predict.jsx'
import { Result } from './screens/Result.jsx'
import { Start } from './screens/Start.jsx'
import { SoundButton } from './SoundButton.jsx'
import { SILENCE, musicMix, seasonCues, sound } from './sound.js'

const initialGame = {
  phase: 'start', // start → season → result → rewind → predict → compare
  history: [createState()],
  moves: [],
  crop: null,
  drill: false,
  rules: NO_RULES,
  guess: START_DEPTH,
  prediction: null,
}

function reducer(game, action) {
  const { phase } = game
  const state = game.history.at(-1)
  const rulesScreen = phase === 'result' || phase === 'rewind' || phase === 'compare'

  switch (action.type) {
    case 'play':
      return phase === 'start' ? { ...initialGame, phase: 'season' } : game
    case 'pick':
      return phase === 'season' ? { ...game, crop: action.crop } : game
    case 'drill':
      return phase === 'season' ? { ...game, drill: !game.drill } : game
    case 'next': {
      // A repeated press carries an old season number and is ignored.
      if (phase !== 'season' || isOver(state) || !game.crop) return game
      if (action.season !== state.season) return game
      const move = { crop: game.crop, drill: game.drill }
      return {
        ...game,
        history: [...game.history, playSeason(state, move)],
        moves: [...game.moves, move],
        crop: null,
        drill: false,
      }
    }
    case 'finish':
      return phase === 'season' && isOver(state) ? { ...game, phase: 'result' } : game
    case 'toggle': {
      if (!rulesScreen) return game
      const rules = { ...game.rules, [action.rule]: !game.rules[action.rule] }
      return { ...game, rules, phase: 'rewind', prediction: null }
    }
    case 'replay':
      if (phase !== 'rewind' || !Object.values(game.rules).some(Boolean)) return game
      return { ...game, phase: 'predict', guess: START_DEPTH, prediction: null }
    case 'guess':
      return phase === 'predict'
        ? { ...game, guess: action.depth, prediction: action.depth }
        : game
    case 'compare':
      return phase === 'predict' && game.prediction !== null ? { ...game, phase: 'compare' } : game
    case 'newMatch':
      return initialGame
    default:
      return game
  }
}

function App() {
  const [game, dispatch] = useReducer(reducer, initialGame)
  const [soundOn, setSoundOn] = useState(true)
  const heardSeason = useRef(0) // the last season whose sounds were started
  const answered = useRef(null) // the replay whose answer has been heard
  const { phase, history, moves, rules, prediction } = game
  const state = history.at(-1)
  const compare = phase === 'compare'
  const after = useMemo(() => (compare ? replay(moves, rules) : null), [compare, moves, rules])

  useEffect(() => {
    sound.preload()
    const onVisibility = () => sound.setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const click = () => sound.play([{ name: 'click' }])

  // Sounds start from the press that causes them, never from a render.
  function start() {
    heardSeason.current = 0
    sound.play([{ name: 'start' }])
    sound.music(musicMix(createState()), { delay: 1.6 })
    dispatch({ type: 'play' })
  }

  function next(season) {
    if (game.crop && season === state.season && season !== heardSeason.current) {
      heardSeason.current = season
      const later = playSeason(state, { crop: game.crop, drill: game.drill })
      const cues = seasonCues(state, later)
      sound.play(cues)
      if (cues.some((cue) => cue.name === 'dry')) sound.musicStops(musicMix(later))
      else sound.music(musicMix(later), { delay: 1 })
    }
    dispatch({ type: 'next', season })
  }

  function newMatch() {
    click()
    sound.music(SILENCE)
    dispatch({ type: 'newMatch' })
  }

  // Called when the comparison has played through and its answer is on screen.
  function answer() {
    if (answered.current === after) return
    answered.current = after
    const end = after.at(-1)
    if (end.farmers.some((f) => f.dry)) return
    sound.play([{ name: 'survive' }])
    sound.music({ base: 0.75, rhythm: 0.75, tune: 0.75, sad: 0 }, { delay: 2.4 })
  }

  let screen
  if (phase === 'start') screen = <Start onPlay={start} />
  else if (phase === 'season') {
    screen = (
      <GameScreen
        history={history}
        crop={game.crop}
        drill={game.drill}
        onCrop={(crop) => {
          sound.play([{ name: 'crop' }])
          dispatch({ type: 'pick', crop })
        }}
        onDrill={() => {
          click()
          dispatch({ type: 'drill' })
        }}
        onNext={next}
        onFinish={() => {
          click()
          dispatch({ type: 'finish' })
        }}
      />
    )
  } else if (phase === 'predict') {
    screen = (
      <Predict
        history={history}
        guess={game.guess}
        prediction={prediction}
        rules={rules}
        onGuess={(depth) => dispatch({ type: 'guess', depth })}
        onCompare={() => {
          click()
          sound.music(musicMix(state))
          dispatch({ type: 'compare' })
        }}
      />
    )
  } else {
    screen = (
      <Result
        before={history}
        after={after}
        prediction={compare ? prediction : null}
        rules={rules}
        onToggle={(rule) => {
          click()
          dispatch({ type: 'toggle', rule })
        }}
        onReplay={() => {
          click()
          dispatch({ type: 'replay' })
        }}
        onAnswer={answer}
        onNewMatch={newMatch}
      />
    )
  }

  return (
    <>
      <SoundButton
        on={soundOn}
        corner={compare}
        onToggle={() => {
          sound.setOn(!soundOn)
          setSoundOn(!soundOn)
        }}
      />
      {screen}
    </>
  )
}

export default App
