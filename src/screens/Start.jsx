import { Village } from '../components/index.js'
import { createState } from '../logic.js'
import { DISCLAIMER, QUESTION, SHARED, TAGLINE, TITLE } from '../text.js'
import { Title } from './parts.jsx'
import './screens.css'

const VILLAGE = [createState()]

export function Start({ onPlay }) {
  return (
    <main className="bw bw-stage bw-start">
      <Village history={VILLAGE} compact>
        <div className="bw-heading bw-cover">
          <Title>{TITLE}</Title>
          <p>{TAGLINE}</p>
        </div>
      </Village>
      <section className="bw-dock bw-invite">
        <div>
          <h2>{QUESTION}</h2>
          <p>{SHARED}</p>
        </div>
        <div>
          <button type="button" className="bw-primary" onClick={onPlay}>
            Play
          </button>
          <p className="bw-small">{DISCLAIMER}</p>
        </div>
      </section>
    </main>
  )
}
