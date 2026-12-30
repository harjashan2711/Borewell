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
import { placeGuessLabel, textBox } from './labels.js'
import {
  WARN_METRES,
  balance,
  capitalise,
  compareSentence,
  cropDrop,
  drillingLine,
  explainSeason,
  gain,
  guessSentence,
  round,
  skippedDrills,
} from './explain.js'

// Temporary screens until src/components and src/screens are ready.

const DEEPEST = 70
const DISCLAIMER = 'This is a simplified model, not a forecast'

const WIDTH = 340
const HEIGHT = 240
const SKY = 30
const GUTTER = 24
const yOf = (depth) => SKY + (depth / DEEPEST) * (HEIGHT - SKY)

// Cross-section of the village. Every picture of one width has the same scale.
function Picture({ history, guess = null, width = WIDTH }) {
  const state = history.at(-1)
  const step = (width - GUTTER) / state.farmers.length
  const wells = state.farmers
    .map((f) => `${f.name} ${f.wellDepth} metres${f.dry ? ', dry' : ''}`)
    .join('; ')

  // Every label already on the picture, so "Guess" can stay clear of them.
  const taken = state.farmers.flatMap((f, i) => {
    const x = GUTTER + step * (i + 0.5)
    const end = yOf(Math.min(f.wellDepth, DEEPEST))
    const boxes = [
      textBox(f.name, x, i % 2 ? 23 : 11),
      textBox(`${f.wellDepth} m`, x, f.wellDepth > DEEPEST ? HEIGHT - 5 : end + 12),
    ]
    if (f.dry) boxes.push({ x0: x - 15, x1: x + 15, y0: end - 36, y1: end - 7 })
    return boxes
  })
  const label =
    guess === null
      ? null
      : placeGuessLabel({ lineY: yOf(guess), width, height: HEIGHT, gutter: GUTTER, avoid: taken })

  return (
    <svg
      className="picture"
      viewBox={`0 0 ${width} ${HEIGHT}`}
      role="img"
      aria-label={`Water ${state.waterDepth} metres down. Wells: ${wells}.`}
    >
      <rect x={GUTTER} width={width} height={SKY} fill="#DCE9E6" />
      <rect x={GUTTER} y={SKY - 3} width={width} height="3" fill="#3F7D3A" />
      <rect x={GUTTER} y={SKY} width={width} height={yOf(10) - SKY} fill="#C9974B" />
      <rect x={GUTTER} y={yOf(10)} width={width} height={HEIGHT - yOf(10)} fill="#6B3F2A" />
      <rect
        className="water"
        x={GUTTER}
        width={width}
        height={HEIGHT}
        fill="#1F6F8B"
        style={{ transform: `translateY(${yOf(state.waterDepth)}px)` }}
      />
      {history.slice(0, -1).map((past, i) => (
        <line
          key={i}
          x1={GUTTER}
          x2={width}
          y1={yOf(past.waterDepth)}
          y2={yOf(past.waterDepth)}
          stroke="#fff"
          strokeOpacity="0.45"
        />
      ))}
      {Array.from({ length: DEEPEST / 10 + 1 }, (_, i) => i * 10).map((depth) => (
        <text key={depth} x={GUTTER - 4} y={Math.min(yOf(depth) + 3, HEIGHT - 1)} textAnchor="end">
          {depth}
        </text>
      ))}
      {state.farmers.map((f, i) => {
        const x = GUTTER + step * (i + 0.5)
        const end = yOf(Math.min(f.wellDepth, DEEPEST))
        const off = f.wellDepth > DEEPEST
        return (
          <g key={f.name}>
            <text x={x} y={i % 2 ? 23 : 11} textAnchor="middle">
              {f.name}
            </text>
            <line x1={x} x2={x} y1={SKY - 4} y2={end} stroke={f.dry ? '#fff' : '#222'} strokeWidth="9" />
            <line x1={x} x2={x} y1={SKY - 4} y2={end} stroke={f.dry ? '#B3321C' : '#eee'} strokeWidth="5" />
            <text className="on-soil" x={x} y={off ? HEIGHT - 5 : end + 12} textAnchor="middle">
              {f.wellDepth} m
            </text>
            {f.dry && (
              <>
                <path d={`M${x - 8} ${end - 30} l16 -6 v7 l-16 6 z`} fill="#fff" />
                <rect x={x - 15} y={end - 22} width="30" height="15" rx="2" fill="#B3321C" />
                <text className="on-soil" x={x} y={end - 11} textAnchor="middle">
                  Dry
                </text>
              </>
            )}
          </g>
        )
      })}
      {guess !== null && (
        <g>
          <line x1={GUTTER} x2={width} y1={yOf(guess)} y2={yOf(guess)} stroke="#000" strokeWidth="4" />
          <line
            x1={GUTTER}
            x2={width}
            y1={yOf(guess)}
            y2={yOf(guess)}
            stroke="#fff"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <text className="on-soil" x={label.x} y={label.y} textAnchor={label.anchor}>
            Guess
          </text>
        </g>
      )}
    </svg>
  )
}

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

const CSS = `
  body { background: #fff; color: #1a1a1a; font: 16px/1.4 Mukta, system-ui, sans-serif; }
  main { box-sizing: border-box; max-width: 480px; margin: 0 auto; padding: 8px 12px 24px; }
  h1 { font-size: 22px; margin: 4px 0; }
  h2 { font-size: 17px; margin: 12px 0 4px; }
  p { margin: 6px 0; }
  button { box-sizing: border-box; min-height: 44px; width: 100%; margin-top: 6px; padding: 6px;
    font: inherit; color: #1a1a1a; background: #fff; border: 2px solid #333; border-radius: 6px; }
  button[aria-pressed='true'] { color: #fff; background: #1F6F8B; border-color: #1F6F8B; }
  button[aria-disabled='true'] { color: #555; border-style: dashed; }
  :focus-visible { outline: 3px solid #1F6F8B; outline-offset: 2px; }
  h1:focus:not(:focus-visible) { outline: none; }
  input[type='range'] { width: 100%; min-height: 44px; }
  /* Stays on screen when the report above it is long. */
  button.advance { position: sticky; bottom: 0; z-index: 1; box-shadow: 0 0 0 6px #fff; }
  .crops { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .crops button { display: flex; flex-direction: column; align-items: center; }
  .warning { color: #B3321C; font-weight: 700; }
  .picture { display: block; width: 100%; height: auto; font-size: 10px; }
  .picture .on-soil { fill: #fff; font-weight: 700; }
  .water { transition: transform 900ms ease-out; }
  .futures.two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  dl { margin: 6px 0; }
  dt { font-size: 14px; color: #555; }
  dd { margin: 0 0 4px; font-weight: 700; }
  fieldset { margin: 12px 0 0; }
  label { display: flex; gap: 8px; align-items: center; min-height: 44px; }
  input[type='checkbox'] { flex: none; width: 20px; height: 20px; }
  @media (prefers-reduced-motion: reduce) { .water { transition: none; } }
`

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
        Water {state.waterDepth} m down. Your well {you.wellDepth} m. Your money {balance(you.money)}.
      </p>
      <Picture history={history} />

      <div aria-live="polite">
        {last && <p>{last.reason}</p>}
        {last && drillingLine(last) && <p>{drillingLine(last)}</p>}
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
              <strong>{capitalise(name)}</strong>
              <span>money {working ? gain(earnings(name, state.waterDepth, state.rules)) : 0}</span>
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
          className="advance"
          key="finish"
          // The second click of a double click must not skip the last report.
          onClick={(e) => e.detail <= 1 && dispatch({ type: 'finish' })}
        >
          See the result
        </button>
      ) : (
        <button
          type="button"
          className="advance"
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

function Summary({ title, history, prediction, width }) {
  const end = history.at(-1)
  const dry = end.farmers.filter((f) => f.dry).map((f) => f.name)
  return (
    <section>
      <h2>{title}</h2>
      <Picture history={history} guess={prediction} width={width} />
      <dl>
        <dt>Water</dt>
        <dd>{end.waterDepth} m down</dd>
        <dt>Dry wells</dt>
        <dd>{dry.length ? dry.join(', ') : 'None'}</dd>
        <dt>Village money</dt>
        <dd>{balance(end.farmers.reduce((sum, f) => sum + f.money, 0))}</dd>
        <dt>Your money</dt>
        <dd>{balance(end.farmers[0].money)}</dd>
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
  const width = after ? WIDTH / 2 : WIDTH
  return (
    <main>
      <Title>{after ? 'Two futures' : `After ${SEASONS} seasons`}</Title>
      <p>{DISCLAIMER}</p>
      {after && (
        <div aria-live="polite">
          <p>{compareSentence(before.at(-1), after.at(-1))}</p>
          {prediction !== null && <p>{guessSentence(prediction, after.at(-1).waterDepth)}</p>}
        </div>
      )}
      <div className={after ? 'futures two' : 'futures'} aria-live="polite">
        <Summary title="Without rules" history={before} prediction={null} width={width} />
        {after && (
          <Summary
            title="With village rules"
            history={after}
            prediction={prediction}
            width={width}
          />
        )}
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

function Predict({ history, guess, prediction, dispatch }) {
  return (
    <main>
      <Title>Your same choices, new rules</Title>
      <p id="question">Where will the water end up?</p>
      <Picture history={history} guess={prediction} />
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

function Screen({ game, dispatch }) {
  const { phase, history, moves, rules, prediction } = game

  if (phase === 'start') return <Start onPlay={() => dispatch({ type: 'play' })} />
  if (phase === 'season') {
    return <Season history={history} crop={game.crop} drill={game.drill} dispatch={dispatch} />
  }
  if (phase === 'predict') {
    return (
      <Predict history={history} guess={game.guess} prediction={prediction} dispatch={dispatch} />
    )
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

function App() {
  const [game, dispatch] = useReducer(reducer, initialGame)
  return (
    <>
      <style>{CSS}</style>
      <Screen game={game} dispatch={dispatch} />
    </>
  )
}

export default App
