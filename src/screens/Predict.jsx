import { Village } from '../components/index.js'
import { DEEPEST } from '../components/gameInfo.js'
import { MIN_DEPTH } from '../logic.js'
import { RULES } from '../text.js'
import { Title } from './parts.jsx'
import './screens.css'

/** The player guesses where the water will end up before seeing the answer. */
export function Predict({ history, guess, prediction, rules, onGuess, onCompare }) {
  const picked = Object.keys(RULES).filter((key) => rules[key])
  return (
    <main className="bw bw-stage bw-predict">
      <Village history={history} guess={prediction}>
        <div className="bw-heading bw-plate">
          <Title>Your same choices, new rules</Title>
          <p>
            The village agreed on: <strong>{picked.map((key) => RULES[key].name).join(', ')}</strong>
          </p>
        </div>
      </Village>
      <section className="bw-dock bw-guess">
        <div>
          <h2 id="question">Where will the water end up this time?</h2>
          <input
            type="range"
            min={MIN_DEPTH}
            max={DEEPEST}
            value={guess}
            aria-labelledby="question"
            aria-valuetext={`${guess} metres down`}
            style={{ '--done': `${((guess - MIN_DEPTH) / (DEEPEST - MIN_DEPTH)) * 100}%` }}
            onChange={(e) => onGuess(Number(e.target.value))}
          />
          <p>{prediction === null ? 'Move the slider to guess.' : `Your guess: ${prediction} m down`}</p>
        </div>
        <button
          type="button"
          className="bw-primary"
          aria-disabled={prediction === null}
          onClick={() => prediction !== null && onCompare()}
        >
          Show the answer
        </button>
      </section>
    </main>
  )
}
