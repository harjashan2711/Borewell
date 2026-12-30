import test from 'node:test'
import assert from 'node:assert/strict'
import { CANAL_RECHARGE, CROPS, MIN_DEPTH, NO_RULES, RECHARGE, createState, step } from './logic.js'
import { replay } from './bots.js'
import {
  LITTLE_HELP,
  balance,
  capitalise,
  compareSentence,
  cropDrop,
  drillingLine,
  explainSeason,
  gain,
  guessSentence,
  round,
  skippedDrills,
} from './explain.js'

const ALL_RULES = { canal: true, lateSowing: true, cropSwitch: true }
const all = (crop, drill = false) => Array(4).fill({ crop, drill })

function season(state, choices) {
  return explainSeason(state, step(state, choices))
}

test('a plain season lists each farmer and the rain', () => {
  const result = season(createState(), all('paddy'))
  assert.deepEqual(result.farmers.map((f) => f.drop), Array(4).fill(CROPS.paddy.drop))
  assert.equal(result.rain, RECHARGE)
  assert.equal(result.canal, 0)
  assert.equal(result.reason, 'Four farmers grew paddy. The water fell 4.4 m.')
})

test('mixed crops are counted in one line', () => {
  const choices = [...all('paddy').slice(1), { crop: 'maize' }]
  assert.equal(
    season(createState(), choices).reason,
    'Three farmers grew paddy, one grew maize. The water fell 3.35 m.',
  )
})

test('a dry well lowers the water by nothing', () => {
  const state = createState()
  state.waterDepth = 41
  state.farmers[0].dry = true
  state.farmers.slice(1).forEach((f) => (f.wellDepth = 60))
  const result = season(state, all('paddy'))
  assert.equal(result.farmers[0].drop, 0)
  assert.equal(result.farmers[0].pumped, false)
  assert.equal(result.change, 3)
  assert.match(result.reason, /One dry well pumped nothing/)
})

test('drilling a dry well makes it pump again', () => {
  const state = createState()
  state.waterDepth = 45
  state.farmers[0].money = 200
  const result = season(state, all('paddy', true))
  assert.equal(result.farmers[0].drilled, true)
  assert.equal(result.farmers[0].drop, CROPS.paddy.drop)
  assert.equal(result.farmers[1].drilled, false)
  assert.equal(result.farmers[1].drop, 0)
})

test('late sowing lowers the drop for paddy only', () => {
  const rules = { ...NO_RULES, lateSowing: true }
  assert.equal(cropDrop('paddy', rules), 1.12)
  assert.equal(cropDrop('maize', rules), CROPS.maize.drop)
  const result = season(createState(rules), all('paddy'))
  assert.equal(result.pumped, 4.48)
  assert.match(result.reason, /Late sowing cut each paddy well to 1\.12 m/)
})

test('canal water is counted apart from rain', () => {
  const result = season(createState({ ...NO_RULES, canal: true }), all('paddy'))
  assert.equal(result.canal, CANAL_RECHARGE)
  assert.equal(result.change, 3.6)
  assert.match(result.reason, /The canal put back 0\.8 m/)
})

test('refill above the minimum depth is shown as lost', () => {
  const state = createState({ ...NO_RULES, canal: true })
  state.waterDepth = MIN_DEPTH + 0.5
  const result = season(state, all('pulses'))
  assert.equal(result.change, -0.5)
  assert.equal(result.cutOff, 0.7)
  assert.match(result.reason, /rose 0\.5 m\. It cannot rise any higher/)
})

test('the parts add up to the change in every season of a full match', () => {
  const moves = Array(10).fill({ crop: 'paddy', drill: true })
  for (const rules of [NO_RULES, ALL_RULES]) {
    const history = replay(moves, rules)
    history.slice(1).forEach((after, i) => {
      const r = explainSeason(history[i], after)
      const drops = r.farmers.reduce((sum, f) => sum + f.drop, 0)
      assert.equal(round(drops - r.rain - r.canal + r.cutOff), r.change)
    })
  }
})

test('a drill that the new rules could not afford is reported', () => {
  const history = (wells) => wells.map((wellDepth) => ({ farmers: [{ wellDepth }] }))
  assert.deepEqual(skippedDrills(history([40, 40, 60, 60]), history([40, 40, 40, 40])), [2])
  assert.deepEqual(skippedDrills(history([40, 60]), history([40, 60])), [])
})

test('money is shown as whole numbers, balances rounded down', () => {
  assert.equal(balance(199.75), 199) // never looks like 200 when Drill cannot be paid for
  assert.equal(balance(200), 200)
  assert.equal(balance(0), 0)
  assert.equal(gain(61.75), 62)
  assert.equal(gain(90), 90)
  assert.equal(`${gain(-0.4)}`, '0') // no "-0" on screen
})

test('crop names start with a capital letter', () => {
  assert.deepEqual(Object.keys(CROPS).map(capitalise), ['Paddy', 'Maize', 'Pulses'])
  assert.equal(capitalise(''), '')
})

// A final state with only what the comparison reads.
const ended = (waterDepth, dryWells) => ({
  waterDepth,
  farmers: [0, 1, 2, 3].map((i) => ({ dry: i < dryWells })),
})

test('the comparison says how much higher the water ended and that no wells went dry', () => {
  assert.equal(
    compareSentence(ended(49, 2), ended(34, 0)),
    'Same choices from you. The water ended 15 m higher and no wells went dry.',
  )
})

test('the comparison does not oversell a small help or wells that still went dry', () => {
  assert.ok(LITTLE_HELP > 2 && LITTLE_HELP <= 3)
  assert.equal(
    compareSentence(ended(49, 2), ended(47, 2)),
    'Same choices from you. The rules helped only a little: the water ended 2 m higher and two wells still went dry, the same as without rules.',
  )
  assert.equal(
    compareSentence(ended(49, 3), ended(40, 1)),
    'Same choices from you. The water ended 9 m higher and one well still went dry, down from three.',
  )
  // Exactly at the limit counts as a real difference.
  assert.match(compareSentence(ended(33, 0), ended(30, 0)), /ended 3 m higher/)
  assert.doesNotMatch(compareSentence(ended(33, 0), ended(30, 0)), /only a little/)
})

test('the comparison is honest when nothing changes or the rules make it worse', () => {
  assert.equal(
    compareSentence(ended(30, 1), ended(30, 1)),
    'Same choices from you. The water ended at the same depth. One well still went dry, the same as without rules.',
  )
  assert.equal(
    compareSentence(ended(30, 0), ended(20, 0)),
    'Same choices from you. The water ended 10 m higher and no wells went dry in either future.',
  )
  assert.equal(
    compareSentence(ended(30, 0), ended(33, 2)),
    'Same choices from you. The rules made it worse: the water ended 3 m lower and two wells went dry, none without rules.',
  )
  assert.match(compareSentence(ended(30, 2), ended(33, 3)), /three wells went dry, up from two/)
})

test('the comparison sentence matches real matches under every rule combination', () => {
  const kinds = ['paddy', 'maize', 'pulses']
  const plans = [
    Array(10).fill({ crop: 'paddy', drill: false }),
    Array(10).fill({ crop: 'maize', drill: true }),
    Array.from({ length: 10 }, (_, i) => ({ crop: kinds[i % 3], drill: i % 2 === 0 })),
  ]
  const ruleSets = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({
    canal: !!(n & 1),
    lateSowing: !!(n & 2),
    cropSwitch: !!(n & 4),
  }))
  for (const moves of plans) {
    const before = replay(moves, NO_RULES).at(-1)
    for (const rules of ruleSets) {
      const after = replay(moves, rules).at(-1)
      const text = compareSentence(before, after)
      const diff = round(before.waterDepth - after.waterDepth)
      const dryBefore = before.farmers.filter((f) => f.dry).length
      const dryAfter = after.farmers.filter((f) => f.dry).length
      assert.ok(text.startsWith('Same choices from you. '), text)
      assert.doesNotMatch(text, /undefined|NaN|null/, text)
      if (diff > 0) assert.ok(text.includes(`${Math.round(diff * 10) / 10} m higher`), text)
      if (diff < 0) assert.ok(text.includes('lower'), text)
      if (diff === 0) assert.ok(text.includes('same depth'), text)
      if (dryAfter === 0) assert.match(text, /no wells went dry/i)
      else assert.doesNotMatch(text, /no wells went dry/i, text)
      if (dryAfter > 0 && dryBefore > 0 && dryAfter === dryBefore) assert.match(text, /still went dry/)
    }
  }
})

test('the guess line gives both numbers and how far off the guess was', () => {
  assert.equal(guessSentence(45, 34), 'You guessed 45 m. It ended at 34 m. Off by 11 m.')
  assert.equal(guessSentence(30, 34.45), 'You guessed 30 m. It ended at 34.5 m. Off by 4.5 m.')
  assert.equal(guessSentence(34, 34), 'You guessed 34 m. It ended at 34 m. Spot on.')
})

test('drilling is one line, whoever drilled', () => {
  const season = (drills) => ({
    farmers: [
      { name: 'You', drilled: true, wellDepth: 60 },
      ...['Greedy', 'Careful', 'Copycat'].map((name, i) => ({
        name,
        drilled: !!drills[i],
        wellDepth: drills[i] || 40,
      })),
    ],
  })
  assert.equal(drillingLine(season([0, 0, 0])), null)
  assert.equal(drillingLine(season([60, 0, 0])), 'Greedy drilled to 60 m.')
  assert.equal(drillingLine(season([60, 0, 60])), 'Greedy and Copycat drilled to 60 m.')
  assert.equal(drillingLine(season([60, 60, 60])), 'Greedy, Careful and Copycat drilled to 60 m.')
  assert.equal(
    drillingLine(season([60, 80, 60])),
    'Greedy drilled to 60 m, Careful to 80 m and Copycat to 60 m.',
  )
  assert.equal(drillingLine(season([60, 80, 0])), 'Greedy drilled to 60 m and Careful to 80 m.')
})
