// Game model. Values are simplified game numbers, not a forecast.
export const SEASONS = 10
export const START_DEPTH = 20
export const START_WELL = 40
export const DRILL_COST = 200
export const DRILL_METRES = 20
export const MIN_DEPTH = 5
export const RECHARGE = 1.2
export const CANAL_RECHARGE = 0.8
export const LATE_SOWING_FACTOR = 0.8
export const CROP_SWITCH_BONUS = 25

export const CROPS = {
  paddy: { income: 100, drop: 1.4, pump: 0.5 },
  maize: { income: 65, drop: 0.35, pump: 0.15 },
  pulses: { income: 45, drop: 0.2, pump: 0.1 },
}

export const NO_RULES = { canal: false, lateSowing: false, cropSwitch: false }

const round = (n) => Math.round(n * 100) / 100

export function createState(rules = NO_RULES) {
  return {
    season: 1,
    waterDepth: START_DEPTH,
    farmers: ['You', 'Greedy', 'Careful', 'Copycat'].map((name) => ({
      name,
      crop: 'paddy',
      wellDepth: START_WELL,
      money: 0,
      dry: false,
    })),
    rules: { ...rules },
  }
}

// What one season of a crop earns at this water depth, for a working well.
export function earnings(crop, depth, rules) {
  const { income, pump } = CROPS[crop]
  const bonus = rules.cropSwitch && crop !== 'paddy' ? CROP_SWITCH_BONUS : 0
  return round(income + bonus - depth * pump)
}

export const isOver = (state) => state.season > SEASONS

// choices: one { crop, drill } per farmer. Returns a new state.
export function step(state, choices) {
  if (isOver(state)) return state
  const { waterDepth: depth, rules } = state
  let drop = 0

  const farmers = state.farmers.map((farmer, i) => {
    const { crop, drill } = choices[i]
    let { wellDepth, money } = farmer
    if (drill && money >= DRILL_COST) {
      wellDepth += DRILL_METRES
      money -= DRILL_COST
    }
    if (depth < wellDepth) {
      money += earnings(crop, depth, rules)
      const saving = rules.lateSowing && crop === 'paddy' ? LATE_SOWING_FACTOR : 1
      drop += CROPS[crop].drop * saving
    }
    return { ...farmer, crop, wellDepth, money: round(money) }
  })

  const recharge = RECHARGE + (rules.canal ? CANAL_RECHARGE : 0)
  const waterDepth = round(Math.max(MIN_DEPTH, depth + drop - recharge))

  return {
    ...state,
    season: state.season + 1,
    waterDepth,
    farmers: farmers.map((f) => ({ ...f, dry: waterDepth >= f.wellDepth })),
  }
}
