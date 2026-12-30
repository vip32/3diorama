import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { skin } from './f8eShape'
import { wing, tail, fin, droop, flap, rudder, fold, tip, tailTip } from './f8ePlan'
import { crusaderWing, crusaderFin, crusaderVentral, chalk, gull } from './f8ePaint'

const { PI, cos, sin, sqrt, abs, min, max } = Math
const sides = [1, -1]
const rolled = (u: number) => (1 - cos(u * PI)) / 2

// NACA 65A006, Table I of NASA record 19930086619. Interpolating on
// sqrt(x/c) retains the rounded nose even in the first half percent.
// Scale its thickness distribution down to the 65A005 tip section.
const ordinates = [
  [0, 0],
  [0.005, 0.00464],
  [0.0075, 0.00563],
  [0.0125, 0.00718],
  [0.025, 0.00981],
  [0.05, 0.01313],
  [0.075, 0.01591],
  [0.1, 0.01824],
  [0.15, 0.02194],
  [0.2, 0.02474],
  [0.25, 0.02687],
  [0.3, 0.02842],
  [0.35, 0.02945],
  [0.4, 0.02996],
  [0.45, 0.02992],
  [0.5, 0.02925],
  [0.55, 0.02793],
  [0.6, 0.02602],
  [0.65, 0.02364],
  [0.7, 0.02087],
  [0.75, 0.01775],
  [0.8, 0.01437],
  [0.85, 0.01083],
  [0.9, 0.00727],
  [0.95, 0.0037],
  [1, 0],
].map(([x, h]) => [sqrt(x), h / 0.03])

function height(station: number[], x: number, face: number) {
  const [le, te, line, half] = station
  const t = max(0, min(1, (x - le) / (te - le)))
  const thick = half * section(ordinates, sqrt(t))[0]
  return line + (t - 0.4) * (te - le) * Math.tan(PI / 180) + face * thick
}

const wingUV = (x: number, z: number): [number, number] => [(x - 5.8) / 7.3, z / 5.5]
const tailUV = (x: number, z: number): [number, number] => [(x - 12.5) / 4, z / 2.8]
const finUV = (x: number, y: number): [number, number] => [(x - 10) / 6.7, (3.75 - y) / 3.35]

// Concentrate vertices on both lips and the floor of a narrow hinge line.
// On the fixed outboard panel only the full-span leading droop continues.
function wingPoint(z: number, u: number, face: number): P {
  const station = section(wing, z)
  const [le, te] = station
  const a = droop(z)
  const b = z <= fold ? flap(z) : a + 0.69 * (te - a)
  const lip = 0.006
  let x: number,
    groove = 0
  if (u < 0.25) x = le + (a - lip - le) * (1 - cos(u * 2 * PI))
  else if (u <= 0.3) {
    const v = (u - 0.275) / 0.025
    x = a + lip * v
    if (z > 0.68 && z < 5.3) groove = 0.003 * (1 - abs(v))
  } else if (u < 0.75) x = a + lip + (b - a - 2 * lip) * ((u - 0.3) / 0.45)
  else if (u <= 0.8) {
    const v = (u - 0.775) / 0.025
    x = b + lip * v
    if (z > 0.68 && z <= fold) groove = 0.004 * (1 - abs(v))
  } else x = b + lip + (te - b - lip) * ((u - 0.8) / 0.2)
  return [x, height(station, x, face) - face * groove, z]
}

function wings(root: T.Group, s: number, fittings: T.Group, metal: T.Material, knuckle: T.Material) {
  const { mesh, oval } = workshop(root)
  const { rod } = workshop(fittings)
  const top = crusaderWing(s, true)
  for (const face of sides) {
    const mat = face > 0 ? top : crusaderWing(s, false)
    // Keep an actual step in the leading edge and close its rib at the fold.
    for (const [a, b, n] of [
      [wing[0][0], fold, 48],
      [fold, fold + 0.001, 1],
      [fold + 0.001, tip, 44],
    ]) {
      mesh(
        grid(
          80,
          n,
          (u, v) => {
            const z = a + (b - a) * (a > fold ? sin((v * PI) / 2) : v)
            const [x, y] = wingPoint(z, u, face)
            return [x, y, s * z, ...wingUV(x, z)]
          },
          s * face > 0,
        ),
        mat,
      ).name = a < fold ? 'Variable-incidence wing' : a === fold ? 'Dogtooth' : 'Folding outer wing'
    }
  }
  mesh(
    grid(
      80,
      1,
      (u, v) => {
        const [x, y] = wingPoint(tip, u, 2 * v - 1)
        return [x, y, s * tip, ...wingUV(x, tip)]
      },
      s < 0,
    ),
    top,
  )

  // Exposed hinge knuckles along the upper panel joint, clear of the droop.
  const hinge = (x: number): P => [x, height(section(wing, fold), x, 1) + 0.004, s * fold]
  for (const x of [10.115, 10.804, 11.525]) {
    rod(hinge(x - 0.081), hinge(x + 0.081), 0.011, metal, 0.011, 10)
    for (const d of [-0.076, -0.023, 0.03]) rod(hinge(x + d), hinge(x + d + 0.045), 0.017, knuckle, 0.017, 12)
  }

  // NAVWEPS 01-45HHD-1 Fig.1-2, right and left position lamps followed by
  // slim coloured formation panels visible from above and below the tip.
  const lens = paint(s > 0 ? '#ab1717' : '#136a50', 0.15, 0.22)
  lens.emissive.copy(lens.color).multiplyScalar(0.22)
  const lightX = 11.599,
    lightZ = tip - 0.027
  const lightY = height(section(wing, lightZ), lightX, 0)
  oval([lightX, lightY, s * lightZ], [0.057, 0.019, 0.027], lens).name = 'Wingtip position light'
  for (const face of sides) {
    mesh(
      grid(
        12,
        4,
        (u, v) => {
          const x = 12.169 + 0.235 * u
          const z = 5.324 + 0.062 * v
          return [x, height(section(wing, z), x, face) + 0.001 * face, s * z, u, v]
        },
        s * face > 0,
      ),
      lens,
    ).name = 'Wingtip formation light'
  }
}

function foil(station: number[], t: number, face: number) {
  const [le, te, line, half] = station
  return [le + (te - le) * t, line + face * half * 2.96 * sqrt(t * (1 - t)) * (1 - 0.91 * t)]
}

// Solve each chord station against the tapering fuselage. Leave only
// a few millimetres of overlap behind the skin, clear of the J57 liner.
function rootStation(lo: number, hi: number, outside: (t: number) => boolean) {
  for (let i = 0; i < 13; i++) {
    const t = (lo + hi) / 2
    if (outside(t)) hi = t
    else lo = t
  }
  return lo
}

function stabilator(root: T.Group, s: number) {
  const { mesh } = workshop(root)
  const top = crusaderWing(s, true, true)
  for (const face of sides) {
    // At the same chord fraction the top and bottom meet the curved
    // fuselage at different spans. Preserve the planform at both roots.
    const roots = Array.from({ length: 47 }, (_, i) =>
      rootStation(tail[0][0], 0.8, (z) => {
        const [x, y] = foil(section(tail, z), rolled(i / 46), face)
        return z >= skin(x, y) - 0.011
      }),
    )
    mesh(
      grid(
        46,
        32,
        (u, v) => {
          const inner = roots[Math.round(u * 46)]
          const z = inner + (tailTip - inner) * sin((v * PI) / 2)
          const [x, y] = foil(section(tail, z), rolled(u), face)
          return [x, y, s * z, ...tailUV(x, z)]
        },
        s * face > 0,
      ),
      face > 0 ? top : crusaderWing(s, false, true),
    ).name = 'All-moving horizontal tail'
  }
  mesh(
    grid(
      46,
      1,
      (u, v) => {
        const [x, y] = foil(section(tail, tailTip), rolled(u), 2 * v - 1)
        return [x, y, s * tailTip, ...tailUV(x, tailTip)]
      },
      s < 0,
    ),
    top,
  )
}

// Single-piece rudder behind the dorsal fillet, with a recessed hinge.
// Keep the fairing seam and painted checks in one set of side coordinates.
function finPoint(y: number, u: number, s: number): P {
  const station = section(fin, y)
  const [le, te] = station
  const a = rudder(y)
  const width = 0.007
  let x: number
  if (u < 0.675) x = le + (a - width - le) * (1 - cos((u * PI) / 1.35))
  else if (u <= 0.725) x = a + width * ((u - 0.7) / 0.025)
  else x = a + width + ((te - a - width) * (u - 0.725)) / 0.275
  const [, z] = foil(station, max(0, min(1, (x - le) / (te - le))), s)
  const groove = y > 0.95 && y < 3.03 ? 0.004 * max(0, 1 - abs(u - 0.7) / 0.025) : 0
  return [x, y, z - s * groove]
}

function verticalTail(root: T.Group, fittings: T.Group, metal: T.Material) {
  const { mesh, oval } = workshop(root)
  const { rod, oval: fastener } = workshop(fittings)
  const cap = fin.at(-1)![0],
    base = fin[0][0]
  const white = paint(chalk, 0.15, 0.13)
  const hinge = paint('#676462', 0.55, 0.29)
  const cover = paint(chalk)
  hinge.name = 'Rudder hinge plates'
  const port = crusaderFin(1)
  const roots = Array.from({ length: 81 }, (_, i) =>
    rootStation(base, 1.1, (y) => {
      const [x, , z] = finPoint(y, i / 80, 1)
      return abs(z) >= skin(x, y + 0.009)
    }),
  )
  for (const s of sides) {
    mesh(
      grid(
        80,
        78,
        (u, v) => {
          const rootY = roots[Math.round(u * 80)]
          const [x, y, z] = finPoint(rootY + (cap - rootY) * sin((v * PI) / 2), u, s)
          return [x, y, z, ...finUV(x, y)]
        },
        s < 0,
      ),
      s > 0 ? port : crusaderFin(s),
    ).name = 'Dorsal fillet, fin and rudder'
    // Small hinge plates and the projecting pivot fairing on the rudder.
    for (const y of [1.315, 1.95, 2.81]) {
      const [x, , z] = finPoint(y, 0.7, s)
      fastener([x, y, z], [0.048, 0.013, 0.014], hinge).rotation.z = -0.41
      fastener([x, y, z + s * 0.011], [0.007, 0.007, 0.004], metal)
    }
    const [x, , z] = finPoint(2.24, 0.7, s)
    oval([x + 0.048, 2.235, z], [0.1, 0.046, 0.026], cover).rotation.z = -0.4
    // A small clear lens at the rear of the coloured fin stripe.
    const [le, te] = section(fin, 3.126)
    const [, w] = foil(section(fin, 3.126), (15.968 - le) / (te - le), s)
    fastener([15.968, 3.126, w], [0.038, 0.033, 0.016], metal)
    oval([15.974, 3.126, w + s * 0.011], [0.029, 0.025, 0.017], white).name = 'Tail position light'
  }
  mesh(
    grid(80, 1, (u, v) => {
      const [x, y, z] = finPoint(cap, u, 1 - 2 * v)
      return [x, y, z, ...finUV(x, y)]
    }),
    port,
  )
  // 150923 carries the short, blunt aft fairing at the top of the checks.
  // Its collar is just above the highest moving part of the rudder.
  const fairing = paint('#dad9ce', 0.42, 0.09)
  const centre = 3.126
  const housing = [
    [16.023, 0.008],
    [16.058, 0.056],
    [16.146, 0.092],
    [16.216, 0.099],
    [16.489, 0.098],
    [16.561, 0.086],
    [16.592, 0.056],
    [16.606, 0],
  ]
  mesh(
    grid(
      36,
      28,
      (u, v) => {
        const x = 16.023 + 0.583 * u
        const [r] = section(housing, x)
        return [x, centre + r * cos(2 * PI * v), r * sin(2 * PI * v), u, v]
      },
      true,
    ),
    fairing,
  ).name = 'Aft fin antenna fairing'
  rod([16.198, centre, 0], [16.226, centre, 0], 0.101, metal, 0.101, 32)
}

function ventral(root: T.Group, s: number) {
  const { mesh } = workshop(root)
  const outside = crusaderVentral(s)
  const inside = paint(chalk, 0.47, 0.12)
  // Fit each root to the tapering rear shell. The distal edge sweeps up
  // with the tail and sits outboard of the root when seen from ahead.
  function point(u: number, v: number, face: number): P {
    const x = 10.805 + 0.515 * v + u * (3.25 - 0.68 * v)
    const y0 = -0.428 + 0.185 * u
    const y1 = -0.76 + 0.335 * u + 0.055 * u * u
    const y = y0 + (y1 - y0) * v
    const base = skin(10.805 + u * 3.25, y0) - 0.032
    const z = base + (y0 - y) * 0.926
    const edge = min(1, u * 34, (1 - u) * 40)
    return [x, y, s * (z + face * edge * (0.025 - 0.012 * v))]
  }
  for (const face of sides) {
    mesh(
      grid(
        42,
        8,
        (u, v) => {
          const [x, y, z] = point(rolled(u), v, face)
          return [x, y, z, (x - 10.5) / 3.8, (-y - 0.1) / 0.82]
        },
        s * face > 0,
      ),
      face > 0 ? outside : inside,
    ).name = 'Ventral fin'
  }
  mesh(
    grid(42, 1, (u, v) => [...point(rolled(u), 1, 2 * v - 1), u, v], s < 0),
    inside,
  )
}

export function surfaces(root: T.Group) {
  const fittings = new T.Group()
  const metal = paint('#8b8983', 0.37, 0.68)
  const knuckle = paint(gull, 0.44, 0.28)
  metal.name = 'Wing and fin fittings'
  knuckle.name = 'Wing fold hinges'
  verticalTail(root, fittings, metal)
  for (const s of sides) {
    wings(root, s, fittings, metal, knuckle)
    stabilator(root, s)
    ventral(root, s)
  }
  assemble(root, fittings, 1)
}
