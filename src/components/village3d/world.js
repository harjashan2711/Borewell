// The 3D village. createVillage() draws into an element; update() moves it to a new state.
import * as THREE from 'three'
import { DRILL_METRES, START_DEPTH } from '../../logic.js'
import { DEEPEST, FARMER_COLOURS, dryness, isDry, metres } from '../gameInfo.js'
import { createPrint } from './print.js'
import {
  CROP_GAP, cloudModel, cropModels, farmerBody, farmerHead,
  groundTexture, paint, pumpModel, random, resetRandom, sceneryModel,
} from './models.js'

const D = 6.6 // front to back
const H = 9.6 // height of the underground part
const FRONT = D / 2
const FIELD = { back: -1.35, front: 1.95 }

const hex = (h) => new THREE.Color(h)
const SUN = { good: hex('#fff1d6'), bad: hex('#ffd08a') }
const LAND = { good: hex('#ffffff'), bad: hex('#f0c184') }
const PIPE = { good: hex('#e6ecea'), dry: hex('#f0382c') }
const BED = {
  paddy: hex('#6b4e33'), maize: hex('#8a5f38'), pulses: hex('#8a5f38'), dry: hex('#dcb473'),
}

/** A number that glides to its target. */
class Glide {
  constructor(value, speed = 3) {
    this.now = this.to = value
    this.speed = speed
  }
  tick(dt) {
    this.now += (this.to - this.now) * (1 - Math.exp(-dt * this.speed))
    if (Math.abs(this.to - this.now) < 0.0005) this.now = this.to
    return this.now
  }
}

export function createVillage(host, { compact = false, still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true })
  // Phones have small, dense screens: fewer pixels and a smaller shadow look the same there.
  const phone = window.matchMedia('(pointer: coarse)').matches
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.5 : 2))
  const print = createPrint(renderer)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  // Shadows are the slowest part, so they are redrawn only while something is changing.
  renderer.shadowMap.autoUpdate = false
  let shadowsFor = 0
  const refreshShadows = () => { shadowsFor = 3 }
  host.append(renderer.domElement)

  const labels = document.createElement('div')
  labels.className = 'bw-labels'
  host.append(labels)
  const addLabel = (className) => {
    const el = document.createElement('span')
    el.className = className
    labels.append(el)
    return el
  }

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(13, 1, 20, 400)
  const sun = new THREE.DirectionalLight(SUN.good, 1.9)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(phone ? 1024 : 2048)
  sun.shadow.normalBias = 0.04
  sun.shadow.radius = 3
  scene.add(sun, sun.target)
  // Light from all round keeps shadows open and printed colours clean.
  scene.add(new THREE.HemisphereLight('#f2f6ff', '#e8c0a0', 1.75))

  // Two flat tones of light, like a chart printed in a few inks.
  const tones = new THREE.DataTexture(new Uint8Array([110, 110, 235, 235]), 4, 1, THREE.RedFormat)
  tones.needsUpdate = true
  const clock = { value: 0 }
  const solid = (options) =>
    new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: tones, ...options })
  const swaying = solid()
  swaying.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clock
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        transformed.x += sin(uTime * 1.7 + instanceMatrix[3].x * 1.2 + instanceMatrix[3].z) * 0.09 * position.y;
      #endif`,
    )
  }

  let world = null
  let latest = null
  let lastSeason = null
  let size = { width: 0, height: 0 }
  const glide = {
    water: new Glide(START_DEPTH, 2.4),
    reach: new Glide(DEEPEST, 3),
    haze: new Glide(0, 1.6),
    canal: new Glide(0, 2),
  }
  let rainFor = 0

  // ---------- Building ----------
  function build(plotW) {
    const rebuilt = world !== null
    if (world) {
      scene.remove(world.group)
      world.group.traverse((o) => {
        o.geometry?.dispose()
        if (o.material && o.material !== swaying) {
          o.material.map?.dispose()
          o.material.dispose()
        }
      })
    }
    labels.replaceChildren()
    resetRandom()
    const W = plotW * 4
    const group = new THREE.Group()
    scene.add(group)
    const add = (geometry, material, parent = group, shadow = true) => {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.castShadow = shadow
      mesh.receiveShadow = shadow
      parent.add(mesh)
      return mesh
    }

    const land = solid()
    const cut = (length, start, shade) => {
      const map = groundTexture(length, H, start)
      const face = new THREE.PlaneGeometry(length, H + 0.7).translate(0, -(H + 0.7) / 2, 0)
      return add(face, new THREE.MeshBasicMaterial({ map, color: shade, alphaTest: 0.5 }), group, false)
    }
    cut(W, 0, '#ffffff').position.z = FRONT
    const side = cut(D, W, '#c9b3bd')
    side.rotation.y = Math.PI / 2
    side.position.x = W / 2
    const otherSide = cut(D, -D, '#c9b3bd')
    otherSide.rotation.y = -Math.PI / 2
    otherSide.position.x = -W / 2
    const grass = new THREE.PlaneGeometry(W, D, Math.round(W / 0.6), 10).rotateX(-Math.PI / 2)
    add(paint(grass, '#c3d65a'), land).castShadow = false
    const lip = new THREE.BoxGeometry(W + 0.14, 0.2, D + 0.14).translate(0, -0.105, 0)
    add(paint(lip, '#8fb53f'), land).castShadow = false
    add(sceneryModel(W, -2.55), land)

    // Canal: a dry channel until the village has the canal rule.
    add(paint(new THREE.BoxGeometry(W, 0.05, 0.42).translate(0, 0.005, -1.68), '#c79a62'), solid())
    const canal = add(
      new THREE.BoxGeometry(W + 0.02, 0.08, 0.34).translate(0, 0.02, -1.68),
      new THREE.MeshToonMaterial({ gradientMap: tones, color: '#4cc3ee', emissive: '#1b7fae', emissiveIntensity: 0.35, transparent: true }),
      group, false,
    )

    const m = new THREE.Matrix4()

    // Underground water: a glassy block that wraps the cut faces
    const waterBox = new THREE.BoxGeometry(W + 0.3, 1, D + 0.3).translate(0, -0.5, 0)
    const colours = []
    const top = hex('#35b6e8')
    const deep = hex('#1768ab')
    const normals = waterBox.attributes.normal
    for (let i = 0; i < waterBox.attributes.position.count; i++) {
      const c = (waterBox.attributes.position.getY(i) > -0.5 ? top : deep).clone()
      if (Math.abs(normals.getX(i)) > 0.5) c.multiplyScalar(0.72)
      colours.push(c.r, c.g, c.b)
    }
    waterBox.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3))
    const water = add(waterBox, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.74, depthWrite: false }), group, false)

    // The bright, moving edge of the water
    const steps = Math.round(W * 4)
    const sideSteps = 24
    const edge = []
    for (let i = 0; i <= steps; i++) edge.push([-W / 2 - 0.16 + ((W + 0.32) * i) / steps, FRONT + 0.16])
    for (let i = 1; i <= sideSteps; i++) edge.push([W / 2 + 0.16, FRONT + 0.16 - ((D + 0.32) * i) / sideSteps])
    const waveGeo = new THREE.BufferGeometry()
    waveGeo.setAttribute('position', new THREE.Float32BufferAttribute(edge.flatMap(([x, z]) => [x, 0, z, x, -0.2, z]), 3))
    waveGeo.setIndex(edge.slice(1).flatMap((_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3]))
    const wave = add(waveGeo, new THREE.MeshBasicMaterial({ color: '#c4f3ff', side: THREE.DoubleSide }), group, false)
    wave.frustumCulled = false

    // Soil the water has left behind, and a dotted line where it began
    const lost = add(
      new THREE.BoxGeometry(W + 0.24, 1, D + 0.24).translate(0, -0.5, 0),
      new THREE.MeshBasicMaterial({ color: '#fff0cf', transparent: true, opacity: 0.2, depthWrite: false }), group, false,
    )
    const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.045, 0.04), new THREE.MeshBasicMaterial({ color: '#fff8e6' }), Math.floor(W / 0.4))
    for (let i = 0; i < dashes.count; i++) dashes.setMatrixAt(i, m.makeTranslation(-W / 2 + (i + 0.5) * 0.4, 0, FRONT + 0.17))
    group.add(dashes)

    // A faint line for every level the water has fallen from
    const mark = (height, material) => {
      const line = add(new THREE.BoxGeometry(W + 0.34, height, D + 0.34), material, group, false)
      line.visible = false
      line.userData.depth = null
      return line
    }
    const traces = Array.from({ length: 9 }, () =>
      mark(0.035, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })),
    )
    const guess = mark(0.09, new THREE.MeshBasicMaterial({ color: '#e5342b' }))

    const crops = cropModels()
    const farmers = FARMER_COLOURS.map((colour, i) => {
      const plot = new THREE.Group()
      plot.position.x = -W / 2 + (i + 0.5) * plotW
      group.add(plot)
      const fieldW = plotW * 0.88
      const fieldD = FIELD.front - FIELD.back
      const midZ = (FIELD.front + FIELD.back) / 2

      const rim = add(paint(new THREE.BoxGeometry(fieldW + 0.14, 0.14, fieldD + 0.14), '#94703f'), solid(), plot)
      rim.position.set(0, 0.03, midZ)
      const bed = add(new THREE.BoxGeometry(fieldW, 0.14, fieldD), new THREE.MeshToonMaterial({ gradientMap: tones, color: BED.paddy }), plot)
      bed.position.set(0, 0.045, midZ)
      const flood = add(
        new THREE.PlaneGeometry(fieldW - 0.06, fieldD - 0.06).rotateX(-Math.PI / 2),
        new THREE.MeshToonMaterial({ gradientMap: tones, color: '#8fdcf2', emissive: '#2a8fb8', emissiveIntensity: 0.3, transparent: true, opacity: 0.8 }), plot,
      )
      flood.castShadow = false
      flood.position.set(0, 0.135, midZ)

      const plants = {}
      for (const [kind, geometry] of Object.entries(crops)) {
        const gap = CROP_GAP[kind]
        const cols = Math.max(2, Math.floor((fieldW - 0.15) / gap))
        const rows = Math.floor((fieldD - 0.1) / gap)
        const mesh = new THREE.InstancedMesh(geometry, swaying, cols * rows)
        for (let n = 0; n < mesh.count; n++) {
          const k = 0.88 + random() * 0.26
          m.makeRotationY(random() * 6).scale(new THREE.Vector3(k, k, k))
          m.setPosition(((n % cols) - (cols - 1) / 2) * gap + (random() - 0.5) * 0.08, 0.1, midZ + (Math.floor(n / cols) - (rows - 1) / 2) * gap + (random() - 0.5) * 0.08)
          mesh.setMatrixAt(n, m)
        }
        mesh.castShadow = mesh.receiveShadow = true
        mesh.frustumCulled = false
        mesh.visible = false
        plot.add(mesh)
        plants[kind] = { mesh, grow: new Glide(0, 5) }
      }

      const wellX = plotW * 0.2 + 0.1
      const pump = add(pumpModel(colour), solid(), plot)
      pump.position.set(wellX - 0.22, 0, FRONT - 0.42)
      const spout = add(
        new THREE.CylinderGeometry(0.06, 0.09, 0.36, 8),
        new THREE.MeshBasicMaterial({ color: '#7fdcfa' }), plot, false,
      )
      spout.position.set(wellX - 0.22, 0.3, FRONT - 0.99)

      const unit = (r) => new THREE.CylinderGeometry(r, r, 1, 14).translate(0, -0.5, 0)
      const pipeZ = FRONT + 0.14
      const pipe = add(unit(0.15), new THREE.MeshToonMaterial({ gradientMap: tones, color: PIPE.good, emissive: '#000000' }), plot)
      pipe.position.set(wellX, 0.1, pipeZ)
      const tip = add(new THREE.CylinderGeometry(0.19, 0.19, 0.3, 14), new THREE.MeshToonMaterial({ gradientMap: tones, color: '#5a6468' }), plot)
      tip.position.set(wellX, 0, pipeZ)
      const ghost = add(unit(0.16), new THREE.MeshBasicMaterial({ color: '#ffd23f' }), plot, false)
      ghost.position.set(wellX, 0, pipeZ)
      const flow = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.165, 0.165, 0.2, 14), new THREE.MeshBasicMaterial({ color: '#2aa7e0' }), 14)
      flow.frustumCulled = false
      flow.position.set(wellX, 0, pipeZ)
      plot.add(flow)

      const person = new THREE.Group()
      person.scale.setScalar(1.25)
      person.position.set(-plotW * 0.2, 0, FRONT - 0.55)
      plot.add(person)
      add(farmerBody(['#fff8ea', '#9fd3e8', '#ffd873', '#f4b6c0'][i]), solid(), person)
      const head = add(farmerHead(colour), solid(), person)
      head.position.y = 0.78

      const coins = Array.from({ length: 3 }, () => {
        const coin = add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 12).rotateX(Math.PI / 2), new THREE.MeshToonMaterial({ gradientMap: tones, color: '#ffc933', emissive: '#a86a00', emissiveIntensity: 0.5 }), plot, false)
        coin.visible = false
        return coin
      })

      return {
        plot, bed, flood, plants, spout, pipe, tip, ghost, flow, person, head, coins, wellX, pipeZ,
        depth: new Glide(40, 2.6), dryness: new Glide(0, 4), sad: new Glide(0, 3),
        kind: null, money: null, wellDepth: 40, dry: false, coinTime: 9,
        label: compact ? null : addLabel('bw-l-well'),
        name: compact ? null : addLabel(i === 0 ? 'bw-l-name is-you' : 'bw-l-name'),
      }
    })

    const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.4, 0.035), new THREE.MeshBasicMaterial({ color: '#2f8fc4', transparent: true, opacity: 0.75, depthWrite: false }), Math.round(W * 7))
    rain.userData.drops = Array.from({ length: rain.count }, () => [(random() - 0.5) * W, random(), (random() - 0.5) * D])
    rain.frustumCulled = false
    rain.visible = false
    group.add(rain)
    const cloudCount = Math.max(2, Math.round(W / 5))
    const clouds = Array.from({ length: cloudCount }, (_, i) => {
      const cloud = add(cloudModel(), solid(), group, false)
      cloud.position.set((((i + 0.5) / cloudCount) - 0.5) * W, 3.1 + (i % 2) * 0.3, -0.8 + (i % 2))
      return cloud
    })

    sun.position.set(-W * 0.35 - 4, 15, 11)
    sun.target.position.set(0, -2, 0)
    const s = sun.shadow.camera
    s.left = -W * 0.62 - 2
    s.right = W * 0.62 + 2
    s.top = 10
    s.bottom = -10
    s.near = 1
    s.far = 45
    s.updateProjectionMatrix()

    world = {
      group, W, plotW, traces, guess, guessLabel: addLabel('bw-l-guess'), land, canal, water, wave, edge, lost, dashes, farmers, rain, clouds,
      ticks: compact ? [] : Array.from({ length: 8 }, (_, i) => ({ metres: i * 10, el: addLabel('bw-l-tick') })).slice(1),
      level: compact ? null : addLabel('bw-l-level'),
      began: compact ? null : addLabel('bw-l-began'),
    }
    // After a resize, only the new objects jump into place; the water keeps moving.
    refreshShadows()
    if (latest) apply(true, !rebuilt)
  }

  // ---------- Camera ----------
  const view = { yaw: 0.17, pitch: 0.36, distance: 40, yawBy: new Glide(0, 5), pitchBy: new Glide(0, 5) }
  const space = { left: 0, right: 0, top: 0, bottom: 0 }
  const point = new THREE.Vector3()

  function aim(yaw, pitch, distance) {
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * distance,
      -H * 0.4 + Math.sin(pitch) * distance,
      Math.cos(yaw) * Math.cos(pitch) * distance,
    )
    camera.lookAt(0, -H * 0.4, 0)
    camera.clearViewOffset()
    camera.updateMatrixWorld()
  }
  /** Where the block lands on screen, in pixels. */
  function extent() {
    const e = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }
    for (const x of [-world.W / 2, world.W / 2])
      for (const z of [-FRONT, FRONT])
        for (const y of [z < 0 ? 2.7 : 1, -H - 0.4]) {
          const p = toScreen(x, y, z)
          e.x0 = Math.min(e.x0, p.x); e.x1 = Math.max(e.x1, p.x)
          e.y0 = Math.min(e.y0, p.y); e.y1 = Math.max(e.y1, p.y)
        }
    return e
  }
  function toScreen(x, y, z) {
    point.set(x, y, z).project(camera)
    return { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height }
  }
  function centre() {
    const e = extent()
    const dx = (e.x0 + e.x1) / 2 - (space.left + size.width - space.right) / 2
    const dy = (e.y0 + e.y1) / 2 - (space.top + size.height - space.bottom) / 2
    camera.setViewOffset(size.width, size.height, dx, dy, size.width, size.height)
    camera.updateMatrixWorld()
  }

  function resize(width, height) {
    if (!width || !height) return
    size = { width, height }
    const narrow = width < 700
    const heading = host.parentElement.querySelector('.bw-heading')?.offsetHeight ?? 0
    Object.assign(space, compact
      ? { left: 8, right: 8, top: heading + 8, bottom: 6 }
      : { left: narrow ? 50 : 84, right: narrow ? 10 : 40, top: heading + 8, bottom: 6 })
    const roomW = width - space.left - space.right
    const roomH = height - space.top - space.bottom
    view.yaw = roomW / roomH < 1.2 ? 0.2 : 0.17
    const wanted = (roomW / roomH) * 14.2
    const plotW = THREE.MathUtils.clamp((wanted - D * Math.sin(view.yaw)) / Math.cos(view.yaw) / 4, 1.9, 8.4)
    renderer.setSize(width, height)
    print.resize()
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (!world || Math.abs(world.plotW - plotW) / plotW > 0.12) build(plotW)

    let near = 20
    let far = 330
    for (let i = 0; i < 24; i++) {
      const mid = (near + far) / 2
      aim(view.yaw, view.pitch, mid)
      const e = extent()
      if (e.x1 - e.x0 > roomW || e.y1 - e.y0 > roomH) near = mid
      else far = mid
    }
    view.distance = far
    aim(view.yaw, view.pitch, far)
    centre()
  }

  // ---------- State ----------
  function apply(snap, everything = snap) {
    refreshShadows()
    const { state, drillPending, past, guess } = latest
    const { waterDepth, rules } = state
    glide.water.to = waterDepth
    glide.reach.to = Math.max(DEEPEST, waterDepth + 4)
    glide.haze.to = dryness(state)
    world.traces.forEach((trace, i) => { trace.userData.depth = past[i + 1] ?? null })
    world.guess.userData.depth = guess
    glide.canal.to = rules.canal ? 1 : 0

    state.farmers.forEach((farmer, i) => {
      const f = world.farmers[i]
      if (!f) return
      f.dry = isDry(farmer, waterDepth)
      f.kind = f.dry ? 'stubble' : farmer.crop
      f.wellDepth = farmer.wellDepth
      f.depth.to = farmer.wellDepth
      f.dryness.to = f.dry ? 1 : 0
      f.sad.to = f.dry ? 1 : 0
      if (!snap && !still && f.money !== null && farmer.money > f.money && state.season > lastSeason) f.coinTime = -i * 0.09
      f.money = farmer.money
      for (const [kind, plant] of Object.entries(f.plants)) plant.grow.to = kind === f.kind ? 1 : 0
      f.ghost.visible = i === 0 && Boolean(drillPending)
      if (f.label) f.label.classList.toggle('is-dry', f.dry)
    })
    if (!snap && !still && lastSeason !== null && state.season > lastSeason) rainFor = 1.9
    lastSeason = state.season
    if (snap) settle(everything)
  }
  function settle(everything = true) {
    if (everything) for (const g of Object.values(glide)) g.now = g.to
    for (const f of world.farmers) {
      for (const g of [f.depth, f.dryness, f.sad]) g.now = g.to
      for (const p of Object.values(f.plants)) p.grow.now = p.grow.to
    }
  }

  // ---------- Every frame ----------
  const matrix = new THREE.Matrix4()
  const place = (el, x, y, z, text) => {
    const p = toScreen(x, y, z)
    el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`
    if (el.textContent !== text) el.textContent = text
  }

  function frame(dt) {
    const w = world
    if (still) settle()
    else clock.value += dt
    const t = clock.value
    const water = glide.water.tick(dt)
    const perM = H / glide.reach.tick(dt)
    const haze = glide.haze.tick(dt)
    const y = (metres) => -Math.min(metres * perM, H)

    const yaw = view.yaw + view.yawBy.tick(dt)
    const pitch = view.pitch + view.pitchBy.tick(dt)
    aim(yaw, pitch, view.distance)
    // Step back when a turned block would no longer fit.
    const e = extent()
    const over = Math.max(
      (e.x1 - e.x0) / (size.width - space.left - space.right),
      (e.y1 - e.y0) / (size.height - space.top - space.bottom),
    )
    if (over > 1.001) aim(yaw, pitch, view.distance * over * 1.01)
    centre()

    sun.color.lerpColors(SUN.good, SUN.bad, haze)
    w.land.color.lerpColors(LAND.good, LAND.bad, haze)
    const canal = glide.canal.tick(dt)
    w.canal.material.opacity = canal
    w.canal.visible = canal > 0.02

    w.water.position.y = y(water)
    w.water.scale.y = Math.max(0.05, H - water * perM + 0.02)
    w.wave.position.y = y(water)
    const pos = w.wave.geometry.attributes.position
    w.edge.forEach(([x, z], i) => pos.setY(i * 2, 0.03 + Math.sin(x * 1.9 + z + t * 2) * 0.05 + Math.sin(x * 0.8 - t * 1.3) * 0.04))
    pos.needsUpdate = true
    const gone = Math.max(0, water - START_DEPTH)
    w.lost.visible = gone > 0.05
    w.lost.position.y = y(START_DEPTH)
    w.lost.scale.y = Math.max(0.001, gone * perM)
    w.dashes.visible = gone > 1
    w.dashes.position.y = y(START_DEPTH)

    for (const line of [...w.traces, w.guess]) {
      const at = line.userData.depth
      line.visible = at !== null && (line === w.guess || Math.abs(at - water) > 0.15)
      if (line.visible) line.position.y = y(at)
    }
    const guessed = w.guess.userData.depth
    w.guessLabel.style.opacity = guessed === null ? 0 : 1
    if (guessed !== null) place(w.guessLabel, w.W / 2 - 0.1, y(guessed), FRONT + 0.2, compact ? 'Guess' : `Guess ${guessed} m`)

    for (const f of w.farmers) {
      const depth = f.depth.tick(dt)
      const dry = f.dryness.tick(dt)
      const end = Math.min(depth * perM, H + 0.3)
      const drilling = Math.abs(f.depth.to - depth) > 0.4
      f.pipe.scale.y = end + 0.1
      f.tip.position.y = -end + 0.1
      f.tip.visible = depth * perM < H
      f.pipe.material.color.lerpColors(PIPE.good, PIPE.dry, dry)
      f.pipe.material.emissive.setRGB(dry * (0.28 + Math.sin(t * 3) * 0.1), 0, 0)
      f.person.position.x = -w.plotW * 0.2 + (drilling ? Math.sin(t * 60) * 0.012 : 0)
      if (f.ghost.visible) {
        f.ghost.position.y = -end
        f.ghost.scale.y = Math.max(0.01, Math.min(DRILL_METRES * perM, H - end))
      }

      f.flow.visible = f.spout.visible = dry < 0.5 && !f.dry
      if (f.flow.visible) {
        const top = water * perM
        for (let n = 0; n < f.flow.count; n++) {
          const at = (n * 0.8 - t * 1.5) % (f.flow.count * 0.8)
          const down = at < 0 ? at + f.flow.count * 0.8 : at
          matrix.makeTranslation(0, down < top ? -down : 50, 0)
          f.flow.setMatrixAt(n, matrix)
        }
        f.flow.instanceMatrix.needsUpdate = true
        f.spout.scale.x = f.spout.scale.z = 1 + Math.sin(t * 14) * 0.12
      }

      f.bed.material.color.lerp(f.dry ? BED.dry : BED[f.kind], still ? 1 : 1 - Math.exp(-dt * 4))
      f.flood.visible = !f.dry && f.kind === 'paddy'
      for (const plant of Object.values(f.plants)) {
        const g = plant.grow.tick(dt)
        plant.mesh.visible = g > 0.02
        plant.mesh.scale.y = Math.max(0.01, g * (1 + Math.sin(g * Math.PI) * 0.25))
      }

      const sad = f.sad.tick(dt)
      f.coinTime += dt
      const c = f.coinTime
      f.person.position.y = c > 0 && c < 0.9 ? Math.abs(Math.sin(c * 7)) * 0.22 * (1 - c) : 0
      f.person.rotation.y = 0.25 + Math.sin(t * 0.6 + f.wellX) * 0.12
      f.head.rotation.x = sad * 0.55
      f.head.position.set(0, 0.78 - sad * 0.05, sad * 0.05)
      f.coins.forEach((coin, n) => {
        const k = (c - n * 0.13) / 0.9
        coin.visible = k > 0 && k < 1
        if (!coin.visible) return
        coin.position.set(-w.plotW * 0.2 + (n - 1) * 0.28, 1.4 + k * 1.3, FRONT - 0.5)
        coin.rotation.y = k * 8 + n
        coin.scale.setScalar(Math.sin(k * Math.PI) * 1.2)
      })

      if (f.name) place(f.name, f.plot.position.x - w.plotW * 0.2, 1.5, FRONT - 0.55, latest.state.farmers[w.farmers.indexOf(f)].name)
      if (f.label) {
        const deeper = f.wellDepth * perM > H
        place(f.label, f.plot.position.x + f.wellX, Math.max(-end - 0.12, -H + 0.45), FRONT + 0.3, f.dry ? 'Dry' : `${f.wellDepth} m${deeper ? ' ↓' : ''}`)
      }
    }

    rainFor = Math.max(0, rainFor - dt)
    const cover = Math.min(1, rainFor * 2.5, (1.9 - rainFor) * 4)
    for (const cloud of w.clouds) {
      cloud.visible = cover > 0.02
      cloud.scale.setScalar(Math.max(0.01, cover) * 1.15)
    }
    w.rain.visible = rainFor > 0.15 && rainFor < 1.7
    if (w.rain.visible) {
      w.rain.userData.drops.forEach(([x, k, z], i) => {
        const fall = (k + t * 1.9) % 1
        w.rain.setMatrixAt(i, matrix.makeTranslation(x, 2.9 * (1 - fall), z))
      })
      w.rain.instanceMatrix.needsUpdate = true
    }

    if (w.level) {
      const left = -w.W / 2 - 0.1
      const narrow = size.width < 700
      place(w.level, left, y(water), FRONT + 0.16, narrow ? `${water.toFixed(0)} m` : metres(Math.round(water * 10) / 10))
      for (const tick of w.ticks) {
        const near = Math.abs(tick.metres - water) * perM < 0.75
        tick.el.style.opacity = near || tick.metres * perM > H - 0.1 ? 0 : 1
        place(tick.el, left, -tick.metres * perM, FRONT + 0.05, String(tick.metres))
      }
      w.began.style.opacity = gone > 2.6 ? 1 : 0
      place(w.began, -w.W / 2 + 0.12, y(START_DEPTH), FRONT + 0.2, narrow ? 'Start' : 'Water started here')
    }
    if (shadowsFor > 0) {
      shadowsFor -= dt
      renderer.shadowMap.needsUpdate = true
    }
    print.render(scene, camera)
  }

  // ---------- Turning the block by hand ----------
  let drag = null
  const canvas = renderer.domElement
  const down = (e) => {
    drag = { x: e.clientX, y: e.clientY, yaw: view.yawBy.to, pitch: view.pitchBy.to }
    canvas.setPointerCapture(e.pointerId)
  }
  const turn = (e) => {
    if (!drag) return
    view.yawBy.to = THREE.MathUtils.clamp(drag.yaw - (e.clientX - drag.x) * 0.005, -0.45, 0.6)
    view.pitchBy.to = THREE.MathUtils.clamp(drag.pitch + (e.clientY - drag.y) * 0.004, -0.22, 0.4)
  }
  const up = () => { drag = null }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', turn)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)

  // The heading grows when there is more to say, so it is watched too.
  const watcher = new ResizeObserver(() => resize(host.clientWidth, host.clientHeight))
  watcher.observe(host)
  const headingBlock = host.parentElement.querySelector('.bw-heading')
  if (headingBlock) watcher.observe(headingBlock)
  let before = performance.now()
  let slow = 0
  renderer.setAnimationLoop((now) => {
    // Very fast screens (120 Hz) draw every second frame, which halves the work.
    if (now - before < 10) return
    const dt = Math.min(0.05, Math.max(0, (now - before) / 1000))
    // On a struggling phone, draw fewer pixels rather than dropping frames.
    slow = now - before > 24 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 30 && renderer.getPixelRatio() > 1) {
      renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.25))
      print.resize()
      slow = 0
    }
    before = now
    if (world && latest) frame(dt)
  })

  return {
    update(next) {
      const first = latest === null
      latest = next
      if (world) apply(first)
    },
    dispose() {
      renderer.setAnimationLoop(null)
      watcher.disconnect()
      world?.group.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
      print.dispose()
      tones.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
      labels.remove()
    },
  }
}
