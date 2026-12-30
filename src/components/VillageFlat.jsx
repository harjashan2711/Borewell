import { Field } from './Plants.jsx'
import { DRILL_METRES, START_DEPTH } from '../logic.js'
import { DEEPEST, FARMER_COLOURS, dryness, isDry, metres } from './gameInfo.js'
import { useSize } from './hooks.js'

/** Space on the left for the depth ruler. The money strip uses it to line up. */
const rulerWidth = (width, compact) => (compact ? 0 : width < 700 ? 40 : 72)

const move = (x, y) => ({ transform: `translate(${x}px, ${y}px)` })

function Scenery() {
  const trees = [30, 62, 88, 214, 236, 470, 498, 520, 548, 742, 770, 968, 990, 1016, 1140, 1168]
  return (
    <g>
      <g fill="#7fa184">
        {trees.map((x, i) => (
          <ellipse key={x} cx={x} cy={96 - (i % 3) * 5} rx={i % 2 ? 11 : 17} ry={26 + (i % 3) * 8} />
        ))}
        <rect y="104" width="1200" height="20" />
      </g>
      {/* Painted overhead tanks are a familiar sight on Punjab's rooftops. */}
      <g>
        <path d="M322 112l6-52h24l6 52M326 88h28" stroke="#b9805a" strokeWidth="4" fill="none" />
        <circle cx="340" cy="44" r="20" fill="#f6efe0" />
        <path d="M340 34l9 7-3 10h-12l-3-10ZM340 34v-10M349 41l10-3M346 51l6 9M334 51l-6 9M331 41l-10-3" fill="#43372f" stroke="#43372f" strokeWidth="2" />
      </g>
      <g>
        <rect x="118" y="76" width="70" height="40" fill="#e8b98a" />
        <rect x="112" y="70" width="82" height="8" fill="#c98b5e" />
        <rect x="140" y="92" width="16" height="24" fill="#5f7f86" />
        <rect x="600" y="82" width="92" height="34" fill="#efd3a6" />
        <rect x="594" y="76" width="104" height="8" fill="#c98b5e" />
        <rect x="616" y="92" width="14" height="12" fill="#7f5b45" />
        <rect x="656" y="92" width="14" height="24" fill="#7f5b45" />
        <rect x="850" y="72" width="64" height="44" fill="#dfa679" />
        <rect x="844" y="66" width="76" height="8" fill="#b57549" />
        <rect x="872" y="90" width="16" height="26" fill="#5f7f86" />
      </g>
    </g>
  )
}

const STRATA = [
  { from: 3, colour: '#8f6238' },
  { from: 13, colour: '#a9783f' },
  { from: 28, colour: '#8c5f3d' },
  { from: 43, colour: '#6f4a36' },
  { from: 58, colour: '#573a2e' },
  { from: 85, colour: '#432d26' },
]

function layerPath(from, width, seed) {
  const step = 90
  let d = `M-10 ${from}`
  for (let x = -10; x < width + step; x += step) {
    const lift = Math.sin(x * 0.011 + seed * 2.1) * 1.3
    d += `Q${x + step / 2} ${from + lift + (seed % 2 ? 0.8 : -0.8)} ${x + step} ${from + lift / 2}`
  }
  return `${d}V400H-10Z`
}

const PEBBLES = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 0.618034) % 1,
  depth: 5 + ((i * 7.31) % 78),
  r: 2 + (i % 4) * 1.3,
}))

function Farmer({ colour, sad }) {
  return (
    <g className={sad ? 'bw-farmer is-sad' : 'bw-farmer'}>
      <path d="M-5 0v-13h10V0h-4v-9h-2V0Z" fill="#e9dfca" />
      <path d="M-8-10l2-20q6-4 12 0l2 20Z" fill="#fff8e8" />
      <path d="M-6-28l-4 13M6-28l4 13" stroke="#fff8e8" strokeWidth="4" strokeLinecap="round" />
      <g className="bw-head">
        <circle cy="-37" r="6.4" fill="#9b613c" />
        <path d="M-8-38q0-11 8-11t8 11q-8-5-16 0Z" fill={colour} />
        <path d="M-7-39Q0-49 7-41" stroke="#fff" strokeOpacity=".45" strokeWidth="1.6" fill="none" />
      </g>
    </g>
  )
}

function Well({ farmer, colour, dry, pxPerM, waterY, groundY, height, scale, compact, drillTo }) {
  const bottom = farmer.wellDepth * pxPerM
  const room = height - groundY
  const offScreen = bottom + 24 > room
  const pipe = compact ? 5 : Math.max(8, 13 * scale)
  return (
    <g className={dry ? 'bw-well is-dry' : 'bw-well'}>
      {drillTo && (
        <rect
          className="bw-drill-ghost"
          x={-pipe / 2}
          y={bottom}
          width={pipe}
          height={(drillTo - farmer.wellDepth) * pxPerM}
        />
      )}
      <rect className="bw-pipe-edge" x={-pipe / 2 - 2} width={pipe + 4} height="1" style={{ transform: `scaleY(${bottom + 2})` }} />
      <rect className="bw-pipe" x={-pipe / 2} width={pipe} height="1" style={{ transform: `scaleY(${bottom})` }} />
      {!dry && <line className="bw-flow" y1={waterY - groundY} y2="0" strokeWidth={pipe * 0.42} />}
      <g className="bw-slide" style={move(0, bottom)}>
        <path d={`M${-pipe / 2} -14h${pipe}M${-pipe / 2} -9h${pipe}M${-pipe / 2} -4h${pipe}`} className="bw-strainer" />
      </g>
      {!compact && (
        <g className="bw-slide" style={move(0, offScreen ? room - 10 : bottom + 18)}>
          <text className="bw-well-label" textAnchor="middle">
            {dry ? 'Dry' : `${farmer.wellDepth} m${offScreen ? ' ↓' : ''}`}
          </text>
        </g>
      )}
      <g transform={`scale(${scale})`}>
        {!dry && <path className="bw-spout" d="M-15-15q-8 0-8 15" />}
        <path d="M0-15h-15" stroke="#51606a" strokeWidth="5" />
        <rect x="-11" y="-24" width="22" height="24" rx="3" fill={colour} stroke="#2a1c17" strokeWidth="1.5" />
        <rect x="-6" y="-19" width="12" height="5" rx="1" fill="#fff" fillOpacity=".7" />
      </g>
    </g>
  )
}

function describe(state) {
  const farmers = state.farmers
    .map((f) => `${f.name}: ${f.crop}, well ${f.wellDepth} m${isDry(f, state.waterDepth) ? ', dry' : ''}`)
    .join('. ')
  return `Village cross-section. Water is ${metres(state.waterDepth)} down. ${farmers}.`
}

function Scene({ history, state, guess, width, height, compact, drillPending }) {
  const { waterDepth, farmers, rules, season } = state
  const ruler = rulerWidth(width, compact)
  const column = (width - ruler) / farmers.length
  const scale = Math.min(1.35, Math.max(0.36, column / 165))
  const groundY = Math.round(height * (compact ? 0.32 : 0.4))

  const yours = farmers[0].wellDepth + (drillPending ? DRILL_METRES : 0)
  const reach = Math.max(DEEPEST, waterDepth + 4)
  const pxPerM = (height - groundY) / reach
  const waterY = groundY + waterDepth * pxPerM
  const lost = Math.max(0, waterDepth - START_DEPTH)

  const haze = dryness(state)

  const wave = Array.from({ length: Math.ceil(width / 80) + 2 }, () => 'q20-5 40 0t40 0').join('')
  const tickStep = 10
  const ticks = Array.from({ length: Math.floor(reach / tickStep) + 1 }, (_, i) => i * tickStep)
  const sceneryHeight = Math.min(groundY * 0.62, 150)

  return (
    <svg className="bw-scene" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={describe(state)}>
      <defs>
        <linearGradient id="bw-sky" x2="0" y2="1">
          <stop stopColor="#74b9c9" />
          <stop offset="1" stopColor="#dcebcf" />
        </linearGradient>
        <linearGradient id="bw-haze" x2="0" y2="1">
          <stop stopColor="#dfa65a" />
          <stop offset="1" stopColor="#f6dfa9" />
        </linearGradient>
        <linearGradient id="bw-water" x2="0" y2="1">
          <stop stopColor="#2ba0cf" stopOpacity=".95" />
          <stop offset=".35" stopColor="#14698f" stopOpacity=".94" />
          <stop offset="1" stopColor="#0b3f5c" stopOpacity=".96" />
        </linearGradient>
      </defs>

      <rect width={width} height={groundY + 2} fill="url(#bw-sky)" />
      <rect className="bw-fade" width={width} height={groundY + 2} fill="url(#bw-haze)" style={{ opacity: haze }} />
      <circle
        className="bw-sun"
        cx={ruler + column * 2.68}
        cy={groundY * 0.5}
        r={Math.min(46, groundY * 0.17)}
        fill="#fff3c4"
        style={{ transform: `scale(${1 + haze * 0.45})` }}
      />
      <svg y={groundY - sceneryHeight} width={width} height={sceneryHeight} viewBox="0 0 1200 120" preserveAspectRatio="xMidYMax slice">
        <Scenery />
      </svg>
      {season > 1 && (
        <g key={season} className="bw-rain" aria-hidden="true">
          {Array.from({ length: Math.ceil(width / (rules.canal ? 16 : 24)) }, (_, i) => (
            <line
              key={i}
              x1={i * (rules.canal ? 16 : 24) + 8}
              x2={i * (rules.canal ? 16 : 24)}
              y1={-30}
              y2={-6}
              style={{ '--fall': `${groundY + 20}px`, animationDelay: `${(i * 137) % 600}ms` }}
            />
          ))}
        </g>
      )}
      <rect className="bw-fade" y={groundY - 9 * scale} width={width} height={9 * scale} fill="#4fb3d9" style={{ opacity: rules.canal ? 1 : 0 }} />

      <rect y={groundY} width={width} height={height - groundY} fill="#6b4a2c" />
      <g className="bw-slide" style={{ transform: `translateY(${groundY}px) scaleY(${pxPerM})` }}>
        {STRATA.map((layer, i) => (
          <path key={layer.from} d={layerPath(layer.from, width, i)} fill={layer.colour} />
        ))}
      </g>
      {PEBBLES.slice(0, compact ? 24 : 70).map((p, i) => (
        <g key={i} className="bw-slide" style={move(p.x * width, groundY + p.depth * pxPerM)}>
          <ellipse rx={p.r * 1.5} ry={p.r} fill={i % 3 ? '#d6b078' : '#3d2a20'} opacity=".35" />
        </g>
      ))}

      <g className="bw-slide" style={{ transform: `translateY(${groundY + START_DEPTH * pxPerM}px) scaleY(${lost * pxPerM})` }}>
        <rect width={width} height="1" fill="#f3d9a4" opacity=".2" />
      </g>
      <g className="bw-slide" style={move(0, waterY)}>
        <path className="bw-wave" d={`M-80 0${wave}V${height}H-80Z`} fill="#7fd0ea" />
        <path className="bw-wave is-slow" d={`M-80 5${wave}V${height}H-80Z`} fill="url(#bw-water)" />
      </g>
      <g className="bw-slide" style={move(0, groundY + START_DEPTH * pxPerM)}>
        <g className="bw-fade" style={{ opacity: lost > 1.5 ? 1 : 0 }}>
          <line className="bw-start-line" x1={ruler} x2={width} />
          {!compact && (
            <text className="bw-start-label" x={ruler + 8} y="-7">
              {column > 150 ? 'Water started here' : 'Start'}
            </text>
          )}
        </g>
      </g>

      {history.slice(0, -1).map((past, i) => (
        <line key={i} x2={width} y1={groundY + past.waterDepth * pxPerM} y2={groundY + past.waterDepth * pxPerM} stroke="#fff" strokeOpacity=".45" />
      ))}
      {guess !== null && (
        <g transform={`translate(0 ${groundY + guess * pxPerM})`}>
          <line x2={width} stroke="#e5342b" strokeWidth="4" />
          <text className="bw-start-label" x={width - 6} y="-7" textAnchor="end">Guess</text>
        </g>
      )}

      {farmers.map((farmer, i) => {
        const dry = isDry(farmer, waterDepth)
        const kind = dry ? 'stubble' : farmer.crop
        const colour = FARMER_COLOURS[i % FARMER_COLOURS.length]
        const wellX = column * (compact ? 0.78 : 0.7)
        const fieldWidth = wellX - 22 * scale - column * 0.05
        return (
          <g key={farmer.name} transform={`translate(${ruler + i * column} ${groundY})`}>
            <rect x={column * 0.03} width={column * 0.94} height={7 * scale + 2} rx="3" fill={dry ? '#c79f68' : '#47331f'} className="bw-tint" />
            {!dry && farmer.crop === 'paddy' && (
              <rect x={column * 0.05} y="-2" width={fieldWidth} height={4 * scale + 2} rx="2" fill="#8fd3e6" />
            )}
            <g transform={`translate(${column * 0.05} 1)`}>
              <Field key={kind} kind={kind} width={fieldWidth} scale={scale} />
            </g>
            <g transform={`translate(${wellX} 0)`}>
              <Well
                farmer={farmer}
                colour={colour}
                dry={dry}
                pxPerM={pxPerM}
                waterY={waterY}
                groundY={groundY}
                height={height}
                scale={scale}
                compact={compact}
                drillTo={i === 0 && drillPending ? yours : null}
              />
            </g>
            {!compact && (
              <g transform={`translate(${column * 0.7 + 25 * scale} 1) scale(${scale})`}>
                <Farmer colour={colour} sad={dry} />
              </g>
            )}
          </g>
        )
      })}

      {!compact && (
        <g>
          <rect y={groundY} width={ruler} height={height - groundY} fill="#2a1c17" fillOpacity=".62" />
          {ticks.map((tick) => (
            <g key={tick} className="bw-slide" style={move(0, groundY + tick * pxPerM)}>
              <line x1={ruler - 7} x2={ruler} stroke="#f6e6c8" strokeWidth="1.5" />
              {tick > 0 && Math.abs(tick - waterDepth) * pxPerM > 17 && tick * pxPerM < height - groundY - 6 && (
                <text className="bw-tick" x={ruler - 11} y="4" textAnchor="end">
                  {tick}
                </text>
              )}
            </g>
          ))}
          <g className="bw-slide" style={move(0, waterY)}>
            <path d={`M0-12H${ruler - 6}L${ruler + 4} 0L${ruler - 6} 12H0Z`} fill="#bfeaf8" />
            <text className="bw-level" x={(ruler - 5) / 2} y="5" textAnchor="middle">
              {waterDepth.toFixed(ruler < 50 ? 0 : 1)}
              {ruler < 50 ? 'm' : ' m'}
            </text>
          </g>
        </g>
      )}
    </svg>
  )
}

/** Flat SVG drawing of the village, used when a device cannot run 3D. */
export function VillageFlat({ history, guess = null, compact = false, drillPending = false, children }) {
  const [ref, size] = useSize()
  const state = history.at(-1)
  return (
    <div className="bw bw-village" ref={ref} style={{ '--ruler': `${size ? rulerWidth(size.width, compact) : 0}px` }}>
      {size && size.width > 0 && size.height > 0 && (
        <Scene history={history} guess={guess} state={state} width={size.width} height={size.height} compact={compact} drillPending={drillPending} />
      )}
      {children}
    </div>
  )
}
