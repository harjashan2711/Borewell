import { CROPS, DRILL_COST, DRILL_METRES, SEASONS, earnings, isOver } from '../logic.js'
import { WARN_METRES, balance, capitalise, cropDrop, drillingLine, explainSeason, gain, round } from '../explain.js'
import { PacketPicture } from './Packets.jsx'
import { Village } from './Village.jsx'
import { FARMER_COLOURS, PUNJABI, RULE_NAMES, metres } from './gameInfo.js'
import { useRolling } from './hooks.js'

const focusOnMount = (element) => element?.focus()

/** What happened last season, or null before the first one is played. */
const lastSeason = (history) => (history.length > 1 ? explainSeason(history.at(-2), history.at(-1)) : null)

function StatusBar({ history }) {
  const state = history.at(-1)
  const depth = useRolling(state.waterDepth)
  const over = isOver(state)
  const change = lastSeason(history)?.change
  const activeRules = Object.keys(RULE_NAMES).filter((key) => state.rules[key])
  return (
    <header className="bw-status">
      <div>
        <h1 className="bw-season" tabIndex={-1} ref={focusOnMount}>
          {over ? `Season ${SEASONS} is over` : `Season ${state.season} of ${SEASONS}`}
        </h1>
        <div className="bw-pips" aria-hidden="true">
          {Array.from({ length: SEASONS }, (_, i) => (
            <i key={i} className={i < state.season - 1 ? 'is-done' : i === state.season - 1 ? 'is-now' : ''} />
          ))}
        </div>
      </div>
      {activeRules.length > 0 && (
        <p className="bw-active-rules">{activeRules.map((key) => RULE_NAMES[key]).join(', ')}</p>
      )}
      <div className="bw-depth">
        <p>
          <span>Water is</span> {depth.toFixed(1)} m <span>down</span>
        </p>
        {change !== undefined && (
          <p className="bw-depth-change">
            {change === 0 ? 'No change' : `${change > 0 ? 'Fell' : 'Rose'} ${metres(Math.abs(change))}`}
          </p>
        )}
      </div>
    </header>
  )
}

function FarmerMoney({ farmer, before, season, colour }) {
  const money = useRolling(farmer.money)
  const spent = season?.drilled ? DRILL_COST : 0
  return (
    <li>
      <span className="bw-name">
        <i style={{ background: colour }} />
        {farmer.name}
      </span>
      <strong>
        {balance(money)} <small>money</small>
      </strong>
      {season && (
        <span className="bw-change">
          {season.pumped ? `+${gain(farmer.money - before.money + spent)}` : 'Earned 0'}
          {spent > 0 && (
            <span className="bw-spent">
              {' '}
              −{spent} <span>drilling</span>
            </span>
          )}
        </span>
      )}
      {season && <span className="bw-used">Used {season.drop} m</span>}
      {farmer.dry && <span className="bw-dry-word">Well dry</span>}
    </li>
  )
}

/** Each farmer's money, and what they took out of the ground last season. */
function MoneyStrip({ history }) {
  const season = lastSeason(history)
  return (
    <ul className="bw-money" aria-label="Farmers">
      {history.at(-1).farmers.map((farmer, i) => (
        <FarmerMoney
          key={farmer.name}
          farmer={farmer}
          before={history.at(-2)?.farmers[i]}
          season={season?.farmers[i]}
          colour={FARMER_COLOURS[i % FARMER_COLOURS.length]}
        />
      ))}
    </ul>
  )
}

/** The goal before season 1; after that, why the water moved and whether your well is safe. */
function SeasonNews({ history }) {
  const state = history.at(-1)
  const you = state.farmers[0]
  const season = lastSeason(history)
  const spare = round(you.wellDepth - state.waterDepth)
  return (
    <div className="bw-news" aria-live="polite">
      {season ? (
        <p>
          {season.reason} Rain put back {season.rain} m. {drillingLine(season)}{' '}
          {you.dry ? (
            <strong className="is-bad">Your well is dry, so it earns nothing.</strong>
          ) : (
            spare <= WARN_METRES && <strong className="is-bad">Your well has {spare} m left.</strong>
          )}
        </p>
      ) : (
        <p>
          <strong>You are the farmer on the left.</strong> Earn as much as you can in {SEASONS} seasons. All four
          farmers pump the same water. If it falls below your pipe, you earn nothing.
        </p>
      )}
    </div>
  )
}

function Controls({ history, crop, drill, onCrop, onDrill, onNext, onFinish }) {
  const state = history.at(-1)
  const you = state.farmers[0]
  const over = isOver(state)
  const canDrill = you.money >= DRILL_COST
  const showDrill = state.season > 1 && (canDrill || you.wellDepth - state.waterDepth <= WARN_METRES)
  const working = state.waterDepth < you.wellDepth + (drill ? DRILL_METRES : 0)

  if (over) {
    return (
      <section className="bw-dock bw-finish">
        <button
          key="finish"
          type="button"
          className="bw-primary"
          // The second click of a double click must not skip the last report.
          onClick={(e) => e.detail <= 1 && onFinish()}
        >
          See the result
        </button>
      </section>
    )
  }

  return (
    <section className="bw-dock bw-controls" aria-label="Your choices">
      <div>
        <h2 className="bw-step">
          <b>1</b> Pick your crop
        </h2>
        <div className="bw-crops" role="group" aria-label="Choose a crop">
          {Object.keys(CROPS).map((name) => {
            const drop = working ? cropDrop(name, state.rules) : 0
            return (
              <button
                key={name}
                type="button"
                className="bw-crop"
                aria-pressed={crop === name}
                onClick={() => onCrop(name)}
              >
                <span className="bw-picture">
                  <PacketPicture crop={name} />
                </span>
                <span className="bw-packet-text">
                  <span className="bw-crop-name">
                    {capitalise(name)} <span lang="pa">{PUNJABI[name]}</span>
                  </span>
                  <span className="bw-crop-money">
                    {working ? gain(earnings(name, state.waterDepth, state.rules)) : 0} <small>money</small>
                  </span>
                  <span className="bw-crop-water">
                    <i className="bw-drops" style={{ '--full': drop / CROPS.paddy.drop }} aria-hidden="true" />
                    <span>
                      {drop} m <small>water</small>
                    </span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div>
        <h2 className="bw-step">
          <b>2</b> Play the season
        </h2>
        <div className={showDrill ? 'bw-actions' : 'bw-actions is-single'}>
          {showDrill && (
            <button
              type="button"
              className="bw-drill"
              aria-pressed={drill}
              aria-disabled={!canDrill}
              onClick={() => canDrill && onDrill()}
            >
              Drill {DRILL_METRES} m deeper
              <small>{canDrill ? `Costs ${DRILL_COST} money` : `Needs ${DRILL_COST} money`}</small>
            </button>
          )}
          <button
            key="next"
            type="button"
            className="bw-primary"
            aria-disabled={!crop}
            onClick={() => crop && onNext(state.season)}
          >
            {crop ? 'Next season' : 'Pick a crop'}
          </button>
        </div>
      </div>
    </section>
  )
}

/**
 * The screen for playing a season. It draws `history` (every state so far) and the current
 * choice, and calls the functions it is given. It keeps no game state of its own.
 */
export function GameScreen(props) {
  const { history, drill } = props
  return (
    <main className="bw bw-stage">
      <Village history={history} drillPending={drill}>
        <div className="bw-heading">
          <StatusBar history={history} />
          <MoneyStrip history={history} />
        </div>
      </Village>
      <SeasonNews history={history} />
      <Controls {...props} />
    </main>
  )
}
