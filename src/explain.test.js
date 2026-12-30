import test from 'node:test'
import assert from 'node:assert/strict'
import { CANAL_RECHARGE, CROPS, MIN_DEPTH, NO_RULES, RECHARGE, createState, step } from './logic.js'
import { replay } from './bots.js'
import { balance, capitalise, cropDrop, explainSeason, gain, round, skippedDrills } from './explain.js'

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
