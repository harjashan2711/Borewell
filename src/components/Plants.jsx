// Crops, drawn with their roots at 0,0 and growing upwards.

function Paddy() {
  return (
    <g fill="none" strokeLinecap="round">
      <path d="M0 0Q-2-14-9-22M0 0Q-1-16-3-28M0 0Q1-16 4-29M0 0Q3-13 10-21" stroke="#3f8f3a" strokeWidth="2.4" />
      <path d="M-3-28q-3-3-6 1M4-29q4-3 7 2M10-21q4-1 5 4" stroke="#f0c648" strokeWidth="3.2" />
    </g>
  )
}

function Maize() {
  return (
    <g strokeLinecap="round">
      <path d="M0 0V-46" stroke="#4d8b34" strokeWidth="3" />
      <path d="M0-12Q-10-24-15-14Q-8-16 0-8ZM0-22Q11-36 16-24Q8-27 0-17ZM0-33Q-9-45-13-35Q-7-37 0-29Z" fill="#69a83c" />
      <path d="M2-20q7-3 8-13q-8 1-8 13Z" fill="#f7b92e" stroke="#c98412" strokeWidth=".8" />
      <path d="M0-46l-5-8M0-46v-10M0-46l5-8" stroke="#d9a441" strokeWidth="1.8" />
    </g>
  )
}

function Pulses() {
  return (
    <g>
      <path d="M0 0v-8" stroke="#4d6b2f" strokeWidth="2.4" />
      <circle cx="-6" cy="-8" r="6" fill="#4f8248" />
      <circle cx="6" cy="-8" r="6" fill="#4f8248" />
      <circle cx="0" cy="-13" r="7" fill="#66995a" />
      <path d="M-7-5q-2 5 1 6M6-6q3 4 0 7" stroke="#d8d06a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="-3" cy="-15" r="1.8" fill="#f6e27a" />
      <circle cx="4" cy="-12" r="1.8" fill="#f6e27a" />
    </g>
  )
}

function Stubble() {
  return (
    <path
      d="M-5 0l-2-8M0 0l1-11l5-2M5 0l3-6"
      stroke="#94714a"
      strokeWidth="2.2"
      fill="none"
      strokeLinecap="round"
    />
  )
}

const PLANTS = { paddy: Paddy, maize: Maize, pulses: Pulses, stubble: Stubble }
const SPACING = { paddy: 15, maize: 21, pulses: 21, stubble: 18 }

/** One field of a crop, `width` px wide, starting at 0,0. */
export function Field({ kind, width, scale }) {
  const Plant = PLANTS[kind]
  const gap = SPACING[kind] * scale
  const count = Math.max(2, Math.floor(width / gap))
  const inset = (width - (count - 1) * gap) / 2
  return (
    <g>
      <g className="bw-row-back">
        {Array.from({ length: count - 1 }, (_, i) => (
          <g key={i} transform={`translate(${inset + (i + 0.5) * gap} ${-3 * scale}) scale(${scale * 0.88})`}>
            <Plant />
          </g>
        ))}
      </g>
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${inset + i * gap} 0) scale(${scale})`}>
          <g className="bw-plant" style={{ animationDelay: `${i * 45}ms, ${-i * 370}ms` }}>
            <Plant />
          </g>
        </g>
      ))}
    </g>
  )
}
