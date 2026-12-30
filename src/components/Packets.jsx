// Printed seed-packet pictures, one per crop.
const INK = '#3b2230'

const pictures = {
  paddy: (
    <>
      <path d="M50 98C48 70 38 48 20 34M50 98C49 66 46 40 38 16M50 98C51 66 56 40 66 17M50 98C54 72 64 52 82 40" stroke={INK} strokeWidth="7" />
      <path d="M50 98C48 70 38 48 20 34M50 98C49 66 46 40 38 16M50 98C51 66 56 40 66 17M50 98C54 72 64 52 82 40" stroke="#2f8f4a" strokeWidth="3.4" />
      {[[38, 16, -30], [66, 17, 28], [20, 34, -55], [82, 40, 50]].map(([x, y, turn]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`} fill="#ffc72e" stroke={INK} strokeWidth="1.6">
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(0 ${i * 6 - 8})`}>
              <ellipse cx="-3.4" cy="2" rx="2.7" ry="4.6" transform="rotate(-28)" />
              <ellipse cx="3.4" cy="2" rx="2.7" ry="4.6" transform="rotate(28)" />
            </g>
          ))}
          <ellipse cy="-11" rx="2.6" ry="4.8" />
        </g>
      ))}
    </>
  ),
  maize: (
    <>
      <path d="M50 8C33 14 31 60 42 84H58C69 60 67 14 50 8Z" fill="#ffc72e" stroke={INK} strokeWidth="2.6" />
      <path d="M36 28Q50 34 64 28M34 38Q50 44 66 38M34 48Q50 54 66 48M36 58Q50 64 64 58M43 14Q39 44 44 72M50 9V74M57 14Q61 44 56 72" stroke="#b06a10" strokeWidth="1.7" />
      <path d="M50 97C26 88 18 62 21 38C32 50 42 62 48 88M50 97C74 88 82 62 79 38C68 50 58 62 52 88" fill="#3f9a4c" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M27 54Q34 76 46 90M73 54Q66 76 54 90" stroke={INK} strokeWidth="1.4" />
    </>
  ),
  pulses: (
    <>
      <path d="M12 60C24 26 62 12 90 26C82 58 44 76 12 60Z" fill="#6cb04a" stroke={INK} strokeWidth="2.6" />
      <path d="M22 57C38 34 60 24 80 30C70 50 44 62 22 57Z" fill="#3f8240" stroke={INK} strokeWidth="1.4" />
      {[[33, 51, 6], [46, 45, 7], [59, 38, 7], [71, 33, 5.5]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#f28a2e" stroke={INK} strokeWidth="1.8" />
      ))}
      <path d="M90 26Q96 18 92 10" stroke={INK} strokeWidth="3" />
      {[[26, 82], [44, 88], [60, 78], [76, 86], [80, 66]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="6" fill="#f28a2e" stroke={INK} strokeWidth="1.8" />
          <path d={`M${x - 2.5} ${y - 2}q2-2 4 -.6`} stroke="#fff4dc" strokeWidth="1.5" />
        </g>
      ))}
    </>
  ),
}

export function PacketPicture({ crop }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" strokeLinecap="round" aria-hidden="true">
      {pictures[crop]}
    </svg>
  )
}
