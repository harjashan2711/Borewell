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

// ---- The comparison screen and the drilling line ----

// The rules count as helping "only a little" below this many metres of water.
export const LITTLE_HELP = 3

// One decimal, going through whole hundredths so 5.85 is always 5.9 and never 5.8.
const round1 = (n) => Math.round(Math.round(n * 100) / 10) / 10
const count = (n) => WORDS[n].toLowerCase()
const wells = (n) => `${count(n)} ${n === 1 ? 'well' : 'wells'}`
const list = (items) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

// before and after are the final states of the same match without and with village rules.
export function compareSentence(before, after) {
  const higher = round1(before.waterDepth - after.waterDepth)
  const dryBefore = before.farmers.filter((f) => f.dry).length
  const dryAfter = after.farmers.filter((f) => f.dry).length

  let dry
  if (dryAfter === 0) dry = dryBefore === 0 ? 'no wells went dry in either future' : 'no wells went dry'
  else if (dryBefore === 0) dry = `${wells(dryAfter)} went dry, none without rules`
  else if (dryAfter < dryBefore) dry = `${wells(dryAfter)} still went dry, down from ${count(dryBefore)}`
  else if (dryAfter === dryBefore) dry = `${wells(dryAfter)} still went dry, the same as without rules`
  else dry = `${wells(dryAfter)} went dry, up from ${count(dryBefore)}`

  const intro = 'Same choices from you.'
  if (higher === 0) return `${intro} The water ended at the same depth. ${capitalise(dry)}.`
  const water =
    higher >= LITTLE_HELP
      ? `The water ended ${higher} m higher`
      : higher > 0
        ? `The rules helped only a little: the water ended ${higher} m higher`
        : `The rules made it worse: the water ended ${-higher} m lower`
  return `${intro} ${water} and ${dry}.`
}

// How close the guess was. ended is the water depth of the future with village rules.
export function guessSentence(guess, ended) {
  const off = round1(Math.abs(guess - ended))
  const result = off === 0 ? 'Spot on.' : `Off by ${off} m.`
  return `You guessed ${guess} m. It ended at ${round1(ended)} m. ${result}`
}

// One line for every computer farmer who drilled this season, or null.
// season is what explainSeason returns; farmer 0 is the player and is not mentioned.
export function drillingLine(season) {
  const drilled = season.farmers.filter((f, i) => i > 0 && f.drilled)
  if (!drilled.length) return null
  if (drilled.every((f) => f.wellDepth === drilled[0].wellDepth)) {
    return `${list(drilled.map((f) => f.name))} drilled to ${drilled[0].wellDepth} m.`
  }
  const parts = drilled.map((f, i) => `${i === 0 ? `${f.name} drilled` : f.name} to ${f.wellDepth} m`)
  return `${list(parts)}.`
}
