import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { lacquer, enamel } from './uh1hPaint'
import { boomUV, drab, tailPaint, wingPaint } from './ah1gPaint'
import { foil, join, tip, wingSurface } from './ah1gShape'

const { PI, cos, sin, abs, sqrt } = Math
const mix = T.MathUtils.lerp
const chordwise = (t: number) => (1 - cos(PI * t)) * 0.5
const sides = [-1, 1]

export function wings(root: T.Group) {
  const parts = new T.Group()
  const { mesh, rod, oval } = workshop(parts)
  const skins = [wingPaint(false), wingPaint(true)]
  const cap = paint('#46483c', 0.66, 0.25)
  const screw = paint('#918e79', 0.44, 0.58)
  const start = 0.418
  for (const s of sides) {
    for (const upper of [false, true]) {
      mesh(
        grid(
          52,
          12,
          (u, v) => {
            const k = chordwise(u)
            const z = s * mix(start, tip, v)
            return [...wingSurface(z, k, upper), k, 0.016 + v * 0.957]
          },
          upper === s > 0,
        ),
        skins[Number(upper)],
      )
    }
    // Airfoil-shaped tip closure with rounded guards and two small
    // position lights. The broad upper/lower skins share the rib stations.
    mesh(
      grid(
        52,
        16,
        (u, v) => {
          const x = chordwise(u)
          const a = wingSurface(s * tip, x, false)
          const b = wingSurface(s * tip, x, true)
          return [mix(a[0], b[0], v), mix(a[1], b[1], v), s * (tip + 0.026 * sin(v * PI) * sin(u * PI)), u, v]
        },
        s < 0,
      ),
      cap,
    )
    const lamp = paint(s > 0 ? '#ab2820' : '#286e54', 0.167, 0.165)
    lamp.name = (s > 0 ? 'Port' : 'Starboard') + ' position lamp'
    oval([4.315, 1.293, s * 1.584], [0.057, 0.032, 0.024], cap)
    oval([4.294, 1.296, s * 1.595], [0.034, 0.022, 0.013], lamp)
    for (const f of [0.106, 0.224, 0.402, 0.582, 0.747, 0.851]) {
      const [x, y] = wingSurface(s * tip, f, true)
      const low = wingSurface(s * tip, f, false)
      const pos = (z: number): P => [0.5 * (x + low[0]), 0.5 * (y + low[1]), s * z]
      rod(pos(1.574), pos(1.605), 0.008, screw, 0.007, 8)
    }
  }
  const group = new T.Group()
  group.name = 'Stub wings • 14° incidence'
  assemble(group, parts, 1)
  root.add(group)
}

// FM 101-20 Fig 1-4. Dorsal shaft covers sit above the true elliptical
// boom. Only the very end begins to curl up into the 42 degree gearbox.
const boom = [
  [join, 1.408, 0.43, 0.397],
  [8.93, 1.393, 0.728, 0.308],
  [10.78, 1.373, 0.931, 0.215],
  [11.539, 1.36, 1.02, 0.185],
  [11.967, 1.353, 1.07, 0.154],
  [12.194, 1.407, 1.122, 0.132],
  [12.324, 1.467, 1.205, 0.105],
  [12.427, 1.465, 1.362, 0.049],
  [12.462, 1.431, 1.43, 0.001],
]
const fin = [
  // Y, x of leading and trailing edges, half thickness.
  [1.108, 12.062, 12.109, 0.012],
  [1.206, 11.948, 12.32, 0.087],
  [1.305, 11.339, 12.427, 0.113],
  [1.411, 10.899, 12.51, 0.12],
  [1.511, 10.913, 12.585, 0.12],
  [1.626, 11.078, 12.671, 0.111],
  [2.364, 12.016, 13.229, 0.094],
  [2.816, 12.61, 13.558, 0.071],
  [2.905, 12.724, 13.633, 0.061],
  [2.962, 12.831, 13.591, 0.049],
  [2.982, 12.989, 13.507, 0.009],
  [2.985, 13.145, 13.351, 0.001],
]
function paintBoom(parts: T.Group, s: number) {
  const skin = tailPaint(s)
  const { mesh } = workshop(parts)
  const point = (x: number, y: number, z: number): [number, number, number, number, number] => [
    x,
    y,
    s * z,
    ...boomUV(x, y),
  ]
  const shell = (x: number, v: number, extra = 0) => {
    const [high, low, w] = section(boom, x)
    return point(
      x,
      (high + low) * 0.5 + cos(PI * v) * ((high - low) * 0.5 + extra),
      sin(PI * v) * (w + extra),
    )
  }
  mesh(
    grid(100, 44, (u, v) => shell(mix(join, boom.at(-1)![0], sin((u * PI) / 2)), v), s > 0),
    skin,
  )
  for (const [x, w] of [
    [6.371, 0.064],
    [11.383, 0.053],
  ]) {
    mesh(
      grid(7, 44, (u, v) => shell(x + w * (u - 0.5), v, 0.009 * Math.min(1, u * 7, (1 - u) * 7)), s > 0),
      skin,
    )
  }
  const covers = [join - 0.122, 6.86, 8.184, 9.508, 10.832, 11.27]
  for (let i = 1; i < covers.length; i++) {
    mesh(
      grid(
        22,
        18,
        (u, v) => {
          const x = mix(covers[i - 1], covers[i], u)
          const [top] = section(boom, x)
          const rim = 0.008 * Math.max(0, 1 - abs(u - 0.946) * 22)
          const a = v * PI * 0.674
          return point(
            x,
            top + 0.036 + (0.106 + rim) * Math.sign(cos(a)) * abs(cos(a)) ** 0.61,
            (0.095 + rim) * sin(a) ** 0.69,
          )
        },
        s > 0,
      ),
      skin,
    )
  }
  mesh(
    grid(
      44,
      56,
      (u, v) => {
        const y = mix(1.108, 2.985, chordwise(v))
        const [a, b, w] = section(fin, y)
        const k = chordwise(u)
        const width = k < 0.182 ? sqrt(1 - (1 - k / 0.182) ** 2) : 1 - ((k - 0.182) / 0.818) ** 1.39
        return point(mix(a, b, k), y, width * w)
      },
      s < 0,
    ),
    skin,
  )
}

function elevator(parts: T.Group) {
  // NASA TM 102280, swept inverted Clark Y. The stabilizers are linked
  // through a common transverse tube and leave a small gap at the boom.
  const { rod, mesh } = workshop(parts)
  const spar = paint('#434632', 0.51, 0.27)
  const p = lacquer(0.78, 0.84, 758, 170405, drab)
  for (const x of [0.058, 0.17, 0.48, 0.741]) p.joint(x, 0, x, 0.836, 0.003)
  for (const y of [0.054, 0.16, 0.28, 0.392, 0.52, 0.634, 0.721, 0.797]) p.rivets(0.028, y, 0.753, y, 0.032)
  for (let i = 0; i < 55; i++) p.wear(0.014 + 0.035 * p.random(), p.random() * 0.793, 0.58)
  const mat = enamel(p, 'Synchronized elevator skins')
  rod([9.424, 1.118, -0.339], [9.424, 1.118, 0.339], 0.051, spar)
  // Apply the published sweep over the exposed panel, excluding the gap
  // across the boom. Retain the measured hinge, root and tip stations.
  const sweep = Math.tan((19.9 * PI) / 180)
  for (const s of sides) {
    const sample = (u: number, v: number, t: number): [number, number, number, number, number] => {
      const k = chordwise(u)
      const c = mix(0.74676, 0.54254, v)
      const cut = 0.078 * Math.max(0, (v - 0.871) / 0.129) ** 2
      const z = mix(0.302, 0.9398, v)
      const x = 9.19 + sweep * (z - 0.302) + c * k + (0.61 - k) * cut
      const y = 1.115 + (x - 9.424) * 0.018 + c * (0.124 * foil(k) * t - 0.027 * 4 * k * (1 - k))
      return [x, y, s * z, k, 0.02 + 0.958 * v]
    }
    for (const face of sides) {
      mesh(
        grid(34, 24, (u, v) => sample(u, v, face), s * face > 0),
        mat,
      )
      mesh(
        grid(34, 2, (u, v) => sample(u, face > 0 ? 1 : 0, 2 * v - 1), s * face < 0),
        mat,
      )
    }
  }
}

export function tail(root: T.Group) {
  const parts = new T.Group()
  const { rod, block, tube, oval } = workshop(parts)
  for (const s of sides) paintBoom(parts, s)
  elevator(parts)
  const collar = paint('#484c3c', 0.59, 0.23)
  const alloy = paint('#928f81', 0.41, 0.63)
  const iron = paint('#363933', 0.54, 0.32)
  const slot = paint('#1d201c', 0.69, 0.13)
  const lens = paint('#d7d2be', 0.22, 0.16)
  // Port output shaft with a bolted inspection cover on starboard.
  rod([12.201, 2.366, 0], [12.49, 2.685, 0], 0.118, collar, 0.108, 26)
  rod([12.49, 2.685, -0.118], [12.49, 2.685, 0.132], 0.102, collar, 0.1, 28)
  rod([12.49, 2.685, -0.136], [12.49, 2.685, -0.116], 0.081, iron, 0.095, 28)
  rod([12.49, 2.685, -0.143], [12.49, 2.685, -0.133], 0.055, alloy, 0.062, 24)
  for (let i = 0; i < 8; i++) {
    const a = (2 * PI * i) / 8
    const bolt = (z: number): P => [12.49 + 0.071 * cos(a), 2.685 + 0.071 * sin(a), z]
    rod(bolt(-0.143), bolt(-0.128), 0.006, alloy, 0.006, 6)
  }
  rod([13.503, 2.878, 0], [13.663, 2.878, 0], 0.061, collar, 0.045)
  rod([13.655, 2.878, 0], [13.736, 2.878, 0], 0.044, iron, 0.038)
  oval([13.734, 2.879, 0], [0.037, 0.031, 0.031], lens)
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const x = 11.317 + i * 0.055,
        y = 1.536 + i * 0.042
      block([x, y, s * 0.104], [0.124, 0.024, 0.031], slot, 0.004).rotation.z = 0.15
      block([x, y + 0.01, s * 0.117], [0.126, 0.011, 0.021], collar, 0.004).rotation.z = 0.15
    }
    const spring: P[] = [
      [12.095, 1.132, 0.087 * s],
      [12.179, 1.079, 0.077 * s],
      [12.582, 1.046, 0.048 * s],
      [12.906, 1.037, 0.029 * s],
      [13.088, 1.054, 0.012 * s],
    ]
    tube(spring, 0.019, iron)
    rod(spring[0], spring[1], 0.031, collar)
    block([12.113, 1.114, s * 0.073], [0.152, 0.055, 0.098], collar, 0.012)
  }
  rod([13.028, 1.049, 0], [13.108, 1.056, 0], 0.024, alloy)
  // Lower blade antenna and narrow vertical whip at the outer end of
  // the synchronized elevator, visible on D Troop 126.
  block([7.21, 0.545, 0], [0.301, 0.042, 0.092], collar)
  block([7.253, 0.42, 0], [0.225, 0.266, 0.025], iron, 0.012).rotation.z = 0.23
  rod([9.83, 1.12, -0.918], [9.83, 0.46, -0.918], 0.005, slot, 0.003, 8)
  rod([9.83, 1.115, -0.918], [9.83, 1.067, -0.918], 0.016, iron, 0.01)
  const group = new T.Group()
  group.name = 'Tail boom, shaft covers and synchronized elevators'
  assemble(group, parts, 1)
  root.add(group)
}
