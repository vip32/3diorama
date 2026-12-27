import { sheet } from './paint'
import { luftwaffeFinish } from './luftwaffe'
import { footTraffic, runback } from './weathering'
import { black, cross, rlm65, rlm70, rlm71, white } from './bf110Paint'
import { stackSoot } from './bf110EnginePaint'
import {
  aileron,
  hinge,
  joint as wingJoint,
  lead,
  root,
  sheetHeight,
  sheetWidth,
  sheetX,
  slat,
  slot,
  spar,
  tip,
  trail,
  trimEnd,
  trimStart,
} from './bf110WingShape'

type Sheet = ReturnType<typeof sheet>
const local = (f: (z: number) => number) => (z: number) => f(z) - sheetX
const front = local(lead)
const aft = local(trail)
const pivot = local(hinge)
const slatLine = local(slot)
const beam = spar - sheetX
const range = (start: number, end: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => start + ((end - start) * i) / n)

// The two fuel cells in each centre panel have separate filler caps.
// Draw the yellow octane triangles at the actual filler locations.
function cap(p: Sheet, x: number, z: number, s: number) {
  const { c, disk, line, text, wear, random } = p
  disk('#191e18', x, z, 0.106)
  disk('#777763', x, z, 0.098)
  disk('#272d27', x, z, 0.079)
  disk('#454b3f', x, z, 0.069)
  line('#1f221e', x - 0.049, z + 0.018, x + 0.049, z - 0.018, 0.029)
  line('#948f77', x - 0.041, z + 0.015, x + 0.041, z - 0.015, 0.012)
  for (const a of range(0, Math.PI * 2, 8).slice(1))
    disk('#b9b6a4', x + 0.089 * Math.cos(a), z + 0.089 * Math.sin(a), 0.004)
  c.save()
  c.translate(x - 0.117, z + 0.053)
  c.rotate((s * Math.PI) / 2)
  p.path(white, 'M0 -.068 L.068 .048 H-.068 Z')
  p.path('#deb339', 'M0 -.057 L.058 .042 H-.058 Z')
  text('87', 0, 0.023, 0.039, black, 0.79)
  c.restore()
  for (let i = 0; i < 36; i++) {
    const a = 2 * Math.PI * random()
    const r = 0.077 + random() * 0.048
    wear(x + r * Math.sin(a), z + r * Math.cos(a), 0.28 + random() * 0.61)
  }
  runback(p, x + 0.075, z, 0.28, 0.044)
}

function service(p: Sheet, s: number) {
  const { line, disk, joint, rivets } = p
  for (const x of [0.753, 1.94]) {
    cap(p, x, 0.846, s)
    for (const z of [1.124, 1.693]) {
      const centre = x + 0.39
      disk('#171b19', centre, z, 0.072)
      disk('#555c4b', centre, z, 0.067)
      line('#2d3529', centre - 0.042, z, centre + 0.042, z, 0.011)
      for (const a of [-1, 1]) disk('#aba994', centre + a * 0.05, z, 0.006)
    }
  }
  for (const z of [0.585, 1.181, 1.87]) {
    for (const x of [0.515, 1.36, 1.548, 2.351]) {
      disk('#1e211c', x, z, 0.038)
      disk('#444a3c', x, z, 0.034)
      line('#969583', x - 0.025, z, x + 0.025, z, 0.007)
    }
  }
  // Narrow seam and rubbed strip along the cockpit, walked most often to port.
  joint(0.318, 0.513, 3.54, 0.513, 0.006)
  rivets(0.343, 0.53, 3.53, 0.53, 0.041)
  p.rect('#171a173a', 0.356, 0.417, 2.6, 0.096)
  footTraffic(p, s, 0.697, 0.596, 2.26, s > 0 ? 0.96 : 0.44)
  p.profile.bruises(0.79, 0.52, 1.94, 0.4, s > 0 ? 14 : 7)
}

// Dybvig, Bf 110 i Norge p.23 explicitly records the oversize crosses on
// top of M8+DH. The individual code underneath is inferred from I./ZG 76.
function markings(p: Sheet, s: number, upper: boolean) {
  if (upper) cross(p, 1.718, 5.372, 1.774)
  else {
    cross(p, 1.753, 4.708, 1.404)
    p.c.save()
    p.c.translate(1.67, 6.936)
    p.c.scale(-1, s)
    p.c.rotate(-Math.PI / 2)
    p.path(
      black,
      'M-.252 -.375 H.112 L.252 -.243 V.243 L.112 .375 H-.252 Z M-.145 -.273 V.273 H.073 L.145 .201 V-.201 L.073 -.273 Z',
    )
    p.c.restore()
  }
}

function controls(p: Sheet, s: number) {
  const { joint, line, rivets } = p
  for (const [a, b] of [
    [root, 1.861],
    [wingJoint, aileron],
    [aileron, tip],
  ]) {
    joint(pivot(a), a, pivot(b), b, 0.009)
    line('#141813d0', pivot(a), a, pivot(b), b, 0.004)
    rivets(pivot(a) - 0.023, a, pivot(b) - 0.023, b, 0.034, 0.0032)
    for (const z of [a, b]) joint(pivot(z), z, aft(z) + 0.014, z, 0.007)
    const ribs = range(a, b, a === aileron ? 12 : 8)
    p.profile.ribs(pivot, aft, ribs, a === aileron ? 0.83 : 0.44)
    for (const z of ribs.slice(1, -1)) {
      if (a === aileron) line('#ded8b61b', pivot(z) + 0.042, z, aft(z) - 0.037, z, 0.021)
      else rivets(pivot(z) + 0.03, z, aft(z) - 0.033, z, 0.033, 0.0032)
    }
  }
  const tab = (z: number) => aft(z) - 0.087
  joint(tab(trimStart), trimStart, tab(trimEnd), trimEnd, 0.007)
  for (const z of [trimStart, trimEnd]) joint(tab(z), z, aft(z), z, 0.006)
  p.c.save()
  p.c.translate(tab(7.46) + 0.05, 7.46)
  p.c.rotate((s * Math.PI) / 2 - 0.172 * s)
  p.text('Nicht anfassen', 0, 0.014, 0.036, '#922f21', 1.08)
  p.c.restore()
  joint(slatLine(slat), slat, slatLine(tip), tip, 0.006)
  joint(front(slat), slat, slatLine(slat), slat)
  rivets(slatLine(slat) - 0.024, slat, slatLine(tip) - 0.024, tip, 0.04)
}

export function wingSkin(s: number, upper: boolean) {
  const p = sheet(sheetWidth, sheetHeight, 294, 11046 + 2 * s + (upper ? 1 : 0))
  const { path, rect, wear, random, joint, rivets, panel, stain } = p
  rect(upper ? rlm71 : rlm65, 0, 0, sheetWidth, sheetHeight)
  if (upper) {
    // Unequal RLM 70 splinters over the outer panels. Keep the centre
    // of each nacelle inside its dark patch through the wing joint.
    if (s > 0) {
      path(rlm70, 'M0 0 H1.87 L.68 4.04 2.98 2.36 3.85 1.65 V.17 L2.21 .59 2.35 0Z')
      path(rlm70, 'M0 5.37 L3.7 6.61 2.7 8.3 H0 Z')
    } else {
      path(rlm70, 'M0 0 H2.34 L.94 3.94 0 3.11Z')
      path(rlm70, 'M0 5.34 L3.85 5.01 3.85 7.849 1.31 6.59 1.035 8.3 H0Z')
    }
    path(rlm70, 'M.12 1.92 L1.56 1.754 2.89 2.08 3.134 2.623 1.325 2.917 .223 2.694 Z')
  }
  markings(p, s, upper)
  const ribs = [
    ...range(0.523, wingJoint, 8),
    ...range(wingJoint, aileron, 6).slice(1),
    ...range(aileron, tip, 12).slice(1),
  ]
  p.profile.ribs(front, () => beam, ribs, 0.44)
  p.profile.ribs(() => beam, pivot, ribs, 0.67)
  p.profile.knocks(front, 0.534, 7.85, 19)
  for (const [i, z] of ribs.entries()) {
    if (i === ribs.length - 1) break
    if (i % 3 === 0) rect(i % 2 ? '#f7ecd208' : '#1719140b', 0, z, sheetWidth, ribs[i + 1] - z)
    const from = z > slat ? slatLine(z) : front(z) + 0.025
    if (i % 3 === 2) joint(from, z, pivot(z), z, 0.0028)
    else rivets(from, z, pivot(z) - 0.02, z, 0.039, 0.003)
  }
  for (const z of [root, wingJoint, tip]) {
    joint(front(z), z, aft(z), z, 0.006)
    rivets(front(z) + 0.014, z - 0.016, aft(z) - 0.018, z - 0.016, 0.028)
  }
  joint(beam, 0.447, beam, tip, 0.0035)
  rivets(beam + 0.017, 0.441, beam + 0.017, tip, 0.034)
  rivets(front(root) + 0.107, root, front(tip) + 0.107, tip, 0.035, 0.003)
  controls(p, s)
  for (let i = 0; i < 245; i++) {
    const z = 0.56 + random() * 7.43
    wear(front(z) + 0.063 * random() ** 2, z, 0.2 + random() * 0.62)
    stain(front(z), z, 0.078, 0.05, '#e1ddc410')
  }
  if (upper) service(p, s)
  else {
    for (const z of [1.02, 1.64]) {
      panel(0.867, z - 0.194, 1.49, 0.394, 0.033)
      rivets(0.892, z - 0.026, 2.331, z - 0.026, 0.033)
      runback(p, 2.274, z, 0.404, 0.048)
    }
    for (const x of [1.173, 1.524]) {
      p.disk('#292e32', x, 3.466, 0.076)
      p.disk('#a5bcb9', x, 3.466, 0.071)
      p.line('#5e6b68', x - 0.049, 3.466, x + 0.049, 3.466, 0.008)
    }
    for (const z of [2.91, 3.36, 3.757]) runback(p, 2.472, z, 0.41, 0.057)
    panel(1.485, 7.431, 0.157, 0.171, 0.037)
  }
  stackSoot(p, upper)
  return luftwaffeFinish(p, 0.55)
}
