import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { wingHeight } from './f105dPlan'
import { sheet } from './paint'

const { PI, cos, sin } = Math
const tau = PI * 2
const sides = [1, -1]

// Olive cases with three narrow bands on the shoulder of the tail cone,
// as seen from below in the USAF colour photograph 060901-F-1234S-013.
function casePaint() {
  const p = sheet(2.16, 1.28, 414, 234)
  const { rect, text, joint, rivets, stain, random } = p
  rect('#554f34', 0, 0, 2.16, 1.28)
  p.metal.fillStyle = '#80ab20'
  p.metal.fillRect(0, 0, 2.16, 1.28)
  rect('#504d33', 1.436, 0, 0.724, 1.28)
  for (const x of [1.207, 1.275, 1.343]) rect('#b58c43', x, 0, 0.034, 1.28)
  for (const x of [0.067, 0.111, 1.426, 1.475, 1.906, 2.064]) {
    joint(x, 0, x, 1.28, 0.006)
    if (x > 1.426) rivets(x + 0.014, 0, x + 0.014, 1.28, 0.059, 0.004)
  }
  for (const v of [0.32, 0.96]) {
    // At starboard both x and the circumferential coordinate run backwards.
    p.c.save()
    p.c.translate(0.658, v)
    if (v > 0.64) p.c.rotate(PI)
    text('M117', 0, -0.012, 0.048, '#bc9859')
    text('750 LB', 0, 0.04, 0.031, '#b69857', 0.96)
    p.c.restore()
    for (let i = 0; i < 4; i++) rect('#c2a660', 0.858, v - 0.032 + i * 0.016, 0.144 - random() * 0.057, 0.007)
  }
  for (let i = 0; i < 220; i++) {
    const x = 0.13 + random() * 1.94
    const v = random() * 1.28
    stain(
      x,
      v,
      0.016 + random() * 0.14,
      0.014 + random() * 0.056,
      random() < 0.47 ? '#a6986c28' : '#231b1539',
    )
    if (i % 4 === 0) p.wear(x, v, 0.58)
  }
  for (let i = 0; i < 120; i++)
    stain(random() * 2.16, random() * 1.28, 0.012 + random() * 0.21, 0.001 + 0.014 * random(), '#241a0f35')
  return p.finish(0.64)
}

// Both the shell and the contact shoes use the same local stations.
const outline = [
  [0.061, 0.035],
  [0.097, 0.072],
  [0.195, 0.132],
  [0.327, 0.17],
  [0.515, 0.196],
  [0.681, 0.204],
  [0.994, 0.204],
  [1.193, 0.197],
  [1.413, 0.169],
  [1.483, 0.136],
  [1.677, 0.106],
  [2.109, 0.063],
  [2.16, 0.057],
]
const caseRadius = (x: number) => section(outline, x + 1.024)[0]

// A static exhibit store, instanced at each of the sixteen attachment points.
function makeStore() {
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const iron = paint('#766d56', 0.46, 0.57)
  const cap = paint('#b9ab88', 0.36, 0.63)
  const drab = paint('#4c4a35', 0.67, 0.16)
  const dark = paint('#302f29', 0.52, 0.37)
  mesh(
    grid(
      52,
      30,
      (u, v) => {
        const x = 0.061 + u * 2.099 - 1.024
        const radius = caseRadius(x)
        return [x, radius * cos(tau * v), radius * sin(tau * v), (x + 1.024) / 2.16, v]
      },
      true,
    ),
    casePaint(),
  )
  rod([-1.033, 0, 0], [-0.949, 0, 0], 0.025, cap, 0.03, 14)
  rod([-0.96, 0, 0], [-0.932, 0, 0], 0.044, iron, 0.072, 16)
  rod([1.13, 0, 0], [1.142, 0, 0], 0.059, dark, 0.059, 16)
  rod([1.135, 0, 0], [1.148, 0, 0], 0.031, iron, 0.027, 12)
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + (PI * k) / 2
    const point = (x: number, r: number, d = 0): P => [x, r * cos(a) - d * sin(a), r * sin(a) + d * cos(a)]
    for (const face of sides) {
      mesh(
        grid(
          8,
          5,
          (u, v) => {
            const x = 0.484 + 0.276 * v + u * (0.65 - 0.291 * v)
            const r = 0.125 - 0.077 * u + v * (0.18 + 0.077 * u)
            return [...point(x, r, face * (0.004 + 0.004 * (1 - v) * sin(PI * u))), u, v]
          },
          face < 0,
        ),
        drab,
      )
    }
    rod(point(0.749, 0.3), point(1.122, 0.3), 0.007, drab, 0.007, 7)
    for (const r of [0.151, 0.176]) rod(point(0.586, r), point(1.098, r), 0.005, drab, 0.005, 7)
    rod(point(0.576, 0.116), point(1.074, 0.067), 0.012, iron, 0.011, 7)
  }
  const store = new T.Group()
  store.name = 'M117 · 750 lb'
  assemble(store, parts, 1)
  return store
}

export function pylonPaint() {
  const p = sheet(2.7, 0.54, 356, 62234)
  p.rect('#aaa89d', 0, 0, 2.7, 0.54)
  p.metal.fillStyle = '#8491cb'
  p.metal.fillRect(0, 0, 2.7, 0.54)
  for (const x of [0.29, 0.689, 1.08, 1.76, 2.26]) {
    p.joint(x, 0, x, 0.54)
    p.rivets(x - 0.024, 0, x - 0.024, 0.54, 0.041, 0.004)
    p.panel(x + 0.05, 0.249, 0.125, 0.109, 0.016)
    p.stain(x + 0.172, 0.37, 0.31, 0.05, '#40312038')
  }
  for (const v of [0.069, 0.439]) p.rivets(0.22, v, 2.63, v, 0.041, 0.004)
  return p.finish(0.37)
}

export function stores(root: T.Group) {
  const bomb = makeStore()
  const rack = paint('#746e5f', 0.48, 0.63)
  const pad = paint('#363634', 0.54, 0.4)
  const link = paint('#a49d8a', 0.42, 0.71)
  const shoes = paint('#302e2a', 0.61, 0.31)
  shoes.name = 'Sway brace pads'
  const shell = pylonPaint()
  for (const station of [0, 2.58, -2.58, 3.8, -3.8]) {
    const z = Math.abs(station)
    const outer = z > 3,
      mid = z === 0
    const s = Math.sign(station)
    const name = s > 0 ? 'Port' : 'Starboard'
    const parent = new T.Group()
    parent.name = mid ? 'Centreline rack' : name + (outer ? ' outer pylon' : ' inner rack')
    root.add(parent)
    const fittings = new T.Group()
    const { mesh, rod, block } = workshop(fittings)
    const x = mid ? 10.245 : outer ? 13.082 : 11.978
    const y = mid ? -1.226 : outer ? -0.294 : -0.388
    const chord = mid ? 2.86 : outer ? 1.648 : 2.356
    // Loft the shoe into the local lower wing skin, preserving its anhedral.
    mesh(
      grid(
        38,
        28,
        (u, v) => {
          const h = (1 - cos(tau * v)) / 2
          const xx = x + chord * (u - 0.5) + 0.195 * h - 0.082 * u
          const zz = station + 0.089 * sin(PI * u) ** 0.31 * sin(tau * v)
          const roof = mid ? -1.012 : wingHeight(xx, zz, -1) + 0.022
          return [xx, roof * (1 - h) + (y + 0.012) * h, zz, u, h]
        },
        true,
      ),
      shell,
    )
    if (outer) {
      // The shallow outboard pylon has a separate shoe against the casing.
      block([x - 0.056, y - 0.008, station], [1.028, 0.075, 0.119], rack, 0.021)
      block([x - 0.078, y - 0.044, station], [0.852, 0.028, 0.089], pad, 0.009)
      for (const d of sides) {
        rod(
          [x - 0.477, y - 0.017, station + d * 0.058],
          [x + 0.357, y - 0.017, station + d * 0.058],
          0.008,
          link,
          0.008,
          8,
        )
      }
    } else {
      block([x, y, station], [3.58, 0.141, 0.129], rack, 0.026)
      for (const d of sides) {
        rod(
          [x - 1.74, y + 0.016, station + d * 0.064],
          [x + 1.74, y + 0.016, station + d * 0.064],
          0.011,
          link,
          0.011,
          8,
        )
        block([x + 1.653 * d, y, station], [0.175, 0.152, 0.135], pad, 0.017)
      }
    }
    const fit = (xx: number, dy: number, dz: number) => {
      const yy = y + dy,
        zz = station + dz
      const item = bomb.clone()
      item.position.set(xx, yy, zz)
      parent.add(item)
      // Orient each saddle towards its own case, including the side rows.
      // Let the paired feet follow the curved shoulder on both sides.
      const tilt = Math.atan2(-dz, -dy)
      const reach = Math.hypot(dy, dz)
      for (const dx of [-0.32, 0.287]) {
        const radius = caseRadius(dx)
        const point = (r: number, a = tilt): P => [xx + dx, yy + r * cos(a), zz + r * sin(a)]
        const crown = Math.min(reach - 0.03, radius + 0.095)
        const base = point(crown)
        rod([xx + dx, y, station], base, 0.04, rack, 0.035, 10)
        block(base, [0.126, 0.048, 0.104], pad, 0.009).rotation.x = tilt
        for (const k of sides) {
          const a = tilt + k * 0.434
          const fork = point(crown, tilt + k * 0.135)
          rod(fork, point(radius + 0.011, a), 0.017, link, 0.013, 10)
          rod(point(radius + 0.013, a), point(radius + 0.023, a), 0.021, rack, 0.018, 6)
          rod(point(radius - 0.003, a), point(radius + 0.015, a), 0.027, shoes, 0.024, 14)
        }
      }
    }
    if (outer) fit(x - 0.079, -0.287, 0)
    else
      for (const row of [-1, 1]) {
        const xx = x + row * 1.163
        fit(xx, -0.528, 0)
        for (const side of mid ? sides : [s]) fit(xx - 0.056, -0.164, side * 0.351)
      }
    assemble(parent, fittings, 1)
  }
}
