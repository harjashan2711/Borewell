// Why the water moved. Works from the states before and after one season.
import { CANAL_RECHARGE, CROPS, LATE_SOWING_FACTOR, RECHARGE } from './logic.js'

// Warn about a well, and offer Drill, at this many metres to spare.
export const WARN_METRES = 8

export const round = (n) => Math.round(n * 100) / 100

// Money is shown as whole numbers; the game keeps the exact values.
// A balance is rounded down, so the player never sees more than they have
// (200 on screen always means Drill can be paid for). A season's earnings
// are rounded to the nearest whole number.
export const balance = (money) => Math.floor(money)
export const gain = (money) => Math.round(money)

// Metres one working well lowers the water in a season.
export function cropDrop(crop, rules) {
  const saving = rules.lateSowing && crop === 'paddy' ? LATE_SOWING_FACTOR : 1
  return round(CROPS[crop].drop * saving)
}

export const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1)

const WORDS = ['No', 'One', 'Two', 'Three', 'Four']

function reasonFor({ farmers, change, canal, cutOff }, rules) {
  const pumping = farmers.filter((f) => f.pumped)
  const dry = farmers.length - pumping.length
  const groups = Object.keys(CROPS)
    .map((crop) => [crop, pumping.filter((f) => f.crop === crop).length])
    .filter(([, count]) => count > 0)
    .map(([crop, count], i) => {
      const number = i === 0 ? WORDS[count] : WORDS[count].toLowerCase()
      const noun = i === 0 ? (count === 1 ? ' farmer' : ' farmers') : ''
      return `${number}${noun} grew ${crop}`
    })

  const parts = [groups.length ? `${groups.join(', ')}.` : 'No well could pump.']
  if (dry && pumping.length) {
    parts.push(dry === 1 ? 'One dry well pumped nothing.' : `${WORDS[dry]} dry wells pumped nothing.`)
  }
  if (rules.lateSowing && pumping.some((f) => f.crop === 'paddy')) {
    parts.push(`Late sowing cut each paddy well to ${cropDrop('paddy', rules)} m.`)
  }
  if (canal) parts.push(`The canal put back ${canal} m.`)

  if (change > 0) parts.push(`The water fell ${change} m.`)
  else if (change < 0) parts.push(`The water rose ${-change} m.`)
  else parts.push('The water did not move.')
  if (cutOff > 0) parts.push('It cannot rise any higher.')

  return parts.join(' ')
}

export function explainSeason(before, after) {
  const { rules } = before
  const farmers = after.farmers.map((farmer, i) => {
    // The same test step() uses, with the well as it was after any drilling.
    const pumped = before.waterDepth < farmer.wellDepth
    return {
      name: farmer.name,
      crop: farmer.crop,
      pumped,
      drop: pumped ? cropDrop(farmer.crop, rules) : 0,
      drilled: farmer.wellDepth > before.farmers[i].wellDepth,
      wellDepth: farmer.wellDepth,
      dry: farmer.dry,
    }
  })

  const pumped = round(farmers.reduce((sum, f) => sum + f.drop, 0))
  const rain = RECHARGE
  const canal = rules.canal ? CANAL_RECHARGE : 0
  // Positive means the water fell.
  const change = round(after.waterDepth - before.waterDepth)
  // Refill lost because the water is already at its highest.
  const cutOff = round(change - (pumped - rain - canal))

  const season = { season: before.season, farmers, pumped, rain, canal, cutOff, change }
  return { ...season, reason: reasonFor(season, rules) }
}

// Seasons where you drilled in the first match but could not under the new rules.
export function skippedDrills(before, after) {
  const drilled = (history, i) =>
    history[i].farmers[0].wellDepth > history[i - 1].farmers[0].wellDepth
  return before.flatMap((_, i) => (i > 0 && drilled(before, i) && !drilled(after, i) ? [i] : []))
}
