import test from 'node:test'
import assert from 'node:assert/strict'
import { NO_RULES, SEASONS, createState, earnings, isOver, step } from './logic.js'
import { replay } from './bots.js'

const ALL_RULES = { canal: true, lateSowing: true, cropSwitch: true }
const total = (state) => state.farmers.reduce((sum, f) => sum + f.money, 0)

// Play a full match with a fixed crop for each farmer.
function play(crops, { drill = false, rules = NO_RULES } = {}) {
  let state = createState(rules)
  while (!isOver(state)) {
    state = step(
      state,
      state.farmers.map((f, i) => ({
        crop: crops[i],
        drill: drill && f.wellDepth - state.waterDepth <= 4,
      })),
    )
  }
  return state
}

const all = (crop) => Array(4).fill(crop)
const paddyMoves = Array(SEASONS).fill({ crop: 'paddy', drill: false })

test('paddy pays most in any single season at the start', () => {
  const pay = (crop) => earnings(crop, 20, NO_RULES)
  assert.ok(pay('paddy') > pay('maize') && pay('maize') > pay('pulses'))
})

test('one farmer gains by pumping while the others hold back', () => {
  const pumper = play(['paddy', 'maize', 'maize', 'maize']).farmers[0].money
  const sharer = play(all('maize')).farmers[0].money
  assert.ok(pumper > sharer)
})

test('but if everyone pumps, the village earns less, even with drilling', () => {
  const shared = total(play(all('maize')))
  assert.ok(total(play(all('paddy'))) < shared)
  assert.ok(total(play(all('paddy'), { drill: true })) < shared)
})

test('growing only paddy dries your well before the match ends', () => {
  assert.ok(replay(paddyMoves, NO_RULES).at(-1).farmers[0].dry)
})

test('the same moves under all village rules save the wells and earn more', () => {
  const before = replay(paddyMoves, NO_RULES).at(-1)
  const after = replay(paddyMoves, ALL_RULES).at(-1)
  assert.ok(after.farmers.every((f) => !f.dry))
  assert.ok(after.waterDepth < before.waterDepth)
  assert.ok(total(after) > total(before))
})

test('a dry well earns nothing until it is drilled deeper', () => {
  const state = createState()
  state.waterDepth = 45
  state.farmers[0].money = 200
  state.farmers[1].money = 199
  const next = step(state, all({ crop: 'maize', drill: true }))
  assert.equal(next.farmers[0].wellDepth, 60)
  assert.ok(next.farmers[0].money > 0)
  assert.equal(next.farmers[1].money, 199)
})

test('step never changes the state it was given', () => {
  const state = createState()
  const copy = structuredClone(state)
  step(state, all({ crop: 'paddy', drill: false }))
  assert.deepEqual(state, copy)
})
