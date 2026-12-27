import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { intakes } from './f105dInlets'
import { thudWing, thudFin, wingUV, finUV } from './f105dPaint'
import {
  wing,
  tail,
  fin,
  ventral,
  tip,
  tailTip,
  finTip,
  droop,
  spoiler,
  flap,
  rudder,
  thickness,
  wingHeight,
} from './f105dPlan'

const { abs, sin, cos, PI, max, min, round } = Math
const sides = [1, -1]
const rolled = (u: number) => (1 - cos(u * PI)) / 2
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Sample all three vertices of a recessed panel line without increasing
// the resolution over the rest of the skin. Dimensions are in metres.
const width = 0.008
const slot = (d: number) => max(0, 1 - abs(d) / width)
function stations(start: number, stop: number, count: number, seams: number[]) {
  const values = Array.from({ length: count + 1 }, (_, i) => mix(start, stop, sin((i * PI) / (2 * count))))
  return values
    .filter((t) => seams.every((v) => abs(t - v) > 2 * width))
    .concat(seams.flatMap((v) => [v - width, v, v + width]))
    .sort((a, b) => a - b)
}

// Three hinge axes. The leading flap ends at the forward-swept inlet
// fillet. The four spoilers lie on the upper surface only, just ahead of
// the trailing flap and the much shorter low-speed aileron.
const breaks = [0.92, 1.67, 2.94, 3.7, 4.82]
const spans = stations(wing[0][0], tip, 80, [...breaks, 2.032, 5.03])

function chord(z: number, i: number, le: number, te: number) {
  const c = te - le
  const a = min(le + c * 0.25, max(le + c * 0.08, droop(z)))
  const b = min(le + c * 0.72, max(le + c * 0.55, spoiler(z)))
  const d = min(le + c * 0.88, max(le + c * 0.76, flap(z)))
  const w = min(width, c * 0.015)
  if (i <= 18) return mix(le, a - w, (i / 18) ** 3)
  if (i <= 20) return a + (i - 19) * w
  if (i <= 50) return mix(a + w, b - w, (i - 20) / 30)
  if (i <= 52) return b + (i - 51) * w
  if (i <= 60) return mix(b + w, d - w, (i - 52) / 8)
  if (i <= 62) return d + (i - 61) * w
  return mix(d + w, te, (i - 62) / 12)
}

function wingSample(z: number, i: number, face: number, s: number): P {
  const [le, te, line, half] = section(wing, z)
  const x = chord(z, i, le, te)
  let groove = 0
  if (z >= 2.032 && z <= 5.03 && x <= droop(z) + width)
    groove = max(slot(x - droop(z)), slot(z - 2.032), slot(z - 5.03))
  if (face > 0 && z >= breaks[0] && z <= 4.82 && x >= spoiler(z) - width && x <= flap(z))
    groove = max(groove, slot(x - spoiler(z)), ...breaks.map((edge) => slot(z - edge)))
  if (z >= breaks[0] && z <= 5.03 && x >= flap(z) - width)
    groove = max(groove, slot(x - flap(z)), slot(z - breaks[0]), slot(z - 3.7), slot(z - 5.03))
  const h = half * thickness((x - le) / (te - le))
  // The lens closes the last 19 mm of span. Recess the metal cap within
  // its bezel so no silver edge runs through the coloured glass.
  const span = z - 0.019 * (max(0, z - tip + 0.061) / 0.061) ** 2
  return [x, line + face * (h - min(h * 0.5, 0.004 * groove)), span * s]
}

function mainWing(root: T.Group, s: number) {
  const { mesh } = workshop(root)
  const top = thudWing(s, true)
  const bottom = thudWing(s, false)
  intakes(root, s, top, bottom)
  for (const face of sides) {
    mesh(
      grid(
        74,
        spans.length - 1,
        (u, v) => {
          const [x, y, z] = wingSample(spans[round(v * (spans.length - 1))], round(74 * u), face, s)
          return [x, y, z, ...wingUV(x, z)]
        },
        s * face > 0,
      ),
      face > 0 ? top : bottom,
    ).name = 'Swept wing, leading flap and aileron'
  }
  mesh(
    grid(
      74,
      1,
      (u, v) => {
        const [x, y, z] = wingSample(tip, round(74 * u), 2 * v - 1, s)
        return [x, y, z, ...wingUV(x, z)]
      },
      s < 0,
    ),
    top,
  )
}

function stabilator(root: T.Group, s: number) {
  const { mesh } = workshop(root)
  const top = thudWing(s, true, true)
  const point = (u: number, z: number, face: number): P => {
    const [le, te, line, half] = section(tail, z)
    const t = rolled(u)
    return [mix(le, te, t), line + face * half * thickness(t), s * z]
  }
  for (const face of sides) {
    mesh(
      grid(
        58,
        38,
        (u, v) => {
          const [x, y, z] = point(u, mix(tail[0][0], tailTip, sin((v * PI) / 2)), face)
          return [x, y, z, ...wingUV(x, z, true)]
        },
        s * face > 0,
      ),
      face > 0 ? top : thudWing(s, false, true),
    ).name = 'All-moving tailplane'
  }
  mesh(
    grid(
      58,
      1,
      (u, v) => {
        const [x, y, z] = point(u, tailTip, 2 * v - 1)
        return [x, y, z, ...wingUV(x, z, true)]
      },
      s < 0,
    ),
    top,
  )
}

// The original cooling-air slot is in the leading edge of the dorsal
// fillet, distinct from the later pair of scoops on the fuselage sides.
// Flying Safety, Dec 1959, pp. 21–22, and the 1965 front view of FH-217.
const inletBase = 1.112,
  inletTop = 1.627
const finRows = stations(fin[0][0], finTip, 65, [1.07, inletBase, inletTop, 3.07])
function inletWidth(y: number) {
  const t = (y - inletBase) / (inletTop - inletBase)
  return (0.047 - 0.012 * t) * Math.sqrt(max(0, 1 - (2 * t - 1) ** 8))
}

function verticalPoint(y: number, i: number, s: number): P {
  const [le, te, half] = section(fin, y)
  const hinge = min(te - (te - le) * 0.13, max(le + (te - le) * 0.5, rudder(y)))
  const x =
    i < 48
      ? mix(le, hinge - width, rolled(i / 48))
      : i <= 50
        ? hinge + width * (i - 49)
        : mix(hinge + width, te, (i - 50) / 16)
  const lip = inletWidth(y) * max(0, 1 - (x - le) / 0.38) ** 2
  const h = Math.hypot(half * thickness((x - le) / (te - le)), lip)
  const groove =
    y >= 1.07 && y <= 3.07 && x >= hinge - width ? max(slot(x - hinge), slot(y - 1.07), slot(y - 3.07)) : 0
  return [x, y, s * (h - min(h * 0.5, groove * 0.005))]
}

function verticalTail(root: T.Group) {
  const { mesh } = workshop(root)
  const port = thudFin(1)
  // Match the exact edge vertices on both halves. Curve the throat
  // backwards between them to keep the slot open in oblique views.
  const slotRows = finRows.filter((y) => y >= inletBase && y <= inletTop)
  mesh(
    grid(24, slotRows.length - 1, (u, v) => {
      const y = slotRows[round(v * (slotRows.length - 1))]
      const z = 2 * u - 1
      const w = inletWidth(y)
      return [section(fin, y)[0] + 3.4 * w * (1 - z ** 8), y, z * w, u, v]
    }),
    paint('#252527', 0.76, 0.2),
  ).name = 'Fin-root cooling air inlet'
  for (const s of sides) {
    mesh(
      grid(
        66,
        finRows.length - 1,
        (u, v) => {
          const [x, y, z] = verticalPoint(finRows[round(v * (finRows.length - 1))], round(66 * u), s)
          return [x, y, z, ...finUV(x, y)]
        },
        s < 0,
      ),
      s > 0 ? port : thudFin(s),
    ).name = 'Dorsal fillet, short fin and rudder'
  }
  mesh(
    grid(66, 1, (u, v) => {
      const [x, y, z] = verticalPoint(finTip, round(66 * u), 1 - 2 * v)
      return [x, y, z, ...finUV(x, y)]
    }),
    port,
  )
}

function keel(root: T.Group) {
  const { mesh } = workshop(root)
  const port = thudFin(1, true)
  const low = ventral[0][0],
    high = ventral.at(-1)![0]
  function point(y: number, u: number, s: number): P {
    const [le, te, half] = section(ventral, y)
    const t = rolled(u)
    // The aft portion forms the broad, shallow recess for the stowed hook.
    return [mix(le, te, t), y, s * half * min(1, Math.sqrt(t * 9), 8 * (1 - t))]
  }
  for (const s of sides) {
    mesh(
      grid(
        46,
        27,
        (u, v) => {
          const [x, y, z] = point(mix(low, high, v * v), u, s)
          return [x, y, z, ...finUV(x, y, true)]
        },
        s < 0,
      ),
      s > 0 ? port : thudFin(s, true),
    ).name = 'Ventral stabilising fin'
  }
  mesh(
    grid(46, 1, (u, v) => {
      const [x, y, z] = point(low, u, 2 * v - 1)
      return [x, y, z, ...finUV(x, y, true)]
    }),
    port,
  )
}

// In the early D photographs, the narrow position light is half way
// along the rounded tip. The forward edge carries no Wild Weasel stub.
function wingFittings(root: T.Group, parts: T.Group, s: number, alloy: T.Material, seal: T.Material) {
  const { oval, rod, mesh } = workshop(parts)
  const lamp = paint(s > 0 ? '#ab121a' : '#0d633d', 0.15, 0.28)
  lamp.emissive.copy(lamp.color).multiplyScalar(0.14)
  const cx = 14.415,
    cy = wingHeight(cx, tip, 0)
  oval([cx, cy, s * (tip - 0.041)], [0.155, 0.027, 0.037], alloy)
  workshop(root).oval([cx, cy, s * (tip - 0.022)], [0.125, 0.023, 0.022], lamp).name =
    'Wingtip position light'

  // Flush covers and exposed pivots on the underside of the trailing flap.
  for (const z of [1.031, 1.816, 2.367, 3.461, 3.904, 4.833]) {
    const x0 = flap(z)
    const length = z > 3.7 ? 0.222 : 0.312
    const radius = z > 3.7 ? 0.034 : 0.046
    mesh(
      grid(
        18,
        14,
        (u, v) => {
          const x = x0 + (u - 0.54) * length
          const r = radius * sin(PI * u) ** 0.68
          const span = z + r * cos(PI * v)
          return [x, wingHeight(x, span, -1) + 0.002 - 0.655 * r * sin(PI * v), s * span, u, v]
        },
        s > 0,
      ),
      alloy,
    )
    const hinge = (span: number): P => {
      const x = flap(span)
      return [x, wingHeight(x, span, -1) - 0.005, s * span]
    }
    rod(hinge(z - 0.062), hinge(z + 0.062), 0.012, seal, 0.012, 10)
    for (const d of [-0.067, 0.043]) rod(hinge(z + d), hinge(z + d + 0.024), 0.014, alloy, 0.014, 10)
  }
  // Slim fairings over the ends of the spoiler hinge shafts.
  for (const z of breaks.slice(1, -1)) {
    const x = spoiler(z)
    oval([x, wingHeight(x, z, 1), s * z], [0.063, 0.012, 0.032], alloy)
  }
}

function finFittings(root: T.Group, parts: T.Group, alloy: T.Material, seal: T.Material) {
  const { oval, rod, block } = workshop(parts)
  const clear = paint('#d4d7cd', 0.14, 0.21)
  function depth(x: number, y: number) {
    const [le, te, half] = section(fin, y)
    return half * thickness((x - le) / (te - le))
  }
  for (const s of sides) {
    // A clear rectangular light just below the white dielectric cap.
    const x = 18.875,
      y = 3.429,
      z = s * depth(x, y)
    block([x, y, z], [0.135, 0.078, 0.014], seal, 0.006)
    workshop(root).block([x, y, z + 0.009 * s], [0.108, 0.055, 0.016], clear, 0.007).name =
      'Fin position light'
    // Short balance fitting at the upper corner and the hinge pin covers.
    const end = (x: number): P => [x, 3.068, s * depth(x, 3.068)]
    rod(end(18.106), end(18.386), 0.013, alloy, 0.016)
    oval(end(18.127), [0.052, 0.017, 0.017], alloy)
    for (const y of [1.197, 1.678, 2.283, 2.93]) {
      const x = rudder(y),
        z = depth(x, y)
      oval([x, y, s * z], [0.038, 0.014, 0.008], alloy)
      oval([x, y, s * (z + 0.005)], [0.008, 0.008, 0.005], seal)
    }
  }
}

// The D's emergency runway hook stows on the swept aft edge of the
// ventral fin. Leave the brake petals and the chute doors clear.
function arrestingHook(root: T.Group, alloy: T.Material, seal: T.Material) {
  const hook = new T.Group()
  hook.name = 'Stowed runway arresting hook'
  root.add(hook)
  const { rod, oval, tube } = workshop(hook)
  const steel = paint('#5d5c56', 0.38, 0.73)
  rod([15.58, -1.364, -0.052], [15.58, -1.364, 0.052], 0.045, alloy)
  rod([15.58, -1.364, -0.055], [15.58, -1.364, 0.055], 0.024, steel)
  rod([15.575, -1.371, 0], [17.545, -0.876, 0], 0.039, alloy, 0.031)
  rod([15.668, -1.346, 0], [15.74, -1.33, 0], 0.043, seal)
  rod([17.396, -0.914, 0], [17.555, -0.875, 0], 0.037, steel)
  tube(
    [
      [17.529, -0.88, 0],
      [17.599, -0.876, 0],
      [17.612, -0.909, 0],
      [17.555, -0.942, 0],
      [17.474, -0.944, 0],
    ],
    0.024,
    steel,
  )
  oval([17.488, -0.942, 0], [0.059, 0.023, 0.046], steel)
}

export function surfaces(root: T.Group) {
  const fittings = new T.Group()
  const alloy = paint('#a8a8a4', 0.42, 0.73)
  const seal = paint('#454441', 0.53, 0.37)
  alloy.name = 'Wing and tail fittings'
  seal.name = 'Hinge pins and lamp surrounds'
  verticalTail(root)
  keel(root)
  finFittings(root, fittings, alloy, seal)
  arrestingHook(root, alloy, seal)
  for (const s of sides) {
    mainWing(root, s)
    stabilator(root, s)
    wingFittings(root, fittings, s, alloy, seal)
  }
  assemble(root, fittings, 1)
}
