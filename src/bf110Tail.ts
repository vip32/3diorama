import * as T from 'three'
import { grid, paint, section, workshop } from './geometry'
import { sheet } from './paint'
import { luftwaffeFinish } from './luftwaffe'
import { rlm65, rlm70, rlm71, tailMark, white } from './bf110Paint'
import {
  envelope,
  fair,
  tailHeight,
  tailHinge,
  tailLead,
  tailSpan,
  tailTrail,
  tailWidth,
  tailX,
} from './bf110WingShape'

// Fin: ordinate, leading edge and trailing edge of the C's short tail.
// Stations follow the profile in the Bf 110 C stencilling drawing.
const outline = [
  [0.125, 11.253, 11.254],
  [0.127, 10.994, 11.551],
  [0.135, 10.878, 11.666],
  [0.165, 10.795, 11.786],
  [0.237, 10.717, 11.887],
  [0.341, 10.674, 11.944],
  [0.486, 10.658, 11.972],
  [0.629, 10.663, 11.98],
  [0.861, 10.698, 11.96],
  [1.121, 10.768, 11.903],
  [1.315, 10.847, 11.842],
  [1.44, 10.936, 11.754],
  [1.509, 10.998, 11.666],
  [1.534, 11.048, 11.61],
  [1.556, 11.115, 11.529],
  [1.578, 11.221, 11.426],
  [1.584, 11.317, 11.318],
]
const finX = 10.585
const finTop = 1.65
const rudder = 11.484
const horn = 1.357
const post = (y: number) => (y < horn ? rudder : rudder - (y - horn) * 1.62)
const ribs = [0.157, 0.239, 0.358, 0.481, 0.612, 0.739, 0.871, 0.997, 1.121, 1.236, 1.351, 1.458, 1.518]

function finPaint(side: number, outside: boolean) {
  const p = sheet(1.47, 1.6, 564, 11053 + (outside ? 4 : 0) + side)
  const { joint, rect, path, line, rivets, text } = p
  rect(rlm71, 0, 0, 1.47, 1.6)
  path(rlm70, 'M0 0 H.54 L1.13 .531 .799 1.531 H0 Z')
  path(rlm70, 'M1.179 0 H1.47 V.933 L1.033 .465 Z')
  if (outside) {
    tailMark(p, 0.489, 1.083, 0.643, 0, side < 0)
    // Lent's five white bars above the port marking, Dybvig p.4.
    if (side > 0) for (let i = 0; i < 5; i++) rect(white, 0.454 + 0.056 * i, 0.385, 0.024, 0.104)
  }
  const front = (v: number) => section(outline, finTop - v)[0] - finX
  const rear = (v: number) => section(outline, finTop - v)[1] - finX
  const edge = (v: number) => post(finTop - v) - finX
  const breaks = ribs.map((y) => finTop - y).reverse()
  p.profile.ribs(front, edge, breaks, 0.4)
  p.profile.ribs(edge, rear, breaks, 0.92)
  for (const z of breaks) {
    rivets(front(z) + 0.014, z, edge(z) - 0.021, z, 0.031, 0.0032)
    line('#d3c8a624', edge(z) + 0.017, z, rear(z) - 0.013, z, 0.011)
  }
  const h = rudder - finX
  joint(h, 0.291, h, 1.529, 0.01)
  joint(h, 0.294, front(0.294), 0.294, 0.005)
  joint(h, 0.294, edge(0.072), 0.072, 0.009)
  rivets(h - 0.018, 0.31, h - 0.018, 1.508, 0.031)
  for (const y of [0.34, 0.685, 1.11, 1.323]) {
    const v = finTop - y
    line('#24251d', h - 0.025, v, h + 0.006, v, 0.019)
    line('#a1a48e', h - 0.015, v - 0.005, h + 0.005, v - 0.005, 0.005)
  }
  const tab = 11.834 - finX
  joint(tab, 0.67, tab, 1.103, 0.006)
  for (const z of [0.67, 1.103]) joint(tab, z, rear(z), z, 0.006)
  p.c.save()
  p.c.translate(tab + 0.055, 0.881)
  p.c.rotate(Math.PI / 2)
  text('Nicht anfassen', 0, 0.009, 0.031, '#ad4835', 1, side < 0)
  p.c.restore()
  p.panel(h - 0.132, 0.707, 0.119, 0.052, 0.009)
  for (let i = 0; i < 57; i++) {
    const v = 0.163 + 1.285 * p.random()
    p.wear(front(v) + p.random() ** 2 * 0.052, v, 0.45)
  }
  return luftwaffeFinish(p, 0.53)
}

function fin(root: T.Group, s: number) {
  const { mesh, rod, oval } = workshop(root)
  const length = outline[outline.length - 1][0] - outline[0][0]
  for (const face of [-1, 1]) {
    const side = s * face
    mesh(
      grid(
        52,
        86,
        (u, v) => {
          const y = outline[0][0] + length * fair(v)
          const [x0, x1] = section(outline, y)
          const t = fair(u)
          const x = x0 + (x1 - x0) * t
          const groove = Math.max(0, 1 - Math.abs(x - post(y)) / 0.024)
          const w = (x1 - x0) * envelope(t) * (0.106 - 0.012 * groove)
          return [x, y, s * tailSpan + side * w, (x - finX) / 1.47, (finTop - y) / 1.6]
        },
        side < 0,
      ),
      finPaint(side, face > 0),
    ).name = 'Fin and balanced rudder'
  }
  const alloy = paint('#707060', 0.46, 0.63)
  rod([11.076, 1.51, s * tailSpan], [11.043, 1.532, s * tailSpan], 0.012, alloy, 0.007).name = 'Aerial anchor'
  oval([11.043, 1.532, s * tailSpan], [0.01, 0.008, 0.009], alloy)
  // Rudder tab linkage and its small fairing at the front end.
  const metal = paint(rlm70, 0.53, 0.27)
  for (const face of [1, -1]) {
    const z = (w: number) => s * (tailSpan + face * w)
    rod([11.578, 0.763, z(0.05)], [11.891, 0.763, z(0.04)], 0.011, metal, 0.008)
    rod([11.848, 0.763, z(0.043)], [11.885, 0.763, z(0.009)], 0.008, alloy)
    oval([11.581, 0.763, z(0.044)], [0.056, 0.017, 0.025], metal)
  }
}

function tailPaint(upper: boolean) {
  const p = sheet(tailWidth, 2 * tailSpan, 398, upper ? 1610 : 1611)
  const { line, joint, rivets, rect, path } = p
  rect(upper ? rlm71 : rlm65, 0, 0, tailWidth, 2 * tailSpan)
  if (upper) {
    path(rlm70, 'M0 0 H1.66 V.432 L.082 .878 Z')
    path(rlm70, 'M0 1.621 L1.381 2.622 0 3.339 Z')
    path(rlm70, 'M0 3.822 L1.66 3.38 V4.47 H0 Z')
  }
  const edge = tailHinge - tailX
  for (const s of [-1, 1]) {
    const at = (z: number) => tailSpan + s * z
    const front = (v: number) => tailLead(Math.abs(v - tailSpan)) - tailX
    const end = (v: number) => tailTrail(Math.abs(v - tailSpan)) - tailX
    const bays = Array.from({ length: 11 }, (_, i) => at(0.161 + i * 0.204)).sort((a, b) => a - b)
    p.profile.ribs(front, () => edge, bays, 0.42)
    p.profile.ribs(() => edge, end, bays, 0.87)
    for (const v of bays) {
      rivets(front(v) + 0.02, v, edge - 0.021, v, 0.032, 0.0032)
      line('#cecbb923', edge + 0.029, v, end(v) - 0.018, v, 0.016)
    }
    joint(edge, at(0.148), edge, at(tailSpan), 0.01)
    joint(edge, at(0.163), end(at(0.163)), at(0.163), 0.008)
    rivets(edge - 0.022, at(0.155), edge - 0.022, at(2.17), 0.03)
    for (const z of [0.361, 1.116, 1.738, 2.127])
      line('#1a1b1a', edge, at(z - 0.038), edge, at(z + 0.038), 0.015)
    const tab = (v: number) => end(v) - 0.119
    const start = at(0.389),
      stop = at(1.074)
    joint(tab(start), start, tab(stop), stop, 0.007)
    for (const v of [start, stop]) joint(tab(v), v, end(v), v, 0.006)
    p.c.save()
    p.c.translate(tab(at(0.724)) + 0.067, at(0.724))
    p.c.rotate(((upper ? 1 : -1) * s * Math.PI) / 2)
    p.text('Nicht anfassen', 0, 0.014, 0.032, '#a13d2e', 1, s < 0)
    p.c.restore()
  }
  return luftwaffeFinish(p, 0.54)
}

export function empennage(root: T.Group) {
  const { mesh, oval, rod } = workshop(root)
  const cover = paint(rlm71, 0.51, 0.28)
  const steel = paint('#575953', 0.51, 0.64)
  for (const face of [1, -1]) {
    const material = tailPaint(face > 0)
    for (const s of [-1, 1]) {
      mesh(
        grid(
          56,
          56,
          (u, v) => {
            // Leave the short tail fairing visible between the two elevators.
            const inner = 0.142 * Math.max(0, Math.min(1, (u - 0.565) / 0.038))
            const z = inner + (tailSpan - inner) * v
            const x = tailLead(z) + (tailTrail(z) - tailLead(z)) * fair(u)
            const thickness = tailHeight(x, z, face) - 0.69
            const bevel = 1 - (inner / 0.142) * Math.max(0, 1 - 56 * v)
            const y =
              0.69 + bevel * (thickness - face * 0.006 * Math.max(0, 1 - Math.abs(x - tailHinge) / 0.033))
            return [x, y, s * z, (x - tailX) / tailWidth, (tailSpan + s * z) / (2 * tailSpan)]
          },
          face * s > 0,
        ),
        material,
      ).name = 'Tailplane and elevator'
    }
  }
  for (const s of [1, -1]) {
    fin(root, s)
    const z = 0.772
    const h = tailHeight(tailHinge, z, 1)
    oval([tailHinge - 0.049, h, s * z], [0.124, 0.033, 0.036], cover)
    rod([tailHinge, h + 0.025, s * z], [11.817, 0.764, s * z], 0.007, steel)
    rod([11.817, 0.764, s * z], [11.819, 0.701, s * z], 0.008, steel)
  }
}
