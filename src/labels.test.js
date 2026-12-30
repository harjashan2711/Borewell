import test from 'node:test'
import assert from 'node:assert/strict'
import { overlap, placeGuessLabel, textBox } from './labels.js'

const HEIGHT = 240
const SKY = 30
const GUTTER = 24
const yOf = (depth) => SKY + (depth / 70) * (HEIGHT - SKY)

// The same boxes Picture() draws: name, depth label and the "Dry" tag of every well.
function wellLabels(wells, width) {
  const step = (width - GUTTER) / wells.length
  return wells.flatMap((well, i) => {
    const x = GUTTER + step * (i + 0.5)
    const end = yOf(Math.min(well.depth, 70))
    const boxes = [
      textBox(`Farmer ${i}`, x, i % 2 ? 23 : 11),
      textBox(`${well.depth} m`, x, well.depth > 70 ? HEIGHT - 5 : end + 12),
    ]
    if (well.dry) boxes.push({ x0: x - 15, x1: x + 15, y0: end - 36, y1: end - 7 })
    return boxes
  })
}

test('the guess label covers no well label, wherever the guess is', () => {
  const depths = [40, 60, 80]
  let checked = 0
  for (const width of [170, 340]) {
    for (const a of depths) for (const b of depths) for (const c of depths) for (const d of depths) {
      for (const dry of [false, true]) {
        const wells = [a, b, c, d].map((depth) => ({ depth, dry }))
        const avoid = wellLabels(wells, width)
        for (let guess = 5; guess <= 70; guess += 2) {
          const lineY = yOf(guess)
          const spot = placeGuessLabel({ lineY, width, height: HEIGHT, gutter: GUTTER, avoid })
          const box = textBox('Guess', spot.x, spot.y, spot.anchor)
          assert.ok(
            avoid.every((other) => overlap(box, other) === 0),
            `covers a label: width ${width}, wells ${a}/${b}/${c}/${d}, dry ${dry}, guess ${guess}`,
          )
          assert.ok(box.x0 >= GUTTER && box.x1 <= width && box.y0 >= 0 && box.y1 <= HEIGHT)
          checked++
        }
      }
    }
  }
  assert.ok(checked > 4000)
})

test('the label keeps its usual place when nothing is in the way', () => {
  const spot = placeGuessLabel({ lineY: 100, width: 340, height: HEIGHT, gutter: GUTTER, avoid: [] })
  assert.deepEqual(spot, { x: 337, y: 95, anchor: 'end' })
})
