import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { NO_RULES, SEASONS, createState } from './logic.js'
import { replay } from './bots.js'
import { createSound, musicMix, seasonCues, waterSound } from './sound.js'

const paddy = replay(Array(SEASONS).fill({ crop: 'paddy', drill: false }), NO_RULES)
const names = (i) => seasonCues(paddy[i], paddy[i + 1]).map((cue) => cue.name)

test('the music loses its rhythm, then its tune, as the water sinks', () => {
  const at = (waterDepth) => musicMix({ ...createState(), waterDepth })
  assert.ok(at(20).rhythm && at(20).tune && !at(20).sad)
  assert.ok(!at(33).rhythm && at(33).tune)
  assert.ok(!at(38).tune && at(38).sad)
})

test('only the sad music is left once your well is dry', () => {
  const mix = musicMix(paddy.at(-1))
  assert.ok(mix.sad && !mix.base && !mix.rhythm && !mix.tune)
})

test('the dry well is heard once, in the season it happens', () => {
  const heard = paddy.slice(0, -1).map((_, i) => names(i).includes('dry'))
  assert.deepEqual(heard.flatMap((yes, i) => (yes ? [i + 1] : [])), [6])
})

test('a dry well earns no money sound', () => {
  assert.ok(names(0).includes('money'))
  assert.ok(!names(7).includes('money'))
})

test('drilling is heard only when somebody drills', () => {
  assert.ok(!names(0).includes('drill'))
  assert.ok(names(5).includes('drill'))
})

test('every sound the game asks for has a file', () => {
  const source = readFileSync(new URL('./sound.js', import.meta.url), 'utf8')
  const wanted = [...source.match(/const EFFECTS = \[(.*?)\]/s)[1].matchAll(/'(.+?)'/g)].map((m) => m[1])
  for (const layer of ['base', 'rhythm', 'tune', 'sad']) wanted.push(`music-${layer}`)
  const folder = new URL('../public/sounds/', import.meta.url)
  for (const name of wanted) assert.ok(existsSync(new URL(`${name}.mp3`, folder)), name)
  assert.equal(readdirSync(folder).length, wanted.length)
  for (const depth of [5, 29, 30, 39, 40, 100]) assert.ok(wanted.includes(waterSound(depth)))
})

test('the game carries on when audio is missing or broken', async () => {
  const broken = () => {
    throw new Error('blocked')
  }
  for (const getContext of [() => null, broken]) {
    const sound = createSound({ getContext, load: broken })
    sound.preload()
    sound.music(musicMix(createState()))
    sound.musicStops(musicMix(createState()))
    sound.setOn(false)
    sound.setOn(true)
    sound.setHidden(true)
    await sound.play([{ name: 'pump' }])
  }
})
