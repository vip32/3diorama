import { sheet } from './paint'
import { gray, od, starBars } from './p38Paint'
import {
  aileron,
  boomJoint,
  flap,
  hinge,
  lead,
  spar,
  span,
  tabEnd,
  tabStart,
  tailCap,
  tailChord,
  tailHinge,
  tailLeading,
  tailSpan,
  tailTab,
  tailTrim,
  tailWidth,
  tipJoint,
  trail,
  trim,
} from './p38WingShape'
import { footTraffic, runback } from './weathering'

type Sheet = ReturnType<typeof sheet>
const range = (start: number, end: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => start + ((end - start) * i) / count)
const local = (station: (z: number) => number) => (z: number) => station(z) - 2.8
const nose = local(lead),
  aft = local(trail),
  fowler = local(flap),
  pivot = local(hinge),
  beam = spar - 2.8

function base(p: Sheet, upper: boolean, w: number, h: number) {
  p.rect(upper ? od : gray, 0, 0, w, h)
  const { random, stain } = p
  for (let i = 0; i < Math.round(w * h * 6); i++) {
    stain(
      random() * w,
      random() * h,
      0.07 + 0.38 * random(),
      0.05 + 0.31 * random(),
      random() > 0.44 ? '#bcb68d12' : '#473f3617',
    )
  }
}

// Flush filler under a red service ring with the latch and fasteners
// on the cover itself. Oil and boot marks collect around these rings.
function filler(p: Sheet, s: number, x: number, z: number) {
  const { disk, line, wear, random, text } = p
  disk('#271f1a', x, z, 0.098)
  disk('#ad332a', x, z, 0.092)
  disk('#211f1a', x, z, 0.072)
  disk('#66634c', x, z, 0.064)
  disk('#302c26', x, z, 0.039)
  line('#c4bca1', x - 0.007, z - 0.038, x + 0.007, z + 0.038, 0.013)
  for (const a of range(0, 2 * Math.PI, 8).slice(1))
    disk('#d5c1a8', x + 0.055 * Math.cos(a), z + 0.055 * Math.sin(a), 0.004)
  text('FUEL', x, z + 0.134, 0.023, '#ebd795', 0.85, s < 0)
  for (let j = 0; j < 20; j++) {
    const a = 2 * Math.PI * random()
    const r = 0.075 + 0.038 * random()
    wear(x + r * Math.cos(a), z + r * Math.sin(a), 0.7)
  }
  runback(p, x + 0.074, z, 0.207, 0.035)
}

function hinged(p: Sheet, a: number, b: number, edge: (z: number) => number, count: number) {
  const { joint, line, rivets } = p
  const x = edge(a),
    u = edge(b)
  joint(x, a, u, b, 0.009)
  line('#1b1b19a4', x, a, u, b, 0.004)
  rivets(x + 0.017, a, u + 0.017, b, 0.035, 0.0038)
  for (const z of [a, b]) joint(edge(z), z, aft(z) + 0.01, z, 0.007)
  const ribs = range(a, b, count)
  p.profile.ribs(edge, aft, ribs, 0.76)
  for (const z of ribs.slice(1, -1)) rivets(edge(z) + 0.022, z, aft(z) - 0.02, z, 0.036, 0.003)
  for (const z of range(a + 0.091, b - 0.091, count - 1)) {
    line('#242321a5', edge(z) - 0.003, z - 0.028, edge(z) + 0.005, z + 0.028, 0.013)
    line('#bcb7a45e', edge(z) - 0.005, z - 0.028, edge(z) + 0.003, z + 0.028, 0.004)
  }
}

// X measured aft of station 2.8 metres, y spanwise towards either tip.
export function flyingSurface(s: number, upper: boolean) {
  const p = sheet(3.3, 8, 296, 3810 + s + (upper ? 0 : 4))
  const { joint, rivets, panel, text, wear, random, stain, line } = p
  base(p, upper, 3.3, 8)
  const ribs = [
    ...range(0.39, boomJoint, 9),
    ...range(boomJoint, aileron, 6).slice(1),
    ...range(aileron, tipJoint, 10).slice(1),
  ]
  const main = () => beam
  p.profile.ribs(nose, main, ribs, 0.39)
  p.profile.ribs(main, fowler, ribs.slice(0, 16), 0.68)
  p.profile.ribs(main, pivot, ribs.slice(15), 0.71)
  p.profile.knocks(nose, 0.57, 7.3, 17)

  // Slightly different oxidation on individual sheets. Rivets and the
  // spar lap follow the very same bays as the relief above.
  for (const [i, z] of ribs.entries()) {
    if (i === ribs.length - 1) break
    const zz = ribs[i + 1]
    if (i % 3 === 0) p.rect(i % 2 ? '#e1d7ad09' : '#12181009', 0, z, 3.3, zz - z)
    const stop = z < aileron ? fowler(z) : pivot(z)
    if (i % 3 === 1) joint(nose(z) + 0.015, z, stop, z, 0.0028)
    else rivets(nose(z) + 0.04, z, stop - 0.018, z, 0.044, 0.0031)
  }
  joint(beam, 0.38, beam, tipJoint)
  rivets(beam + 0.016, 0.4, beam + 0.016, tipJoint, 0.036)
  rivets(nose(0.48) + 0.15, 0.48, nose(tipJoint) + 0.15, tipJoint, 0.038, 0.0032)
  for (const z of [boomJoint, tipJoint]) {
    joint(nose(z), z, aft(z), z, 0.007)
    rivets(nose(z) + 0.02, z + 0.017, aft(z) - 0.02, z + 0.017, 0.026)
  }
  for (const z of range(0.53, span - 0.09, 93)) {
    const x = nose(z)
    for (let k = 0; k < 4; k++) wear(x + 0.054 * random() ** 2, z + 0.028 * random(), 0.37 + random() * 0.48)
    stain(x, z, 0.145, 0.07, '#d7c4981c')
  }

  // The aft portion of each Fowler flap slips behind the upper skin.
  // Its lower seam shows the full chord including the hidden front lip.
  const gate = upper ? (z: number) => fowler(z) + 0.124 : fowler
  hinged(p, 0.216, 1.9, gate, 7)
  hinged(p, 2.964, aileron - 0.01, gate, 7)
  hinged(p, aileron + 0.005, tipJoint, pivot, 11)
  const trimLine = local(trim)
  joint(trimLine(tabStart), tabStart, trimLine(tabEnd), tabEnd, 0.007)
  for (const z of [tabStart, tabEnd]) joint(trimLine(z), z, aft(z), z, 0.006)
  rivets(trimLine(tabStart) + 0.017, tabStart, trimLine(tabEnd) + 0.017, tabEnd, 0.029, 0.0034)
  panel(pivot(4.79) - 0.187, 4.646, 0.145, 0.257)
  if (upper) {
    p.profile.bruises(0.69, 0.49, 1.64, 0.53, s > 0 ? 14 : 7)
    // Non-slip walk by the pod, tank covers and three filler positions
    // per side, including the early J's wing leading-edge tank.
    p.path('#24231c42', 'M.32 .42 L1.6 .37 2.3 .25 2.24 .55 .45 .72Z')
    line('#342f2592', 0.45, 0.723, 2.24, 0.55, 0.013)
    footTraffic(p, s, 0.55, 0.55, 1.68, s > 0 ? 0.98 : 0.63)
    panel(1.95, 1.07, 0.24, 0.32, 0.035)
    panel(0.81, 3.05, 0.23, 0.305, 0.038)
    filler(p, s, 1.115, 0.974)
    filler(p, s, 1.693, 0.661)
    text('NO STEP', 0.726, 0.873, 0.036, '#e1ce94', 0.92, s < 0)
    text('NO STEP', gate(1.273) + 0.18, 1.273, 0.031, '#d8c895', 0.92, s < 0)
    text('NO STEP', gate(3.634) + 0.145, 3.634, 0.026, '#d8c895', 0.92, s < 0)
    for (const z of [1.971, 2.882]) {
      footTraffic(p, s, 0.639, z, 1.89, 0.25)
      runback(p, 1.209, z, 0.72, 0.089)
    }
  } else {
    panel(1.793, 1.07, 0.196, 0.35)
    panel(1.505, 3.79, 0.176, 0.289)
    panel(1.441, 4.704, 0.151, 0.271)
    panel(1.439, 5.61, 0.218, 0.23)
    panel(1.828, 5.73, 0.087, 0.136)
    for (const z of [1.194, 1.35, 1.962, 2.92, 3.118]) runback(p, 0.979 + 0.627 * random(), z, 0.961, 0.065)
  }
  // Insignia on the upper port and lower starboard wings only. Keep the
  // upper star point forward, the bar parallel to the main beam.
  const insigniaSide = upper ? 1 : -1
  if (s === insigniaSide) {
    starBars(p, 1.323, 6.478, 0.382, -Math.PI / 2)
    rivets(beam, 5.614, beam, 7.353, 0.035, 0.003)
    line('#17191843', beam - 0.013, 5.607, beam - 0.013, 7.33, 0.0035)
    for (let k = 0; k < 37; k++) wear(1.12 + 0.396 * random(), 5.76 + 1.415 * random(), 0.37)
  }
  if (upper) filler(p, s, 1.095, 6.014)
  return p.finish(0.52)
}

// One full-width sheet across both booms so the central elevator and
// trim tab have no extra joint on the aircraft centreline.
export function tailplane(upper: boolean) {
  const p = sheet(tailChord, tailSpan * 2, 348, upper ? 3846 : 3845)
  const centre = tailSpan
  const edge = tailHinge - tailLeading
  const tab = tailTrim - tailLeading
  const { joint, rivets, line, wear, random } = p
  base(p, upper, tailChord, tailSpan * 2)
  const ribs = range(centre - 2.242, centre + 2.242, 18)
  p.profile.ribs(
    () => 0,
    () => edge,
    ribs,
    0.54,
  )
  p.profile.ribs(
    () => edge,
    () => tailChord,
    ribs,
    0.72,
  )
  joint(edge, centre - 2.267, edge, centre + 2.267, 0.009)
  rivets(edge + 0.018, centre - 2.241, edge + 0.018, centre + 2.241, 0.032)
  joint(tab, centre - tailTab, tab, centre + tailTab, 0.008)
  rivets(tab + 0.02, centre - tailTab, tab + 0.02, centre + tailTab, 0.031)
  for (const z of ribs) rivets(0.035, z, tailChord - 0.027, z, 0.036, 0.0032)
  for (const sign of [-1, 1]) {
    const y = (z: number) => centre + z * sign
    joint(tab, y(tailTab), tailChord, y(tailTab), 0.006)
    joint(edge, y(2.267), tailChord, y(2.364), 0.007)
    joint(0, y(tailCap), tailChord, y(tailCap), 0.004)
    rivets(0.016, y(tailCap + 0.018), tailChord - 0.016, y(tailCap + 0.018), 0.028)
    line('#17181592', edge, y(1.3), edge, y(1.46), 0.014)
    for (const z of range(0.04, tailSpan - 0.03, 76))
      wear((tailChord - tailWidth(z)) / 2 + random() * 0.064, y(z), 0.47)
    p.stain(0.37, y(2.429), 0.5, 0.17, '#372e251f')
  }
  if (!upper) {
    // Underside access covers ahead of the balance and along the
    // control runs. Only the port side carries the two aft covers.
    p.panel(0.408, centre - 0.067, 0.154, 0.134)
    for (const [x, z] of [
      [0.227, -0.406],
      [0.227, 0.406],
      [0.529, 0.673],
      [0.529, 1.203],
    ]) {
      p.panel(x - 0.044, centre + z - 0.14, 0.088, 0.28)
      for (const side of [-1, 1]) {
        const row = x + side * 0.027
        rivets(row, centre + z - 0.083, row, centre + z + 0.083, 0.041, 0.005)
      }
    }
    p.disk('#ab3528', 0.098, centre + 0.112, 0.031)
    p.disk(gray, 0.098, centre + 0.112, 0.018)
  }
  return p.finish(0.46)
}
