import { sheet } from './paint'
import { luftwaffeFinish } from './luftwaffe'
import { deposit, runback } from './weathering'
import { rlm70, rlm71, rlm65, white, black } from './bf110Paint'
import {
  crownV,
  keelV,
  sideV,
  sheetDepth,
  sheetLength,
  doorFront,
  doorBack,
  doorV,
  hull,
  shaft,
} from './bf110EngineShape'
import { height, sheetX } from './bf110WingShape'

type Sheet = ReturnType<typeof sheet>
type Trail = [number, number, number, number][]
const rad = Math.PI * 2

// Each outer bank rises over the wing to clear the radiator, each inner
// one discharges underneath. Keep the two sheets in the same x coordinates
// through the intersection, with the heaviest deposit at the exhaust lip.
function trace(p: Sheet, outer: boolean, wing: boolean) {
  const sign = outer ? 1 : -1
  const trail: Trail = []
  for (const [x, h, width, opacity, drift] of [
    [1.71, -0.126, 0.051, 0, 0],
    [1.97, outer ? -0.024 : -0.18, 0.143, 0.43, 0],
    [2.28, outer ? 0.002 : -0.219, 0.171, 0.54, 0],
    [2.58, outer ? 0.065 : -0.237, 0.214, 0.63, 0],
    [2.85, outer ? 0.105 : -0.209, 0.227, 0.73, 0.009],
    [3.06, 0, 0.276, 0.62, 0.035],
    [3.32, 0, 0.309, 0.493, 0.073],
    [3.81, 0, 0.306, 0.345, 0.136],
    [4.24, 0, 0.314, 0.217, 0.153],
    [4.92, 0, 0.302, 0.091, 0.18],
    [5.46, 0, 0.284, 0, 0.181],
  ]) {
    const z = shaft + sign * 0.467
    const base = sideV(x, x < 3 ? h : height(x, z, sign))
    const y = wing ? z + sign * drift : base - sign * drift
    trail.push([x, y, width, opacity * (outer ? 0.97 : 0.81)])
  }
  const offset = wing ? sheetX : 0
  deposit(p, sign, trail, { offset, colour: [30, 26, 22] })
  deposit(
    p,
    sign,
    trail.map(([x, v, w, a]) => [x, v, w * 0.44, a * 0.51]),
    {
      offset,
      colour: [78, 64, 51],
    },
  )
}

export function stackSoot(p: Sheet, upper: boolean) {
  trace(p, upper, true)
}

// Small inspection dial bezels face the cockpit. The markings on the
// outer panels are service stencils in a similar triangular grouping.
function inspection(p: Sheet, outer: boolean) {
  const { disk, line } = p
  for (const [i, [x, y]] of [
    [2.207, 0.188],
    [2.148, 0.084],
    [2.263, 0.084],
  ].entries()) {
    const v = sideV(x, y)
    if (outer) {
      disk('#242923', x, v, 0.035)
      disk('#a29d82', x, v, 0.031)
      disk('#272d24', x, v, 0.028)
      line('#bebaa0', x - 0.014, v, x + 0.014, v, 0.004)
      continue
    }
    disk('#171911', x, v, 0.049)
    disk('#999788', x, v, 0.044)
    disk('#242627', x, v, 0.04)
    // VDM blade pitch is an unnumbered clock. The two oil
    // instruments below it have open scales and single pointers.
    const count = [12, 21, 13][i]
    for (let k = 0; k < count; k++) {
      const t = i === 0 ? (rad * k) / 12 : (k / (count - 1) - 0.5) * (i === 1 ? 4.65 : 3.98)
      const mark = k % (i === 1 ? 4 : 3) ? 0.03 : 0.025
      line(
        white,
        x + Math.sin(t) * mark,
        v - Math.cos(t) * mark,
        x + Math.sin(t) * 0.034,
        v - Math.cos(t) * 0.034,
        0.002,
      )
    }
    if (i === 0) {
      line(white, x, v, x - 0.012, v - 0.014, 0.005)
      line(white, x, v, x + 0.026, v - 0.013, 0.003)
    } else {
      line(white, x, v, x + (i === 1 ? -0.013 : 0.01), v - 0.025, 0.003)
      if (i === 1) {
        disk(white, x, v + 0.016, 0.006)
        line(white, x, v + 0.008, x, v + 0.014, 0.005)
      } else {
        line(white, x, v + 0.009, x, v + 0.021, 0.003)
        disk(white, x, v + 0.021, 0.004)
      }
    }
    disk('#9c9780', x, v, 0.005)
    p.metal.fillStyle = '#803c13'
    p.metal.beginPath()
    p.metal.arc(x, v, 0.04, 0, rad)
    p.metal.fill()
  }
}

export function enginePaint(outer: boolean) {
  const p = sheet(sheetLength, sheetDepth, 423, outer ? 6011 : 6012)
  const { rect, path, line, panel, joint, rivets, random, disk, stain, wear } = p
  rect(rlm65, 0, 0, sheetLength, sheetDepth)
  rect(rlm70, 0, 0, sheetLength, 1.073)
  path(rlm71, 'M1.403 0 H3.3 L2.812 .319 L2.745 .531 L2.508 1.073 H1.672 L1.815 .636Z')
  for (let i = 0; i < 128; i++) {
    const x = 1.393 + random() * 3.78
    stain(
      x,
      random() * sheetDepth,
      0.115 + random() * 0.22,
      0.068 + random() * 0.195,
      i % 2 ? '#24221a0e' : '#dfd0a611',
    )
  }
  for (const x of [1.683, 2.557, 3.414, 3.841, 4.913]) {
    const a = crownV(x)
    const b = x > 3.32 && x < 4.88 ? 1.53 : keelV(x)
    joint(x, a - 0.01, x, b + 0.01, x === 2.557 ? 0.008 : 0.005)
    if (x < 3.7) rivets(x + 0.014, a, x + 0.014, b, 0.109, 0.007)
  }
  joint(1.379, 1.036, 2.911, 1.036)
  // Access hatch and paired openings just aft of the spinner.
  path('#d2d7cd', 'M1.415 1.011 V.933 Q1.459 .862 1.509 .933 V1.011Z')
  path(rlm70, 'M1.421 1.005 V.936 Q1.46 .876 1.503 .936 V1.005Z')
  disk('#1f241d', 1.459, 0.943, 0.008)
  rivets(1.543, 1.021, 1.676, 1.021, 0.045, 0.003)
  path('#525e5d', 'M1.448 1.107 Q1.473 1.058 1.545 1.062 V1.177 Q1.474 1.165 1.448 1.107Z')
  path('#283132', 'M1.49 1.106 L1.544 1.062 V1.177Z')
  runback(p, 1.547, 1.124, 0.135, 0.026)
  joint(2.561, 0.789, 3.376, 0.517)
  joint(1.593, 1.06, 1.593, 1.246, 0.005)
  joint(1.593, 1.246, 3.074, 1.326, 0.006)
  joint(3.094, 1.168, doorFront, 1.556)
  for (const x of [1.772, 2.441, 2.572, 2.948]) {
    const v = 1.252 + (0.081 * (x - 1.6)) / 1.44
    rect('#383e37', x - 0.018, v - 0.012, 0.036, 0.091)
    rect('#82877a', x - 0.01, v, 0.02, 0.074)
    line('#c1cbc4', x - 0.019, v + 0.024, x + 0.019, v + 0.024, 0.006)
    runback(p, x + 0.02, v + 0.043, 0.31 + random() * 0.185, 0.025)
  }
  // Paint wear below the quick-release fasteners along the lower cowling.
  for (const x of [1.777, 2.441, 2.572, 2.948])
    for (let i = 0; i < 11; i++)
      wear(x - 0.037 + 0.074 * random(), 1.258 + (0.081 * (x - 1.6)) / 1.44 + random() * 0.111, 0.61)
  for (const x of [3.037, 3.164]) rivets(x, crownV(x) + 0.048, x, crownV(x) + 0.055, 0.08, 0.008)
  panel(3.31, 1.292, 0.091, 0.142, 0.04)
  disk(black, 3.355, 1.39, 0.009)
  // Lower removable cowl and split main landing gear doors.
  let last: number[] | undefined
  for (let i = 0; i <= 28; i++) {
    const x = doorFront + ((doorBack - doorFront) * i) / 28
    const v = hull(x, doorV(x), 1)[1]
    const b = keelV(x)
    if (last) {
      line('#202826cc', last[0], last[1], x, v, 0.011)
      rivets(last[0], last[1] + 0.021, x, v + 0.021, 0.04)
      line('#202826cc', last[0], last[2], x, b, 0.012)
      rivets(last[0], last[2] - 0.016, x, b - 0.016, 0.042)
    } else joint(x, v, x, b, 0.009)
    last = [x, v, b]
  }
  for (const x of [1.424, 2.006, 2.59, 3.893, 4.616]) {
    const v = sideV(x, -0.281)
    runback(p, x, v, 0.261 + random() * 0.32, 0.018)
  }
  inspection(p, outer)
  trace(p, outer, false)
  const m = luftwaffeFinish(p, 0.565)
  m.name = outer ? 'Outboard DB 601 A cowling' : 'Inboard DB 601 A cowling'
  return m
}

// The circular oil filler and its lubricant triangle straddle the two
// halves of the cowling, so the cover has a single developed patch.
export function oilCover() {
  const p = sheet(0.397, 0.485, 812, 6018)
  const { disk, rect, line, path, panel, wear, random } = p
  rect(rlm70, 0, 0, 0.397, 0.485)
  panel(0.009, 0.009, 0.379, 0.467, 0.046)
  disk('#252923', 0.1985, 0.2425, 0.119)
  disk('#918878', 0.1985, 0.2425, 0.111)
  disk(rlm70, 0.1985, 0.2425, 0.103)
  path('#e2ddc7', 'M.121 .243 L.24 .168 L.24 .318Z')
  path('#d39e3b', 'M.132 .243 L.235 .178 L.235 .308Z')
  for (const z of [0.09, 0.394]) {
    for (let i = 0; i < 3; i++) line('#dad8cb', 0.154, z + 0.008 * i, 0.238 - 0.016 * i, z + 0.008 * i, 0.003)
  }
  for (let i = 0; i < 44; i++) wear(0.094 + random() * 0.209, 0.125 + random() * 0.235, 0.53)
  const m = luftwaffeFinish(p, 0.59)
  m.name = 'Oil tank filler'
  return m
}

// Early VDM 9-11081 family. Dark Schwarzgrün blades have no yellow tips.
export function blades() {
  const p = sheet(1.32, 0.548, 893, 1909)
  p.rect('#202b24', 0, 0, 1.32, 0.548)
  for (const y of [0.004, 0.274, 0.544]) {
    p.line('#b8b39e42', 0.151, y, 1.32, y, 0.003)
    for (let i = 0; i < 90; i++) p.wear(1.302 - 1.04 * p.random() ** 2, y + (p.random() - 0.5) * 0.021, 0.42)
  }
  p.c.save()
  p.c.translate(0.415, 0.411)
  p.c.rotate(-Math.PI / 2)
  p.path('#e0dbbc', 'M-.037 .023 L0 -.037 L.037 .023Z')
  p.path('#913024', 'M-.033 .021 L0 -.032 L.033 .021Z')
  p.text('VDM', 0, 0.013, 0.012, '#e6dfc7', 0.925)
  p.text('9-11081', 0, 0.042, 0.01, '#c7c7af')
  p.c.restore()
  return luftwaffeFinish(p, 0.34)
}

export function oilBath() {
  const p = sheet(0.77, 1.154, 747, 6081)
  p.rect(rlm65, 0, 0, 0.77, 1.154)
  for (const x of [0.029, 0.53, 0.748]) {
    p.joint(x, 0, x, 1.154, 0.003)
    p.rivets(x + 0.009, 0, x + 0.009, 1.154, 0.083, 0.0045)
  }
  for (const y of [0.326, 0.818]) {
    p.rivets(0.042, y, 0.731, y, 0.061)
    runback(p, 0.54, y, 0.234, 0.034)
  }
  for (let i = 0; i < 78; i++) p.wear(0.14 * p.random() ** 3, 1.154 * p.random(), 0.55)
  const m = luftwaffeFinish(p, 0.823)
  m.name = 'Oil cooler shutter'
  return m
}

export function spinner() {
  const p = sheet(0.36, 2.16, 627, 1104)
  p.rect('#202821', 0, 0, 0.36, 2.16)
  p.rect(white, 0, 0, 0.028, 2.16)
  for (const x of [0.053, 0.307]) {
    p.line('#131614df', x, 0, x, 2.16, 0.0035)
    p.rivets(x + 0.015, 0, x + 0.015, 2.16, 0.127, 0.004)
  }
  for (let i = 0; i < 114; i++) p.wear(p.random() ** 2 * 0.335, p.random() * 2.16, 0.44)
  return luftwaffeFinish(p, 0.32)
}
