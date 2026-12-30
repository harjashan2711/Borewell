import { useEffect, useMemo, useState } from 'react'
import { Village } from '../components/index.js'
import { prefersStill } from '../components/hooks.js'
import { compareSentence, guessSentence, skippedDrills } from '../explain.js'
import { SEASONS } from '../logic.js'
import { DISCLAIMER, RULES } from '../text.js'
import { RuleNotices, Title, Totals } from './parts.jsx'
import './screens.css'

/** How the first match ended, and the village's chance to agree on rules. */
function Ending({ before, rules, onToggle, onReplay, onNewMatch }) {
  const picked = Object.values(rules).filter(Boolean).length
  return (
    <main className="bw bw-stage bw-ending">
      <Village history={before}>
        <div className="bw-heading bw-plate">
          <Title>After {SEASONS} seasons</Title>
          <Totals state={before.at(-1)} />
        </div>
      </Village>
      <section className="bw-dock bw-decide">
        <h2>Rewind. What should the village agree on?</h2>
        <RuleNotices rules={rules} onToggle={onToggle} />
        <div className="bw-choices">
          <button
            type="button"
            className="bw-primary"
            aria-disabled={!picked}
            onClick={() => picked && onReplay()}
          >
            {picked ? 'Replay with these rules' : 'Pick a rule'}
          </button>
          <button type="button" className="bw-plain" onClick={onNewMatch}>
            Start a new match
          </button>
        </div>
        <p className="bw-small">{DISCLAIMER}</p>
      </section>
    </main>
  )
}

function Future({ title, detail, history, guess }) {
  return (
    <section className="bw-future">
      <header>
        <h2>{title}</h2>
        <p>{detail}</p>
      </header>
      <Village history={history} guess={guess} compact />
      <Totals state={history.at(-1)} />
    </section>
  )
}

const when = (at) => (at === 0 ? 'Start' : `Season ${at}`)

/** Both futures play through their seasons together, then the answer is written on top. */
function TwoFutures({ before, after, prediction, rules, onToggle, onAnswer, onNewMatch }) {
  const last = before.length - 1
  const [at, setAt] = useState(() => (prefersStill() ? last : 0))
  const [playing, setPlaying] = useState(() => !prefersStill())
  const running = playing && at < last
  const [seen, setSeen] = useState(prefersStill)
  if (at === last && !seen) setSeen(true)

  useEffect(() => {
    if (seen) onAnswer?.()
  }, [seen, onAnswer])

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => setAt(at + 1), at === 0 ? 1800 : 1300)
    return () => clearTimeout(timer)
  }, [running, at])

  const left = useMemo(() => before.slice(0, at + 1), [before, at])
  const right = useMemo(() => after.slice(0, at + 1), [after, at])
  const skipped = skippedDrills(before, after)
  const names = Object.keys(RULES).filter((key) => after[0].rules[key]).map((key) => RULES[key].name)

  return (
    <main className="bw bw-compare">
      <div className="bw-verdict">
        <Title>Two futures</Title>
        <div aria-live="polite">
          {seen ? (
            <>
              <p>{compareSentence(before[last], after[last])}</p>
              {prediction !== null && <p>{guessSentence(prediction, after[last].waterDepth)}</p>}
              {skipped.length > 0 && (
                <p>Not enough money to drill under these rules in season {skipped.join(', ')}.</p>
              )}
            </>
          ) : (
            <p>You plant the same crops in both. Watch the seasons run.</p>
          )}
        </div>
      </div>
      <div className="bw-futures">
        <Future title="Without rules" detail="What you just played" history={left} guess={null} />
        <Future title="With village rules" detail={names.join(', ')} history={right} guess={prediction} />
      </div>
      <div className="bw-timeline">
        <button
          type="button"
          className="bw-plain"
          onClick={() => {
            if (at >= last) setAt(0)
            setPlaying(!running)
          }}
        >
          {running ? 'Pause' : at >= last ? 'Watch again' : 'Play on'}
        </button>
        <input
          type="range"
          min="0"
          max={last}
          value={at}
          aria-label="Season"
          aria-valuetext={when(at)}
          style={{ '--done': `${(at / last) * 100}%` }}
          onChange={(e) => {
            setPlaying(false)
            setAt(Number(e.target.value))
          }}
        />
        <output>{when(at)}</output>
      </div>
      <section className="bw-dock bw-decide">
        <h2>Try a different decision</h2>
        <RuleNotices rules={rules} onToggle={onToggle} />
        <div className="bw-choices">
          <button type="button" className="bw-primary" onClick={onNewMatch}>
            Start a new match
          </button>
        </div>
        <p className="bw-small">{DISCLAIMER}</p>
      </section>
    </main>
  )
}

/** `before` and `after` hold every state of a match; `after` is null until the comparison. */
export function Result(props) {
  return props.after ? <TwoFutures {...props} /> : <Ending {...props} />
}
