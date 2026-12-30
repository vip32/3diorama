import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { sheet } from './paint'
import { variableNozzle } from './jetPower'

const tau = 2 * Math.PI
const { sin, cos } = Math
const { lerp, smoothstep } = T.MathUtils

// Distances from each aircraft's nose, before the model offset. Apertures
// are visual estimates, not a calibration of either engine's power schedule.
const engines = {
  J79: {
    start: 13.381,
    end: 13.815,
    y: -0.213,
    spacing: 0.612,
    cruise: 0.414,
    military: 0.356,
    afterburner: 0.463,
    turbine: 11.714,
    holder: 12.116,
    chamber: 0.398,
    throat: 0.456,
    leaves: 24,
  },
  J85: {
    start: 14.038,
    end: 14.308,
    y: 0,
    spacing: 0.308,
    cruise: 0.215,
    military: 0.188,
    afterburner: 0.251,
    turbine: 12.783,
    holder: 13.09,
    chamber: 0.219,
    throat: 0.25,
    leaves: 12,
  },
}
type Engine = keyof typeof engines

// The central fuselage closes between the two pipes. A straight loft
// through the nacelles would leave a curved wall across each sightline.
// Pull only the hidden cheeks inboard and retain the keel and upper spine.
export function betweenPipes(kind: Engine, x: number, y: number, z: number) {
  const e = engines[kind]
  if (x < e.turbine - 0.4) return z
  const t = smoothstep(x, e.turbine - 0.4, e.turbine)
  const radius = kind === 'J79' ? 0.538 : 0.274
  const dy = y - e.y
  const limit = e.spacing - radius + (0.5 * dy * dy) / radius + (0.12 * dy ** 4) / radius ** 3
  return Math.sign(z) * lerp(Math.abs(z), Math.min(Math.abs(z), limit), t)
}

// One strip per leaf. Axial oxide bands, individual streaks and rubbed
// seams run with the metal, independent of the aircraft's paint condition.
function hotMetal(kind: Engine, s: number) {
  const { start, end, leaves } = engines[kind]
  const len = end - start
  const pitch = kind === 'J79' ? 0.125 : 0.137
  const p = sheet(len, pitch * leaves, 440, (kind === 'J79' ? 79015 : 85013) + s)
  const { c, metal, rect, random, line } = p
  for (let i = 0; i < leaves; i++) {
    const v = pitch * i
    const g = c.createLinearGradient(0, v, len, v)
    const grey = random()
    g.addColorStop(0, '#383835')
    g.addColorStop(0.13 + 0.095 * random(), grey < 0.44 ? '#776c5c' : '#797772')
    g.addColorStop(0.33 + 0.14 * random(), grey < 0.52 ? '#665445' : '#776354')
    g.addColorStop(0.6 + 0.12 * random(), grey < 0.43 ? '#50474b' : '#514c51')
    g.addColorStop(0.89, grey < 0.58 ? '#626163' : '#646468')
    g.addColorStop(1, '#88837b')
    c.fillStyle = g
    c.fillRect(0, v, len, pitch + 0.002)
    metal.fillStyle = grey < 0.5 ? '#8278bc' : '#826cc8'
    metal.fillRect(0, v, len, pitch + 0.002)
    for (const j of [0.02, 0.93]) {
      rect('#1c171686', 0, v + j * pitch, len, 0.008)
      rect('#dbcba652', 0, v + j * pitch + 0.004, len, 0.002)
    }
    for (let n = 0; n < 75; n++) {
      const offset = 0.1 + 0.8 * random()
      const y = v + pitch * offset
      const x = len * (0.01 + 0.72 * random())
      const d = (0.2 + 0.73 * random()) * len
      line(
        random() < 0.5 ? '#eee2b31c' : '#150f1625',
        x,
        y,
        x + d,
        y + 0.002 * (random() - 0.5),
        0.0007 + random() ** 4 * 0.004,
      )
    }
    const a = 0.76 + 0.18 * random()
    metal.fillStyle = '#84946a'
    metal.fillRect(a * len, v, (1 - a) * len, pitch)
    p.stain(len, v + pitch * (0.4 + 0.21 * random()), 0.09 + 0.05 * random(), 0.046, '#120d0b72')
  }
  const m = p.finish(0.15)
  m.clearcoat = 0.025
  m.name = kind + ' heat-stained leaves'
  return m
}

// Cooling holes and soot on the perforated liner seen in the J85
// cutaway. The J79 has a paler, streaked interior between its courses.
function linerFinish(kind: Engine, s: number, courses: number) {
  const { turbine, start, chamber } = engines[kind]
  const len = start - turbine
  const height = tau * chamber
  const p = sheet(len, height, 282, (kind === 'J79' ? 719 : 813) + s)
  p.rect(kind === 'J79' ? '#565a50' : '#544f49', 0, 0, len, height)
  p.metal.fillStyle = '#82a855'
  p.metal.fillRect(0, 0, len, height)
  const { random } = p
  for (let i = 0; i < courses; i++) {
    const dx = len / courses
    const x = i * dx
    p.rect('#13100f50', x, 0, dx * 0.09, height)
    p.rect('#b7a98225', x + dx * 0.916, 0, dx * 0.06, height)
    if (kind === 'J85') {
      for (let j = 0; j < 68; j++)
        for (let k = 0; k < 4; k++) {
          const y = ((j + 0.25 + (k % 2) * 0.5) * height) / 68
          p.disk('#26201ad4', x + dx * (0.15 + 0.142 * k), y, 0.004)
        }
    }
  }
  for (let i = 0; i < 98; i++) {
    const x = random() * len,
      v = random() * height
    p.stain(x, v, 0.073 + 0.43 * random(), 0.012 + 0.043 * random(), i % 3 ? '#100c0960' : '#b19b7d44')
  }
  const m = p.finish(0.17)
  m.clearcoat = 0
  m.name = kind + ' cooling liner'
  return m
}

export function twinJet(parent: T.Group, kind: Engine, s: number) {
  const e = engines[kind]
  const { start, end, y, spacing, cruise, military, afterburner, turbine, holder, chamber, throat, leaves } =
    e
  const z = s * spacing
  const phantom = kind === 'J79'
  const scale = phantom ? 1 : 0.56
  const point = (x: number, r: number, a: number): P => [x, y + r * cos(a), z + r * sin(a)]
  const fixed = new T.Group()
  const moving = new T.Group()
  const base = workshop(fixed)
  const nozzle = workshop(moving)
  const steel = paint('#7d7a72', 0.4, 0.72)
  const casting = paint('#565252', 0.48, 0.64)
  const seal = paint('#3f3c3b', 0.59, 0.53)
  const dark = paint('#161817', 0.77, 0.24)
  const inner = paint(phantom ? '#4c5049' : '#56544b', 0.65, 0.36)
  const courses = phantom ? 10 : 7
  const lining = linerFinish(kind, s, courses)
  const leafSeal = seal.clone()
  const gutter = paint('#6b6053', 0.53, 0.67)
  const tip = paint('#998f7d', 0.41, 0.66)
  const burnt = hotMetal(kind, s)
  gutter.name = kind + ' flameholder'
  inner.name = kind + ' inner leaves'
  leafSeal.name = kind + ' interleaved seals'
  tip.name = kind + ' lip returns'

  // Turn a stepped profile around the engine axis. Each course has an
  // exposed leading seam and a return hiding behind the next course.
  function band(x0: number, x1: number, r0: number, r1: number, mat: T.Material, inside = false) {
    base.mesh(
      grid(
        1,
        72,
        (u, v) => {
          const x = lerp(x0, x1, u)
          return [...point(x, lerp(r0, r1, u), v * tau), (x - turbine) / (start - turbine), v]
        },
        !inside,
      ),
      mat,
    )
  }
  // The earlier J79-GE-15 has short irises and exposed links behind
  // a stepped shroud. Do not extend the outer fairings as on the -17.
  const shroud = phantom
    ? [
        [12.7, 0.58],
        [13.148, 0.543],
        [13.158, 0.552],
        [13.187, 0.551],
        [13.192, 0.542],
        [13.249, 0.54],
        [13.259, 0.526],
        [13.346, 0.521],
        [13.352, 0.524],
        [13.381, 0.522],
      ]
    : [
        [13.903, 0.299],
        [13.958, 0.293],
        [13.964, 0.295],
        [13.978, 0.294],
        [13.981, 0.289],
        [14.017, 0.284],
        [14.024, 0.288],
        [14.038, 0.286],
      ]
  for (let j = 1; j < shroud.length; j++) {
    const [x0, r0] = shroud[j - 1]
    const [x1, r1] = shroud[j]
    band(x0, x1, r0, r1, j === 1 || j === 5 ? casting : steel)
  }
  band(start, start, shroud.at(-1)![1], throat, dark)
  const bore = (x: number) => lerp(chamber, throat, smoothstep(x, holder, start))
  for (let i = 0; i < courses; i++) {
    const x0 = lerp(turbine, start, i / courses)
    const x1 = lerp(turbine, start, (i + 1) / courses)
    const r0 = bore(x0)
    const r1 = bore(x1)
    band(x0, x1, r0, r1 - 0.006 * scale, lining, true)
    band(x1, x1, r1 - 0.006 * scale, r1, seal, true)
    band(x1 - 0.013 * scale, x1, r1 - 0.007 * scale, r1 - 0.006 * scale, i % 3 ? seal : casting, true)
  }
  // Recessed turbine disc, swept last-stage vanes and tail cone.
  base.rod(point(turbine - 0.03, 0, 0), point(turbine, 0, 0), chamber, dark, chamber, 64)
  for (let i = 0; i < 40; i++) {
    const a = (i * tau) / 40
    base.mesh(
      grid(3, 2, (u, v) => [
        ...point(
          turbine + scale * (0.003 + 0.046 * v),
          chamber * (0.21 + 0.79 * u),
          a + 0.131 * u + 0.119 * v,
        ),
        u,
        v,
      ]),
      i % 4 ? seal : casting,
    )
  }
  band(turbine, turbine + 0.065 * scale, chamber * 0.34, chamber * 0.32, casting)
  band(turbine + 0.065 * scale, turbine + 0.311 * scale, chamber * 0.32, 0.018 * scale, seal)
  band(turbine + 0.311 * scale, turbine + 0.311 * scale, 0.018 * scale, 0, casting)
  // V-gutters face aft. The J85-GE-13 has a single combination
  // flameholder and pilot burner (NASA TM X-2726, p. 2 and Fig. 1).
  for (const [x, r, w] of phantom
    ? [
        [holder + 0.046, 0.148, 0.017],
        [holder, 0.245, 0.022],
        [holder + 0.038, 0.348, 0.017],
      ]
    : [[holder, 0.142, 0.022]]) {
    const lip = x + scale * 0.052
    for (const d of [-1, 1]) {
      band(x, lip, r, r + d * w, gutter, d < 0)
      band(lip, lip, r + d * w, r + d * (w - 0.004 * scale), steel, d < 0)
    }
    band(x, x + 0.029 * scale, r, r + 0.005 * scale, dark)
  }
  const supports = phantom ? 12 : 8
  for (let i = 0; i < supports; i++) {
    const a = (tau * (i + 0.5)) / supports
    const outer = point(holder + 0.044 * scale, chamber + 0.001, a)
    const root = point(holder + 0.018 * scale, phantom ? 0.244 : 0.142, a)
    base.rod(root, outer, 0.012 * scale, casting, 0.016 * scale, 8)
    if (phantom) base.rod(root, point(holder + 0.064, 0.145, a), 0.011, casting, 0.015, 8)
  }
  if (!phantom)
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16
      base.rod(point(holder - 0.068, chamber, a), point(holder - 0.068, 0.08, a), 0.004, casting, 0.003, 7)
      if (i % 4 === 0)
        base.rod(point(holder - 0.045, chamber, a), point(holder + 0.009, 0.142, a), 0.006, steel)
    }
  iris()
  const side = s > 0 ? 'Port' : 'Starboard'
  const engine = new T.Group()
  engine.name = side + ' ' + kind + ' tailpipe'
  const irisGroup = new T.Group()
  irisGroup.name = side + ' ' + kind + ' variable nozzle'
  parent.add(engine, irisGroup)
  assemble(engine, fixed, 1)
  assemble(irisGroup, moving, 1)
  variableNozzle(irisGroup, { start, end, y, z, cruise, military, afterburner })

  function iris() {
    // One narrower seal bridges every adjacent pair. The backing face
    // and both turned ends move together, so no static tube masks the
    // aperture at full opening or shows between the leaves when closed.
    const pitch = tau / leaves
    for (let i = 0; i < leaves; i++) {
      const a = i * pitch
      const r = (u: number) => lerp(throat, cruise, u)
      const depth = (u: number) => scale * lerp(0.052, 0.033, u)
      for (const overlap of [false, true]) {
        const theta = (v: number) => a + pitch * ((overlap ? 0.5 : 0) + (v - 0.5) * (overlap ? 0.53 : 0.73))
        const sectionAt = (u: number, v: number, t: number): P => {
          const x = lerp(start, end, u) - (overlap ? 0.008 * scale * u : 0)
          const bead = overlap ? 0 : scale * 0.004 * sin(Math.PI * v)
          const innerRadius = r(u) + (overlap ? 0 : 0.005 * scale)
          const outerRadius = r(u) + depth(u) - (overlap ? 0.009 * scale : 0) + bead
          return point(x, lerp(innerRadius, outerRadius, t), theta(v))
        }
        nozzle.mesh(
          grid(5, 6, (u, v) => [...sectionAt(u, v, 1), u, (i + v) / leaves], true),
          overlap ? leafSeal : burnt,
        )
        nozzle.mesh(
          grid(5, 6, (u, v) => [...sectionAt(u, v, 0), u, v]),
          overlap ? leafSeal : inner,
        )
        for (const v of [0, 1]) {
          nozzle.mesh(
            grid(5, 1, (u, t) => [...sectionAt(u, v, t), u, t], v === 0),
            overlap ? leafSeal : casting,
          )
        }
        nozzle.mesh(
          grid(2, 6, (t, v) => [...sectionAt(1, v, t), t, v]),
          overlap ? leafSeal : tip,
        )
      }
      const at = (u: number, d: number, h: number): P =>
        point(lerp(start, end, u), r(u) + depth(u) + h * scale, a + d * pitch)
      if (phantom) {
        // Tapered reinforcing links and their pinned feet on the short can.
        for (const d of [-1, 1]) {
          nozzle.rod(at(0.13, 0, 0.013), at(0.74, 0.21 * d, 0.002), 0.01, steel, 0.005, 7)
        }
        nozzle.rod(at(0.119, -0.133, 0.009), at(0.119, 0.133, 0.009), 0.013, casting, 0.013, 10)
      } else {
        nozzle.rod(at(0.063, 0, 0.006), at(0.856, 0, 0.003), 0.006, casting, 0.003, 8)
        nozzle.rod(at(0.088, -0.083, 0.006), at(0.088, 0.083, 0.006), 0.007, steel, 0.007, 10)
      }
      for (const d of [-1, 1])
        nozzle.rod(at(0.904, d * 0.22, 0), at(0.904, d * 0.22, 0.006), 0.006 * scale, steel, 0.006 * scale, 8)
    }
  }
}
