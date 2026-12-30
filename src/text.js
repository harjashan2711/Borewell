// Words shown on the start, result and comparison screens.
import { CANAL_RECHARGE, CROP_SWITCH_BONUS, LATE_SOWING_FACTOR, SEASONS } from './logic.js'

export const TITLE = 'The Last Borewell'
export const TAGLINE = 'One village. Four farmers. One shared future.'
export const QUESTION = `Can your village survive ${SEASONS} seasons before its groundwater runs dry?`
export const SHARED = 'Every farmer draws from the same underground reserve. Every decision changes what remains.'
export const DISCLAIMER = 'This is a simplified model, not a forecast'

export const RULES = {
  canal: { name: 'Canal water', effect: `${CANAL_RECHARGE} m more comes back each season` },
  lateSowing: {
    name: 'Late sowing',
    effect: `Paddy uses ${Math.round((1 - LATE_SOWING_FACTOR) * 100)}% less water`,
  },
  cropSwitch: {
    name: 'Crop switch support',
    effect: `${CROP_SWITCH_BONUS} more money for maize or pulses`,
  },
}
