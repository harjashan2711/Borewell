// Names and small helpers for the screens. Every game number comes from src/logic.js.
import { START_DEPTH } from '../logic.js'
import { round } from '../explain.js'

export const PUNJABI = { paddy: 'ਝੋਨਾ', maize: 'ਮੱਕੀ', pulses: 'ਦਾਲਾਂ' }
export const RULE_NAMES = { canal: 'Canal water', lateSowing: 'Late sowing', cropSwitch: 'Crop switch' }
export const FARMER_COLOURS = ['#f2a71b', '#c8326b', '#157a6e', '#6a4bb0']

/** The picture always shows this many metres, so two futures can be compared by eye. */
export const DEEPEST = 70

export const metres = (n) => `${round(n)} m`

export const isDry = (farmer, waterDepth) => Boolean(farmer.dry) || waterDepth >= farmer.wellDepth

/** 0 when the village is healthy, 1 when it is parched. */
export function dryness(state) {
  const dry = state.farmers.filter((f) => isDry(f, state.waterDepth)).length
  const fallen = Math.min(1, Math.max(0, (state.waterDepth - START_DEPTH) / 26))
  return fallen * 0.7 + (dry / state.farmers.length) * 0.3
}
