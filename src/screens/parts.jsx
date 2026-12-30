// Pieces shared by the start, result, guess and comparison screens.
import { balance } from '../explain.js'
import { RULES } from '../text.js'

const focusOnMount = (element) => element?.focus()

export const Title = ({ children }) => (
  <h1 tabIndex={-1} ref={focusOnMount}>
    {children}
  </h1>
)

/** Where the village stands: water, dry wells and money. */
export function Totals({ state }) {
  const dry = state.farmers.filter((f) => f.dry).map((f) => f.name)
  return (
    <dl className="bw-totals">
      <div>
        <dt>Water</dt>
        <dd>{state.waterDepth} m down</dd>
      </div>
      <div className={dry.length ? 'is-bad' : ''}>
        <dt>Dry wells</dt>
        <dd>{dry.length ? dry.join(', ') : 'None'}</dd>
      </div>
      <div>
        <dt>Village money</dt>
        <dd>{balance(state.farmers.reduce((sum, f) => sum + f.money, 0))}</dd>
      </div>
      <div>
        <dt>Your money</dt>
        <dd>{balance(state.farmers[0].money)}</dd>
      </div>
    </dl>
  )
}

/** The village's decision: each rule is a notice that can be put up or taken down. */
export function RuleNotices({ rules, onToggle }) {
  return (
    <div className="bw-notices" role="group" aria-label="Village rules">
      {Object.entries(RULES).map(([key, rule]) => (
        <label key={key} className="bw-notice">
          <input type="checkbox" checked={rules[key]} onChange={() => onToggle(key)} />
          <span>
            <strong>{rule.name}</strong> {rule.effect}
          </span>
        </label>
      ))}
    </div>
  )
}
