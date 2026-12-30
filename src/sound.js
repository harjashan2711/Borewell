// Music and sound effects. The files are in public/sounds; see docs/CREDITS.md.
// Every function is safe when audio is missing or blocked: the game goes on in silence.

const EFFECTS = ['click', 'crop', 'drill', 'dry', 'money', 'pump', 'start', 'survive', 'water-0', 'water-1', 'water-2']
const LAYERS = ['base', 'rhythm', 'tune', 'sad']

// Each music file holds one 40 s loop with 0.2 s of extra music at both ends, so the
// loop points sit inside the file and MP3 padding cannot cause a click.
const LOOP_START = 0.1
const LOOP_SECONDS = 40

export const SILENCE = { base: 0, rhythm: 0, tune: 0, sad: 0 }
const FULL = { base: 0.75, rhythm: 0.75, tune: 0.75, sad: 0 }

// ---- What to play (pure, no audio) ----

/** The village's music: layers drop away as the water sinks, and a sad version takes over. */
export function musicMix(state) {
  if (state.farmers[0].dry) return { ...SILENCE, sad: 0.6 }
  if (state.waterDepth >= 36) return { ...SILENCE, base: 0.3, sad: 0.75 }
  if (state.waterDepth >= 31) return { ...FULL, rhythm: 0 }
  return FULL
}

/** Which of the three "water falls" sounds fits this depth. */
export const waterSound = (depth) => `water-${depth < 30 ? 0 : depth < 40 ? 1 : 2}`

/** The sounds of one season, in time order. `at` is seconds after the press. */
export function seasonCues(before, after) {
  const you = after.farmers[0]
  const cues = [{ name: 'pump', at: 0 }]
  if (after.farmers.some((f, i) => f.wellDepth > before.farmers[i].wellDepth)) cues.push({ name: 'drill', at: 0.7 })
  if (before.waterDepth < you.wellDepth) cues.push({ name: 'money', at: 1 })
  if (after.waterDepth > before.waterDepth) cues.push({ name: waterSound(after.waterDepth), at: 1.5 })
  if (you.dry && !before.farmers[0].dry) cues.push({ name: 'dry', at: 3 })
  return cues
}

// ---- The player ----

const browserContext = () => {
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext
  return Context ? new Context() : null
}

const browserLoad = async (name) => {
  const response = await fetch(`${import.meta.env?.BASE_URL ?? '/'}sounds/${name}.mp3`)
  if (!response.ok) throw new Error(`Sound ${name}: ${response.status}`)
  return response.arrayBuffer()
}

export function createSound({ getContext = browserContext, load = browserLoad } = {}) {
  let ctx = null
  let master = null
  let on = true
  let mix = SILENCE
  let voices = []
  let layers = null
  const files = new Map()
  const buffers = new Map()

  /** Starts downloading, so the sounds are ready when the player presses Play. */
  function preload() {
    for (const name of [...EFFECTS, ...LAYERS.map((layer) => `music-${layer}`)]) fetchFile(name)
  }

  function fetchFile(name) {
    if (!files.has(name)) files.set(name, Promise.resolve().then(() => load(name)).catch(() => null))
    return files.get(name)
  }

  function buffer(name) {
    if (!buffers.has(name)) {
      buffers.set(
        name,
        fetchFile(name)
          .then((bytes) => (bytes ? ctx.decodeAudioData(bytes) : null))
          .catch(() => null),
      )
    }
    return buffers.get(name)
  }

  // Browsers only allow audio after a press, so this runs from every press.
  function unlock() {
    try {
      if (!ctx) {
        ctx = getContext()
        if (!ctx) return false
        master = ctx.createGain()
        master.gain.value = on ? 1 : 0
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -6
        limiter.ratio.value = 12
        master.connect(limiter)
        limiter.connect(ctx.destination)
        EFFECTS.forEach(buffer)
        startMusic()
      }
      if (ctx.state === 'suspended') ctx.resume()?.catch?.(() => {})
      return true
    } catch {
      ctx = null
      return false
    }
  }

  async function startMusic() {
    const ready = await Promise.all(LAYERS.map((layer) => buffer(`music-${layer}`)))
    if (!ctx || ready.some((b) => !b)) return
    try {
      const at = ctx.currentTime + 0.05
      const started = {}
      LAYERS.forEach((layer, i) => {
        const source = ctx.createBufferSource()
        const gain = ctx.createGain()
        source.buffer = ready[i]
        source.loop = true
        source.loopStart = LOOP_START
        source.loopEnd = LOOP_START + LOOP_SECONDS
        gain.gain.value = 0
        source.connect(gain)
        gain.connect(master)
        source.start(at, LOOP_START)
        started[layer] = gain.gain
      })
      layers = started
      fade(mix, 0, 0.6)
    } catch {
      layers = null
    }
  }

  function fade(target, delay, speed) {
    if (!layers) return
    for (const layer of LAYERS) layers[layer].setTargetAtTime(target[layer], ctx.currentTime + delay, speed)
  }

  /** Moves the music to a new mix, for example musicMix(state). */
  function music(target, { delay = 0, speed = 0.8 } = {}) {
    mix = target
    try {
      if (layers) for (const layer of LAYERS) layers[layer].cancelScheduledValues(ctx.currentTime)
      fade(target, delay, speed)
    } catch {
      // No music, no problem.
    }
  }

  /** The big moment: the music stops, the well dies, and only then the sad version begins. */
  function musicStops(target) {
    music(target, { delay: 7, speed: 1.2 })
    try {
      fade({ ...SILENCE, sad: 0.4 }, 0, 0.6)
      fade(SILENCE, 2.6, 0.2)
      fade(target, 7, 1.2)
    } catch {
      // No music, no problem.
    }
  }

  function stopEffects() {
    for (const voice of voices) {
      try {
        voice.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
        voice.source.stop(ctx.currentTime + 0.25)
      } catch {
        // Already over.
      }
    }
    voices = []
  }

  /** Plays cues and cuts off any that are still going, so fast presses never pile up. */
  async function play(cues) {
    if (!unlock()) return
    stopEffects()
    const batch = voices
    const pressed = ctx.currentTime
    await Promise.all(
      cues.map(async ({ name, at = 0 }) => {
        const sound = await buffer(name)
        // Dropped if another press came first, or if the file arrived far too late.
        if (!sound || batch !== voices || ctx.currentTime > pressed + at + 1) return
        try {
          const source = ctx.createBufferSource()
          const gain = ctx.createGain()
          source.buffer = sound
          source.connect(gain)
          gain.connect(master)
          source.start(Math.max(ctx.currentTime, pressed + at))
          voices.push({ source, gain })
        } catch {
          // Audio is blocked or broken: stay silent.
        }
      }),
    )
  }

  return {
    preload,
    unlock,
    music,
    musicStops,
    play,
    setOn(value) {
      on = value
      if (value) unlock()
      try {
        master?.gain.setTargetAtTime(value ? 1 : 0, ctx.currentTime, 0.05)
      } catch {
        // Nothing is playing.
      }
    },
    /** Silent while the game is in a hidden tab. */
    setHidden(hidden) {
      try {
        const change = hidden ? ctx?.suspend() : ctx?.resume()
        change?.catch?.(() => {})
      } catch {
        // Nothing is playing.
      }
    },
  }
}

export const sound = createSound()
