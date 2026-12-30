// Every object in the village, built in code from basic shapes with flat printed colours.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

let seed = 7
export const random = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export const resetRandom = () => { seed = 7 }

/** Prints a shape in one flat colour. */
export function paint(geometry, hex, vary = 0) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('uv')
  const base = new THREE.Color(hex)
  const count = g.attributes.position.count
  const colours = new Float32Array(count * 3)
  for (let i = 0; i < count; i += 3) {
    const k = 1 + (random() - 0.5) * 2 * vary
    for (let v = 0; v < 3; v++) colours.set([base.r * k, base.g * k, base.b * k], (i + v) * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  return g
}

const box = (w, h, d, hex, x = 0, y = 0, z = 0) =>
  paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex)
const tube = (top, bottom, h, hex, x = 0, y = 0, z = 0, sides = 8) =>
  paint(new THREE.CylinderGeometry(top, bottom, h, sides).translate(x, y + h / 2, z), hex)
const blob = (r, hex, x = 0, y = 0, z = 0, sy = 1, detail = 1) =>
  paint(new THREE.IcosahedronGeometry(r, detail).scale(1, sy, 1).translate(x, y, z), hex)

/** A thin leaf rooted at the origin, leaning `lean` radians towards `turn`. */
const leaf = (r, h, hex, lean, turn, y = 0) =>
  paint(new THREE.ConeGeometry(r, h, 4).translate(0, h / 2, 0).rotateZ(-lean).rotateY(turn).translate(0, y, 0), hex)

function paddy() {
  const parts = []
  for (let i = 0; i < 6; i++) {
    const turn = i * 1.05
    const lean = i ? 0.38 : 0
    const h = i ? 0.6 : 0.72
    parts.push(leaf(0.05, h, i % 2 ? '#58b04a' : '#86cf52', lean, turn))
    if (i % 2 === 0) parts.push(blob(0.06, '#ffd23f', Math.cos(turn) * Math.sin(lean) * h, Math.cos(lean) * h, -Math.sin(turn) * Math.sin(lean) * h, 1.7, 0))
  }
  return mergeGeometries(parts)
}

function maize() {
  const parts = [tube(0.03, 0.045, 1.15, '#6d9e3c', 0, 0, 0, 5)]
  for (let i = 0; i < 6; i++) parts.push(leaf(0.075, 0.55, i % 2 ? '#4f9a3b' : '#69b347', 0.95, i * 2.4, 0.2 + i * 0.13))
  parts.push(blob(0.095, '#ffbf2e', 0.1, 0.68, 0.06, 2, 0))
  parts.push(leaf(0.05, 0.3, '#e0a94a', 0.3, 0, 1.1), leaf(0.05, 0.3, '#e0a94a', 0.3, 2.6, 1.1))
  return mergeGeometries(parts)
}

function pulses() {
  const parts = [
    blob(0.2, '#3f8f5a', -0.12, 0.17, 0.02, 0.9, 0),
    blob(0.2, '#4ea268', 0.13, 0.16, -0.04, 0.9, 0),
    blob(0.19, '#63b577', 0, 0.3, 0.04, 0.9, 0),
  ]
  for (let i = 0; i < 4; i++) parts.push(blob(0.045, '#fff0a0', Math.cos(i * 1.7) * 0.18, 0.32 + (i % 2) * 0.08, Math.sin(i * 1.7) * 0.18, 1, 0))
  return mergeGeometries(parts)
}

function stubble() {
  return mergeGeometries([
    leaf(0.03, 0.2, '#a87d48', 0.35, 0.4),
    leaf(0.03, 0.26, '#8f6a3d', 0.2, 2.4),
    leaf(0.03, 0.16, '#b98f58', 0.5, 4.3),
  ])
}

export const cropModels = () => ({ paddy: paddy(), maize: maize(), pulses: pulses(), stubble: stubble() })
export const CROP_GAP = { paddy: 0.44, maize: 0.58, pulses: 0.56, stubble: 0.5 }

/** The "motor kotha": a small whitewashed room over the tubewell, with a tank it pours into. */
export function pumpModel(colour) {
  return mergeGeometries([
    box(0.86, 0.72, 0.6, '#fff4dc'),
    box(0.88, 0.2, 0.62, colour),
    box(1, 0.09, 0.76, '#d9583b', 0, 0.72),
    box(0.3, 0.52, 0.04, colour, -0.18, 0, 0.3),
    box(0.2, 0.16, 0.04, '#33262e', 0.22, 0.4, 0.3),
    // the bend that runs over the edge into the borewell
    tube(0.13, 0.13, 0.26, '#7f8f9c', 0.22, 0, 0.5, 14),
    // delivery pipe and cement tank on the field side
    paint(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 10).rotateX(Math.PI / 2).translate(0, 0.46, -0.44), '#7f8f9c'),
    box(0.74, 0.2, 0.08, '#d8cdb8', 0, 0, -0.9),
    box(0.08, 0.2, 0.44, '#d8cdb8', -0.33, 0, -0.68),
    box(0.08, 0.2, 0.44, '#d8cdb8', 0.33, 0, -0.68),
    box(0.6, 0.13, 0.4, '#6fd0ee', 0, 0, -0.68),
  ])
}

export const farmerBody = (kurta) =>
  mergeGeometries([
    tube(0.055, 0.055, 0.3, '#efe5d0', -0.08),
    tube(0.055, 0.055, 0.3, '#efe5d0', 0.08),
    tube(0.13, 0.24, 0.56, kurta, 0, 0.24, 0, 12),
    paint(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 6).rotateZ(-0.35).translate(-0.21, 0.56, 0), kurta),
    paint(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 6).rotateZ(0.35).translate(0.21, 0.56, 0), kurta),
  ])

export const farmerHead = (colour) =>
  mergeGeometries([
    blob(0.155, '#a96b43', 0, 0.12, 0),
    blob(0.2, colour, 0, 0.25, -0.02, 0.62),
    blob(0.1, colour, 0.02, 0.34, 0.03, 0.8),
    blob(0.022, '#2a1c17', -0.055, 0.13, 0.15, 1, 0),
    blob(0.022, '#2a1c17', 0.055, 0.13, 0.15, 1, 0),
  ])

function house(x, z, w, wall, trim) {
  const top = 1.12
  return [
    box(w, top, 1.1, wall, x, 0, z),
    box(w + 0.02, 0.22, 1.12, trim, x, 0, z),
    // parapet with posts, the usual finish on a flat roof
    box(w + 0.18, 0.08, 1.28, trim, x, top, z),
    ...Array.from({ length: 6 }, (_, i) => box(0.06, 0.2, 0.06, '#fff4dc', x + (i / 5 - 0.5) * w, top + 0.08, z + 0.56)),
    box(w + 0.1, 0.05, 0.1, trim, x, top + 0.28, z + 0.56),
    box(0.36, 0.7, 0.06, trim, x + w * 0.2, 0, z + 0.55),
    box(0.04, 0.7, 0.08, '#fff4dc', x + w * 0.2, 0, z + 0.55),
    box(0.32, 0.32, 0.06, trim, x - w * 0.24, 0.42, z + 0.55),
    box(0.44, 0.05, 0.2, '#fff4dc', x - w * 0.24, 0.8, z + 0.6),
  ]
}

function tree(x, z, s, tall) {
  if (tall) {
    // eucalyptus along the field edge
    return [
      tube(0.045 * s, 0.08 * s, 2.3 * s, '#e6d9c4', x, 0, z, 8),
      blob(0.34 * s, '#4f9a78', x + 0.05, 2.45 * s, z, 1.35, 2),
      blob(0.27 * s, '#3f8668', x - 0.24 * s, 1.95 * s, z + 0.05, 1.1, 2),
      blob(0.24 * s, '#4f9a78', x + 0.26 * s, 1.75 * s, z, 1.1, 2),
    ]
  }
  return [
    tube(0.09 * s, 0.15 * s, 0.8 * s, '#8a5a3c', x, 0, z, 9),
    blob(0.5 * s, '#3f8f4f', x, 1.12 * s, z, 0.85, 2),
    blob(0.36 * s, '#5aa84f', x + 0.38 * s, 1.0 * s, z + 0.12, 0.85, 2),
    blob(0.36 * s, '#5aa84f', x - 0.36 * s, 1.02 * s, z + 0.1, 0.85, 2),
    blob(0.3 * s, '#79bd55', x + 0.06, 1.46 * s, z + 0.12, 0.85, 2),
  ]
}

/** The best-known of Punjab's showpiece roof tanks: an aeroplane. */
function aeroplaneTank(x, y, z) {
  const body = paint(new THREE.CapsuleGeometry(0.2, 0.95, 6, 14).rotateZ(Math.PI / 2).translate(x, y + 0.55, z), '#fff8ea')
  const windows = Array.from({ length: 5 }, (_, i) => box(0.08, 0.08, 0.03, '#2b6fa8', x - 0.3 + i * 0.16, y + 0.58, z + 0.19))
  return [
    tube(0.12, 0.16, 0.38, '#d9583b', x, y, z, 10),
    body,
    box(1.1, 0.05, 0.03, '#d9583b', x, y + 0.48, z + 0.195),
    box(0.34, 0.05, 1.5, '#fff8ea', x + 0.02, y + 0.48, z),
    box(0.2, 0.06, 0.2, '#d9583b', x + 0.02, y + 0.48, z + 0.72),
    paint(new THREE.BoxGeometry(0.3, 0.42, 0.05).rotateZ(0.35).translate(x - 0.6, y + 0.88, z), '#d9583b'),
    box(0.2, 0.04, 0.56, '#fff8ea', x - 0.58, y + 0.62, z),
    box(0.04, 0.12, 0.2, '#2b6fa8', x + 0.6, y + 0.6, z),
    ...windows,
  ]
}

function buffalo(x, z) {
  const hide = '#4a3f4c'
  const legs = [[-0.2, -0.09], [-0.2, 0.09], [0.2, -0.09], [0.2, 0.09]]
  return [
    paint(new THREE.CapsuleGeometry(0.17, 0.36, 6, 12).rotateZ(Math.PI / 2).translate(x, 0.42, z), hide),
    ...legs.map(([dx, dz]) => tube(0.045, 0.04, 0.3, hide, x + dx, 0, z + dz)),
    paint(new THREE.CapsuleGeometry(0.09, 0.14, 5, 10).rotateZ(1.1).translate(x + 0.42, 0.5, z), hide),
    paint(new THREE.TorusGeometry(0.11, 0.025, 6, 12, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(x + 0.36, 0.68, z), '#d8cdb8'),
  ]
}

/** A charpai: the woven rope bed found outside every house. */
const charpai = (x, z) => [
  box(0.8, 0.05, 0.42, '#f6e3b0', x, 0.24, z),
  box(0.86, 0.06, 0.05, '#c8326b', x, 0.23, z + 0.22),
  box(0.86, 0.06, 0.05, '#c8326b', x, 0.23, z - 0.22),
  ...[[-0.4, -0.2], [-0.4, 0.2], [0.4, -0.2], [0.4, 0.2]].map(([dx, dz]) => tube(0.03, 0.03, 0.36, '#8a5a3c', x + dx, 0, z + dz)),
]

/** Punjab's painted rooftop water tanks: this one is a football. */
function footballTank(x, y, z) {
  const mid = y + 0.62
  const parts = [blob(0.5, '#fff8ea', x, mid, z, 1, 3), tube(0.2, 0.3, 0.2, '#2b6fa8', x, y, z, 14)]
  const patches = new THREE.IcosahedronGeometry(0.47, 0).attributes.position
  const seen = new Set()
  for (let i = 0; i < patches.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(patches, i)
    const key = p.toArray().map((n) => n.toFixed(2)).join()
    if (seen.has(key)) continue
    seen.add(key)
    const patch = new THREE.CylinderGeometry(0.15, 0.15, 0.08, 5)
    patch.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize()))
    parts.push(paint(patch.translate(x + p.x, mid + p.y, z + p.z), '#33302e'))
  }
  return parts
}

function tractor(x, z) {
  const wheel = (r, wx, wz) => [
    paint(new THREE.CylinderGeometry(r, r, 0.16, 12).rotateX(Math.PI / 2).translate(x + wx, r, z + wz), '#33302e'),
    paint(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.18, 8).rotateX(Math.PI / 2).translate(x + wx, r, z + wz), '#f7c948'),
  ]
  return [
    box(0.6, 0.28, 0.32, '#d8402f', x + 0.3, 0.28, z),
    box(0.34, 0.2, 0.4, '#d8402f', x - 0.18, 0.28, z),
    box(0.44, 0.05, 0.5, '#fff3da', x - 0.18, 0.95, z),
    box(0.04, 0.5, 0.04, '#33302e', x - 0.34, 0.46, z + 0.18),
    box(0.04, 0.5, 0.04, '#33302e', x - 0.02, 0.46, z + 0.18),
    tube(0.025, 0.025, 0.3, '#33302e', x + 0.46, 0.54, z, 6),
    ...wheel(0.27, -0.2, 0.26), ...wheel(0.27, -0.2, -0.26),
    ...wheel(0.16, 0.46, 0.22), ...wheel(0.16, 0.46, -0.22),
  ]
}

const haystack = (x, z) => [
  tube(0.3, 0.38, 0.32, '#e3b655', x, 0, z, 9),
  paint(new THREE.ConeGeometry(0.4, 0.4, 9).translate(x, 0.52, z), '#f0c869'),
]

/** Houses, trees, animals and tractor along the back, spread over the width we have. */
export function sceneryModel(W, z) {
  const at = (f) => (f - 0.5) * W
  const wide = W > 15
  const w = wide ? 2.1 : W * 0.2
  const parts = [
    ...house(at(0.17), z, w, '#8fd0d8', '#2b6fa8'),
    ...aeroplaneTank(at(0.17), 1.2, z),
    ...house(at(0.68), z, w * 1.1, '#f7a8b0', '#a83a63'),
    ...footballTank(at(0.68), 1.2, z),
    ...tree(at(0.045), z, 1, false),
    ...tree(at(0.93), z, 1.15, false),
    ...tree(at(0.4), z, 1, true),
    ...tree(at(0.455), z - 0.1, 1.12, true),
    ...tree(at(0.51), z, 0.94, true),
  ]
  if (wide) {
    parts.push(
      ...tractor(at(0.285), z + 0.35),
      ...haystack(at(0.345), z),
      ...tree(at(0.095), z - 0.2, 1.1, true),
      ...charpai(at(0.235), z + 0.5),
      ...buffalo(at(0.575), z + 0.4),
      ...haystack(at(0.615), z - 0.1),
      ...house(at(0.8), z, 1.5, '#ffd873', '#3f8f4f'),
      ...tree(at(0.865), z, 1.2, true),
      ...buffalo(at(0.745), z + 0.5),
    )
  }
  return mergeGeometries(parts)
}

export const cloudModel = () =>
  mergeGeometries([
    blob(0.55, '#ffffff', 0, 0, 0, 0.75),
    blob(0.42, '#f4f8fa', 0.6, -0.06, 0.1, 0.75),
    blob(0.38, '#eef4f7', -0.58, -0.08, 0, 0.75),
  ])

const INK = '#3b2230'
/** Ground layers, each drawn with the pattern geology charts use for it. */
const LAYERS = [
  { to: 0.075, fill: '#8a5533', mark: 'roots' },
  { to: 0.25, fill: '#f0b95c', mark: 'sand' },
  { to: 0.45, fill: '#dc8a57', mark: 'clay' },
  { to: 0.68, fill: '#e9cd8c', mark: 'gravel' },
  { to: 0.86, fill: '#c77f6a', mark: 'clay' },
  { to: 1.2, fill: '#927b93', mark: 'rock' },
]
const PX = 72

/** Draws one cut face of the ground. `start` keeps layers joined round the corner. */
export function groundTexture(length, H, start) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(length * PX)
  canvas.height = Math.round((H + 0.7) * PX)
  const c = canvas.getContext('2d')
  const line = (layer, x) => {
    const s = (x / PX + start) * 1.1
    return layer.to * H * PX + (Math.sin(s + layer.to * 9) * 0.55 + Math.sin(s * 2.3 + layer.to * 20) * 0.22) * 0.32 * PX
  }
  const trace = (layer) => {
    c.beginPath()
    for (let x = -4; x <= canvas.width + 4; x += 6) c.lineTo(x, line(layer, x) + (random() - 0.5) * 1.6)
  }
  c.lineCap = 'round'
  for (let i = LAYERS.length - 1; i >= 0; i--) {
    c.fillStyle = LAYERS[i].fill
    trace(LAYERS[i])
    c.lineTo(canvas.width, 0)
    c.lineTo(0, 0)
    c.fill()
  }
  c.strokeStyle = c.fillStyle = INK
  LAYERS.forEach((layer, i) => {
    const above = i ? LAYERS[i - 1] : null
    const y0 = (x) => (above ? line(above, x) : 0) + 9
    const y1 = (x) => Math.min(line(layer, x), canvas.height) - 8
    c.globalAlpha = 0.6
    c.lineWidth = 1.7
    const scatter = (dx, dy, draw) => {
      for (let row = 0; row * dy < canvas.height; row++)
        for (let x = (row % 2) * dx * 0.5; x < canvas.width + dx; x += dx) {
          const px = x + (random() - 0.5) * dx * 0.45
          const py = y0(px) + row * dy + (random() - 0.5) * dy * 0.35
          if (py < y1(px)) draw(px, py)
        }
    }
    if (layer.mark === 'sand') scatter(17, 14, (x, y) => { c.beginPath(); c.arc(x, y, 0.9 + random() * 1.1, 0, 7); c.fill() })
    if (layer.mark === 'clay') scatter(38, 17, (x, y) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 13 + random() * 9, y + random() * 2); c.stroke() })
    if (layer.mark === 'roots') scatter(20, 26, (x, y) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6 * (random() - 0.5), y + 7, x + 9 * (random() - 0.5), y + 14); c.stroke() })
    if (layer.mark === 'gravel') scatter(44, 32, (x, y) => {
      const r = 6 + random() * 8
      c.beginPath()
      c.ellipse(x, y, r * 1.35, r * 0.85, random() - 0.5, 0, 7)
      c.globalAlpha = 0.75
      c.fillStyle = ['#fff0c4', '#cfa777', '#b8b0a0'][Math.floor(random() * 3)]
      c.fill()
      c.fillStyle = INK
      c.stroke()
    })
    if (layer.mark === 'rock') scatter(76, 32, (x, y) => {
      c.beginPath()
      c.moveTo(x - 32, y + 4); c.lineTo(x + 30, y); c.lineTo(x + 34 + random() * 8, y + 25)
      c.stroke()
    })
    c.globalAlpha = 0.9
    c.lineWidth = 2.6
    trace(layer)
    c.stroke()
  })
  // The chart's torn lower edge
  c.globalCompositeOperation = 'destination-out'
  c.globalAlpha = 1
  c.beginPath()
  c.moveTo(0, canvas.height + 2)
  for (let x = 0; x <= canvas.width + 26; x += 13) c.lineTo(x, (H + 0.32) * PX + (random() - 0.5) * 18 + Math.sin((x / PX + start) * 1.4) * 10)
  c.lineTo(canvas.width, canvas.height + 2)
  c.fill()
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
