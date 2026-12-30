// Where to write "Guess" on the picture so it never covers another label.
// Boxes are { x0, x1, y0, y1 } in picture units.

const CHAR = 6.5 // about the width of one bold 10px character
const ASCENT = 9
const DESCENT = 2

export const textWidth = (text) => text.length * CHAR

// The box a piece of text covers. anchor is 'start', 'middle' or 'end', as in SVG.
export function textBox(text, x, baseline, anchor = 'middle') {
  const w = textWidth(text)
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2
  return { x0, x1: x0 + w, y0: baseline - ASCENT, y1: baseline + DESCENT }
}

function overlap(a, b) {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)
  return w > 0 && h > 0 ? w * h : 0
}

// Tries the right end above the line first, then the left end, then slides along the line,
// then below it, then moves away from the line one step at a time. Returns { x, y, anchor } for the text.
// If nothing is free it takes the least covered spot.
export function placeGuessLabel({ lineY, width, height, gutter, avoid, text = 'Guess' }) {
  const w = textWidth(text)
  const slides = []
  for (let x = width - 3 - w - 6; x > gutter + 3 + 6; x -= 6) slides.push({ x, anchor: 'start' })
  const ends = [{ x: width - 3, anchor: 'end' }, { x: gutter + 3, anchor: 'start' }, ...slides]
  // Closest to the line first; above the line before below it.
  const offsets = [-5]
  for (let d = 1; d <= 90; d++) offsets.push(12 + d - 1, -5 - d)
  offsets.sort((a, b) => Math.abs(a - 3.5) - Math.abs(b - 3.5) || a - b)
  const spots = offsets.flatMap((dy) => ends.map((end) => ({ ...end, y: lineY + dy })))

  let best = null
  for (const spot of spots) {
    const box = textBox(text, spot.x, spot.y, spot.anchor)
    if (box.y0 < 0 || box.y1 > height) continue
    const covered = avoid.reduce((sum, other) => sum + overlap(box, other), 0)
    if (covered === 0) return spot
    if (!best || covered < best.covered) best = { ...spot, covered }
  }
  return best ?? spots[0]
}

export { overlap }
