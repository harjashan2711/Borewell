import { CROPS, DRILL_COST, createState, earnings, isOver, step } from './logic.js'

const wantsDrill = (state, farmer) =>
  farmer.money >= DRILL_COST && farmer.wellDepth - state.waterDepth <= 4

// Always takes whatever pays most this season.
function greedyCrop({ waterDepth, rules }) {
  return Object.keys(CROPS).reduce((best, crop) =>
    earnings(crop, waterDepth, rules) > earnings(best, waterDepth, rules) ? crop : best,
  )
}

// Holds back as the water falls; takes the crop switch support when offered.
function carefulCrop({ waterDepth, rules }) {
  if (waterDepth > 35) return 'pulses'
  if (waterDepth >= 25 || rules.cropSwitch) return 'maize'
  return 'paddy'
}

// player: { crop, drill }. Returns choices for all four farmers.
export function allChoices(state, player) {
  const [, greedy, careful, copycat] = state.farmers
  // Copycat follows what you grew last season.
  const copied = state.season === 1 ? 'paddy' : state.farmers[0].crop
  return [
    player,
    { crop: greedyCrop(state), drill: wantsDrill(state, greedy) },
    { crop: carefulCrop(state), drill: wantsDrill(state, careful) },
    { crop: copied, drill: wantsDrill(state, copycat) },
  ]
}

export const playSeason = (state, player) => step(state, allChoices(state, player))

// Rewind: the same player moves, replayed under different village rules.
export function replay(moves, rules) {
  let state = createState(rules)
  const history = [state]
  for (const move of moves) {
    if (isOver(state)) break
    state = playSeason(state, move)
    history.push(state)
  }
  return history
}
