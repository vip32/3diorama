import * as T from 'three'
import { assemble } from './flightKit'
import { paint, workshop, type P } from './geometry'
import { join, sliderPoint } from './uh1hShape'
import { shell, skids } from './uh1h'
import { armyKit } from './uh1hCrew'
import { windows } from './uh1hGlazing'
import { powerplant } from './uh1hEngine'
import { tail } from './uh1hTail'

const green = paint('#51553b', 0.66, 0.19)
const tread = paint('#272724', 0.76, 0.11)
const shadow = paint('#20201b', 0.81, 0.06)
const web = paint('#6b6b4a', 0.91, 0.042)
const steel = paint('#737266', 0.45, 0.68)
const rim = paint('#606346', 0.63, 0.37)
const red = paint('#872912', 0.22, 0.16)
const glass = paint('#b5c5b7', 0.18, 0.37)
const { PI, sin, cos } = Math

function wheel() {
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const axle = (x: number, y: number, a: number, b: number, r: number, m: T.Material, n = 24) =>
    rod([x, y, a], [x, y, b], r, m, r, n)
  mesh(new T.TorusGeometry(0.267, 0.096, 14, 48), tread)
  axle(0, 0, -0.076, 0.082, 0.194, rim, 40)
  mesh(new T.TorusGeometry(0.185, 0.013, 8, 40), green, [0, 0, 0.081])
  axle(0, 0, 0.081, 0.099, 0.098, green)
  axle(0, 0, 0.093, 0.132, 0.049, rim)
  const lug = new T.BoxGeometry(0.061, 0.026, 0.097)
  for (let i = 0; i < 32; i++) {
    for (const s of [-1, 1]) {
      const a = (PI * (i + (s > 0 ? 0.5 : 0))) / 16
      const part = mesh(lug, tread, [0.355 * sin(a), 0.355 * cos(a), 0.039 * s])
      part.rotation.set(0.21 * s, 0, -a, 'ZXY')
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = (2 * PI * i) / 5
    axle(0.136 * sin(a), 0.136 * cos(a), 0.079, 0.085, 0.025, shadow)
    axle(0.073 * cos(a), 0.073 * sin(a), 0.097, 0.12, 0.012, steel, 6)
  }
  const hub = new T.Group()
  hub.name = 'M151 wheel'
  assemble(hub, parts, 1)
  return hub
}

// 85 in wheelbase, 64 in wide. Early MUTT with horizontal grille slots,
// folded windscreen, an open rear tub and no late rollover cage.
export function truckEyes(s: number): P[] {
  return [
    [-1.42, 0.868, 0.734 * s],
    [1.359, 1.065, 0.733 * s],
  ]
}

export function jeep() {
  const root = new T.Group(),
    parts = new T.Group()
  root.name = 'M151A1 · quarter-ton truck'
  const { mesh, rod, block, tube } = workshop(parts)
  const spare = wheel()
  spare.rotation.y = PI / 2
  spare.position.set(1.605, 0.798, -0.133)
  const wheelbase = 85 * 0.0254
  const front = -1.071,
    rear = front + wheelbase
  for (const x of [front, rear]) {
    rod([x, 0.351, -0.721], [x, 0.351, 0.721], 0.047, shadow)
    rod([x - 0.135, 0.365, 0], [x + 0.148, 0.365, 0], 0.103, tread, 0.076)
  }
  rod([front, 0.365, 0], [rear, 0.365, 0], 0.032, steel)
  block([0.364, 0.504, 0], [2.25, 0.126, 1.176], green, 0.026)
  block([-1.596, 0.522, 0], [0.124, 0.126, 1.586], rim, 0.011)
  block([-1.055, 0.753, 0], [1.028, 0.413, 1.068], green, 0.046)
  block([-1.043, 0.99, 0], [1.053, 0.095, 1.106], rim, 0.044)
  block([-1.57, 0.79, 0], [0.061, 0.451, 1.3], green, 0.019)
  for (let i = 0; i < 9; i++) block([-1.604, 0.615 + i * 0.043, 0], [0.013, 0.024, 0.783], shadow, 0.009)
  block([1.452, 0.758, 0], [0.108, 0.515, 1.558], green)
  block([1.526, 0.482, 0], [0.087, 0.089, 1.082], rim)
  block([1.26, 0.793, -0.091], [0.201, 0.372, 1.213], web, 0.037)
  for (const s of [-1, 1]) {
    for (const x of [front, rear]) {
      const w = spare.clone()
      w.position.set(x, 0.373, 0.688 * s)
      w.rotation.y = s > 0 ? 0 : PI
      root.add(w)
      rod([x, 0.337, 0.677 * s], [x, 0.536, 0.413 * s], 0.042, tread)
      block([x, 0.808, 0.64 * s], [0.851, 0.053, 0.346], green, 0.017)
    }
    block([0.112, 0.55, 0.65 * s], [1.424, 0.12, 0.235], green)
    block([-0.556, 0.741, 0.67 * s], [0.24, 0.386, 0.267], green, 0.029)
    block([0.979, 0.93, 0.669 * s], [1.031, 0.197, 0.279], green, 0.033)
    block([0.736, 0.752, 0.705 * s], [0.154, 0.354, 0.175], green)
    block([0.126, 0.583, 0.354 * s], [0.429, 0.088, 0.426], tread, 0.024)
    block([0.106, 0.677, 0.354 * s], [0.441, 0.122, 0.454], web, 0.045)
    block([0.318, 0.862, 0.354 * s], [0.087, 0.452, 0.45], web, 0.039).rotation.z = -0.131
    block([0.361, 0.862, 0.354 * s], [0.032, 0.438, 0.424], green, 0.014).rotation.z = -0.131
    tube(
      [
        [-0.489, 0.521, 0.69 * s],
        [-0.377, 0.467, 0.793 * s],
        [0.425, 0.467, 0.793 * s],
        [0.564, 0.565, 0.69 * s],
      ],
      0.018,
      rim,
    )
    const lamp = (x: number, y: number, z: number, r: number, m: T.Material) => {
      rod([x, y, z], [x - 0.034, y, z], r, shadow)
      rod([x - 0.035, y, z], [x - 0.05, y, z], r * 0.84, m, r * 0.85)
    }
    lamp(-1.591, 0.838, 0.517 * s, 0.094, glass)
    lamp(-1.566, 0.687, 0.567 * s, 0.042, red)
    lamp(1.55, 0.744, 0.663 * s, 0.047, red)
    for (const [x, y, z] of truckEyes(s)) {
      const eye = mesh(new T.TorusGeometry(0.047, 0.012, 9, 20), steel, [x, y, z])
      eye.rotation.y = PI / 2
      block([x, y - 0.053, z], [0.101, 0.054, 0.107], green)
    }
  }
  block([-0.489, 0.885, 0], [0.094, 0.235, 1.221], green)
  for (let i = 0; i < 5; i++) {
    const z = -0.416 + i * 0.123,
      r = i === 2 ? 0.059 : 0.042
    rod([-0.448, 0.901, z], [-0.435, 0.901, z], r, steel)
    rod([-0.438, 0.901, z], [-0.431, 0.901, z], r * 0.88, shadow)
  }
  rod([-0.551, 0.64, 0.359], [-0.219, 0.997, 0.359], 0.019, shadow)
  for (const [x, z] of [
    [-0.175, 0],
    [-0.016, -0.067],
  ]) {
    rod([x, 0.531, z], [x + 0.065, 0.768, z], 0.011, steel)
    rod([x + 0.065, 0.761, z], [x + 0.071, 0.795, z], 0.024, tread, 0.022)
  }
  const steering = mesh(new T.TorusGeometry(0.186, 0.012, 8, 33), tread, [-0.219, 0.997, 0.359])
  steering.rotation.y = 0.77
  for (let i = 0; i < 3; i++) {
    const a = (2 * PI * i) / 3
    rod(
      [-0.219, 0.997, 0.359],
      [-0.219 + 0.133 * cos(a), 0.997 + 0.186 * sin(a), 0.359 - 0.129 * cos(a)],
      0.008,
      shadow,
    )
  }
  for (const x of [-0.57, -1.057]) rod([x, 1.089, -0.667], [x, 1.089, 0.667], 0.021, green)
  for (const z of [-0.652, 0, 0.652]) rod([-0.57, 1.089, z], [-1.057, 1.089, z], 0.021, green)
  const pane = glass.clone()
  pane.transparent = true
  pane.opacity = 0.34
  pane.depthWrite = false
  block([-0.815, 1.087, 0], [0.48, 0.01, 1.29], pane, 0.004)
  // Hood recognition star sits underneath the folded windscreen.
  const star = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.113 : 0.297,
      a = (i * PI) / 5
    if (!i) star.moveTo(-r, 0)
    else star.lineTo(-r * cos(a), r * sin(a))
  }
  star.closePath()
  mesh(new T.ShapeGeometry(star).rotateX(-PI / 2), paint('#d7d4be', 0.73, 0.14), [-1.111, 1.039, 0])
  block([1.551, 0.805, 0.453], [0.174, 0.46, 0.337], green)
  for (const s of [-1, 1])
    rod([1.644, 0.628, 0.453 + 0.137 * s], [1.644, 0.989, 0.453 - 0.137 * s], 0.011, rim)
  tube(
    [
      [1.557, 1.014, 0.34],
      [1.557, 1.082, 0.37],
      [1.557, 1.082, 0.552],
      [1.557, 1.014, 0.57],
    ],
    0.012,
    rim,
  )
  assemble(root, parts, 1)
  root.add(spare)
  return root
}

// The Army recovery photo shows a stripped airframe hanging tail low.
// Reuse the actual Huey shell without identifying the wreck as Centaur
// 237 or creating a second live crew, camera, or animated rotor system.
export function recoveredHuey() {
  const root = new T.Group()
  root.name = 'UH-1 · stripped recovery airframe'
  shell(root)
  windows(root, armyKit('uh1h'), false)
  powerplant(root)
  tail(root, false)
  skids(root)
  const parts = new T.Group()
  const { rod, block, mesh } = workshop(parts)
  block([2.688, 0.706, 0], [3.574, 0.072, 2.079], tread)
  block([join + 0.052, 1.434, 0], [0.113, 1.42, 2.046], green)
  block([0.974, 1.251, 0], [0.32, 0.306, 1.766], tread, 0.028)
  block([3.56, 1.546, 0], [0.879, 1.343, 0.894], green, 0.085)
  for (const s of [-1, 1]) {
    block([1.674, 1.049, 0.5 * s], [0.403, 0.205, 0.44], web, 0.023)
    block([1.86, 1.412, 0.5 * s], [0.09, 0.738, 0.468], web, 0.033).rotation.z = -0.133
    block([1.888, 1.411, 0.5 * s], [0.065, 0.76, 0.505], green, 0.017).rotation.z = -0.133
    // Scuffed, wrinkled skin and a line of small punctures behind the
    // cabin sill. Their positions are illustrative.
    for (const [x, y, r] of [
      [4.379, 0.918, 0.019],
      [4.574, 0.993, 0.027],
      [4.924, 0.879, 0.014],
      [5.077, 1.078, 0.024],
    ]) {
      // Conform the damage to the doubly curved skin of the parked door.
      function dent(disk: T.BufferGeometry, lift: number) {
        const pos = disk.attributes.position
        for (let i = 0; i < pos.count; i++) {
          const u = pos.getX(i) * cos(x) - pos.getY(i) * sin(x)
          const v = pos.getY(i) * cos(x) + pos.getX(i) * sin(x)
          pos.setXYZ(i, ...sliderPoint(s, false, x - 4.126 + u, y + 0.74 * v, lift))
        }
        disk.computeVertexNormals()
        return disk
      }
      mesh(dent(new T.RingGeometry(r * 0.66, r, 9), 0.002), steel)
      mesh(dent(new T.CircleGeometry(r * 0.69, 9), 0.0025), shadow)
    }
    block([1.62, 0.897, s * 0.5], [0.061, 0.31, 0.287], tread, 0.014)
    block([3.56, 2.104, s * 0.481], [1.166, 0.164, 0.161], web, 0.053)
    rod([3.51, 1.852, s * 0.519], [3.598, 2.107, s * 0.515], 0.015, steel)
  }
  rod([3.66, 2.689, 0], [3.66, 2.927, 0], 0.079, steel, 0.067)
  rod([3.66, 2.864, 0], [3.66, 2.949, 0], 0.107, tread)
  mesh(new T.TorusGeometry(0.076, 0.021, 10, 26), steel, [3.66, 2.947, 0])
  assemble(root, parts, 1)
  return root
}
