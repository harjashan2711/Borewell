import { useMemo, useReducer } from 'react'
import { playSeason, replay } from './bots.js'
import { GameScreen } from './components/index.js'
import { NO_RULES, START_DEPTH, createState, isOver } from './logic.js'
import { Predict } from './screens/Predict.jsx'
import { Result } from './screens/Result.jsx'
import { Start } from './screens/Start.jsx'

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
  const { phase, history, moves, rules, prediction } = game
  const compare = phase === 'compare'
  const after = useMemo(() => (compare ? replay(moves, rules) : null), [compare, moves, rules])

  if (phase === 'start') return <Start onPlay={() => dispatch({ type: 'play' })} />
  if (phase === 'season') {
    return (
      <GameScreen
        history={history}
        crop={game.crop}
        drill={game.drill}
        onCrop={(crop) => dispatch({ type: 'pick', crop })}
        onDrill={() => dispatch({ type: 'drill' })}
        onNext={(season) => dispatch({ type: 'next', season })}
        onFinish={() => dispatch({ type: 'finish' })}
      />
    )
  }
  if (phase === 'predict') {
    return (
      <Predict
        history={history}
        guess={game.guess}
        prediction={prediction}
        rules={rules}
        onGuess={(depth) => dispatch({ type: 'guess', depth })}
        onCompare={() => dispatch({ type: 'compare' })}
      />
    )
  }
  return (
    <Result
      before={history}
      after={after}
      prediction={compare ? prediction : null}
      rules={rules}
      onToggle={(rule) => dispatch({ type: 'toggle', rule })}
      onReplay={() => dispatch({ type: 'replay' })}
      onNewMatch={() => dispatch({ type: 'newMatch' })}
    />
  )
}

export default App
