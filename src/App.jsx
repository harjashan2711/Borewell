import { useReducer } from 'react'
import {
  CANAL_RECHARGE,
  CROPS,
  CROP_SWITCH_BONUS,
  DRILL_COST,
  DRILL_METRES,
  LATE_SOWING_FACTOR,
  MIN_DEPTH,
  NO_RULES,
  SEASONS,
  START_DEPTH,
  createState,
  earnings,
  isOver,
} from './logic.js'
import { playSeason, replay } from './bots.js'
import { WARN_METRES, cropDrop, explainSeason, round, skippedDrills } from './explain.js'

// Temporary screens until src/components and src/screens are ready.

const DEEPEST = 70
const DISCLAIMER = 'This is a simplified model, not a forecast'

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

const focusOnMount = (element) => element?.focus()

const Title = ({ children }) => (
  <h1 tabIndex={-1} ref={focusOnMount}>
    {children}
  </h1>
)

function Start({ onPlay }) {
  return (
    <main>
      <Title>The Last Borewell</Title>
      <p>Four farmers, one aquifer, {SEASONS} seasons.</p>
      <button type="button" onClick={onPlay}>
        Play
      </button>
      <p>{DISCLAIMER}</p>
    </main>
  )
}

function wellWarning(farmer, depth) {
  if (farmer.dry) return 'Your well is dry.'
  const spare = round(farmer.wellDepth - depth)
  return spare <= WARN_METRES ? `Your well has ${spare} m left.` : null
}

function Season({ history, crop, drill, dispatch }) {
  const state = history.at(-1)
  const over = isOver(state)
  const you = state.farmers[0]
  const last = history.length > 1 ? explainSeason(history.at(-2), state) : null
  const showDrill =
    !over &&
    state.season > 1 &&
    (you.money >= DRILL_COST || you.wellDepth - state.waterDepth <= WARN_METRES)
  const canDrill = you.money >= DRILL_COST
  const working = state.waterDepth < you.wellDepth + (drill ? DRILL_METRES : 0)
  const warning = wellWarning(you, state.waterDepth)

  return (
    <main>
      <Title>{over ? 'The last season is over' : `Season ${state.season} of ${SEASONS}`}</Title>
      <p>
        Water {state.waterDepth} m down. Your well {you.wellDepth} m. Your money {you.money}.
      </p>

      <div aria-live="polite">
        {last && <p>{last.reason}</p>}
        {last?.farmers.map(
          (f, i) =>
            i > 0 &&
            f.drilled && (
              <p key={f.name}>
                {f.name} drilled to {f.wellDepth} m.
              </p>
            ),
        )}
        {warning && <p className="warning">{warning}</p>}
      </div>

      {!over && (
        <div className="crops" role="group" aria-label="Choose a crop">
          {Object.keys(CROPS).map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={crop === name}
              onClick={() => dispatch({ type: 'pick', crop: name })}
            >
              <strong>{name}</strong>
              <span>money {working ? earnings(name, state.waterDepth, state.rules) : 0}</span>
              <span>water {working ? cropDrop(name, state.rules) : 0} m</span>
            </button>
          ))}
        </div>
      )}

      {showDrill && (
        <button
          type="button"
          aria-pressed={drill}
          aria-disabled={!canDrill}
          onClick={() => canDrill && dispatch({ type: 'drill' })}
        >
          Drill {DRILL_METRES} m deeper (costs {DRILL_COST} money)
        </button>
      )}

      {over ? (
        <button
          type="button"
          key="finish"
          // The second click of a double click must not skip the last report.
          onClick={(e) => e.detail <= 1 && dispatch({ type: 'finish' })}
        >
          See the result
        </button>
      ) : (
        <button
          type="button"
          key="next"
          aria-disabled={!crop}
          onClick={() => dispatch({ type: 'next', season: state.season })}
        >
          Next season
        </button>
      )}

      <div aria-live="polite">
        {last && (
          <>
            <h2>Season {last.season}: change in water</h2>
            <ul>
              {last.farmers.map((f) => (
                <li key={f.name}>
                  {f.name}, {f.crop}: {f.pumped ? `lowered ${f.drop} m` : 'dry, lowered 0 m'}
                </li>
              ))}
              <li>Rain put back {last.rain} m</li>
              {last.canal > 0 && <li>Canal put back {last.canal} m</li>}
              {last.cutOff > 0 && <li>Refill with nowhere to go: {last.cutOff} m</li>}
              <li>
                Total: {last.change >= 0 ? 'fell' : 'rose'} {Math.abs(last.change)} m
              </li>
            </ul>
          </>
        )}
      </div>
      <p>{DISCLAIMER}</p>
    </main>
  )
}

const RULE_LABELS = {
  canal: `Canal water: ${CANAL_RECHARGE} m more comes back each season`,
  lateSowing: `Late sowing: paddy uses ${Math.round((1 - LATE_SOWING_FACTOR) * 100)}% less water`,
  cropSwitch: `Crop switch support: ${CROP_SWITCH_BONUS} more money for maize or pulses`,
}

function Summary({ title, history, prediction }) {
  const end = history.at(-1)
  const dry = end.farmers.filter((f) => f.dry).map((f) => f.name)
  return (
    <section>
      <h2>{title}</h2>
      <dl>
        <dt>Water</dt>
        <dd>{end.waterDepth} m down</dd>
        <dt>Dry wells</dt>
        <dd>{dry.length ? dry.join(', ') : 'None'}</dd>
        <dt>Village money</dt>
        <dd>{round(end.farmers.reduce((sum, f) => sum + f.money, 0))}</dd>
        <dt>Your money</dt>
        <dd>{end.farmers[0].money}</dd>
        {prediction !== null && (
          <>
            <dt>Your guess</dt>
            <dd>{prediction} m down</dd>
          </>
        )}
      </dl>
    </section>
  )
}

function Result({ before, after, prediction, rules, onToggle, onReplay, onNewMatch }) {
  const anyRule = Object.values(rules).some(Boolean)
  const skipped = after ? skippedDrills(before, after) : []
  return (
    <main>
      <Title>{after ? 'Two futures' : `After ${SEASONS} seasons`}</Title>
      <p>{DISCLAIMER}</p>
      <div className={after ? 'futures two' : 'futures'} aria-live="polite">
        <Summary title="Without rules" history={before} prediction={prediction} />
        {after && <Summary title="With village rules" history={after} prediction={prediction} />}
      </div>
      {skipped.length > 0 && (
        <p>Not enough money to drill under these rules in season {skipped.join(', ')}.</p>
      )}

      <fieldset>
        <legend>Rewind with village rules</legend>
        {Object.entries(RULE_LABELS).map(([rule, label]) => (
          <label key={rule}>
            <input type="checkbox" checked={rules[rule]} onChange={() => onToggle(rule)} />
            {label}
          </label>
        ))}
      </fieldset>
      {!after && (
        <button type="button" aria-disabled={!anyRule} onClick={onReplay}>
          Replay with these rules
        </button>
      )}
      <button type="button" onClick={onNewMatch}>
        Start a new match
      </button>
    </main>
  )
}

function Predict({ guess, prediction, dispatch }) {
  return (
    <main>
      <Title>Your same choices, new rules</Title>
      <p id="question">Where will the water end up?</p>
      <input
        type="range"
        min={MIN_DEPTH}
        max={DEEPEST}
        value={guess}
        aria-labelledby="question"
        aria-valuetext={`${guess} metres down`}
        onChange={(e) => dispatch({ type: 'guess', depth: Number(e.target.value) })}
      />
      <p>{prediction === null ? 'Move the slider to guess.' : `${prediction} m down`}</p>
      <button
        type="button"
        aria-disabled={prediction === null}
        onClick={() => dispatch({ type: 'compare' })}
      >
        Show the answer
      </button>
    </main>
  )
}

function App() {
  const [game, dispatch] = useReducer(reducer, initialGame)
  const { phase, history, moves, rules, prediction } = game

  if (phase === 'start') return <Start onPlay={() => dispatch({ type: 'play' })} />
  if (phase === 'season') {
    return <Season history={history} crop={game.crop} drill={game.drill} dispatch={dispatch} />
  }
  if (phase === 'predict') {
    return <Predict guess={game.guess} prediction={prediction} dispatch={dispatch} />
  }

  const compare = phase === 'compare'
  return (
    <Result
      before={history}
      after={compare ? replay(moves, rules) : null}
      prediction={compare ? prediction : null}
      rules={rules}
      onToggle={(rule) => dispatch({ type: 'toggle', rule })}
      onReplay={() => dispatch({ type: 'replay' })}
      onNewMatch={() => dispatch({ type: 'newMatch' })}
    />
  )
}

export default App
