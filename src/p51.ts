import * as T from 'three'
import { foil } from './bf109'
import { assemble } from './flightKit'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { exhaustSteel, stackUV } from './paint'
import { pistonPort } from './pistonPower'
import { cockpit, gunStations, hull, keelV, rackStation, semispan, skin, wing } from './p51Details'
import { hamiltonBlade, p51Body, p51Fin, p51Scoop, p51Spinner, p51Tail, p51Wing } from './p51Paint'

const TAU = Math.PI * 2
const sides = [1, -1]
const { abs, sign, sin, cos } = Math

// Fin and rudder by height above the thrust line, from the side view. The
// rudder runs below the tail cone and the dorsal fillet reaches forward
// along the spine.
const fin = [
  [-0.15, 9.18, 9.36, 0, 0.012],
  [-0.1, 9.1, 9.55, 0, 0.025],
  [-0.03, 9.0, 9.7, 0, 0.035],
  [0, 8.9, 9.78, 0, 0.04],
  [0.2, 8.5, 9.801, 0, 0.05],
  [0.37, 8.0, 9.8, 0, 0.055],
  [0.547, 7.23, 9.78, 0, 0.06],
  [0.627, 8.21, 9.76, 0, 0.06],
  [0.71, 8.37, 9.74, 0, 0.058],
  [0.79, 8.41, 9.72, 0, 0.056],
  [1.12, 8.55, 9.66, 0, 0.05],
  [1.38, 8.65, 9.6, 0, 0.042],
  [1.61, 8.73, 9.5, 0, 0.032],
  [1.68, 8.82, 9.42, 0, 0.022],
  [1.716, 8.95, 9.28, 0, 0.008],
]
export const finTop = 1.716
// Tailplane span, leading and trailing edges, mid height and half thickness.
const tail = [
  [0, 7.88, 9.2, 0.32, 0.065],
  [0.3, 7.93, 9.22, 0.32, 0.062],
  [0.54, 8.0, 9.2, 0.32, 0.058],
  [0.785, 8.05, 9.18, 0.32, 0.054],
  [1.19, 8.13, 9.12, 0.32, 0.046],
  [1.51, 8.19, 9.08, 0.32, 0.04],
  [1.68, 8.23, 9.06, 0.32, 0.035],
  [1.84, 8.27, 9.04, 0.32, 0.03],
  [1.92, 8.29, 8.98, 0.32, 0.025],
  [1.97, 8.31, 8.85, 0.32, 0.018],
  [2, 8.4, 8.6, 0.32, 0.006],
]
// Belly radiator scoop: intake lip standing clear of the wing to pass the
// boundary layer, flat bottom and the long fairing into the tail cone.
// x, top, bottom and the half breadths at the top and bottom.
const scoop = [
  [3.9, -0.84, -1.05, 0.29, 0.25],
  [4.17, -0.835, -1.13, 0.3, 0.26],
  [4.4, -0.76, -1.13, 0.33, 0.26],
  [4.65, -0.64, -1.13, 0.35, 0.26],
  [4.9, -0.62, -1.13, 0.36, 0.26],
  [5.27, -0.6, -1.055, 0.355, 0.25],
  [5.68, -0.47, -0.97, 0.31, 0.23],
  [6.09, -0.45, -0.85, 0.27, 0.2],
  [6.29, -0.45, -0.78, 0.25, 0.18],
  [6.5, -0.46, -0.68, 0.22, 0.13],
  [6.9, -0.45, -0.535, 0.15, 0.05],
]
const scoopEnd = 6.9

export const wingSurface = (u: number, z: number, face: number) => foil(u, wing, z, face, 0.18)

// Rounded trapezoid section of the scoop.
function housing(x: number, t: number): P {
  const [top, bottom, wt, wb] = section(scoop, x)
  const sp = (a: number) => sign(a) * abs(a) ** 0.34
  const y = sp(sin(t))
  const w = wb + ((wt - wb) * (y + 1)) / 2
  return [x, (top + bottom) / 2 + ((top - bottom) / 2) * y, w * sp(cos(t))]
}

// The inboard Browning is set back. Its blast tube ends in the lip,
// while the centre and outer barrels project beyond their collars.
function wingFittings(root: T.Group) {
  const fittings = new T.Group()
  const { rod, oval, block, mesh } = workshop(fittings)
  const alloy = paint('#adb4b5', 0.38, 0.68)
  const gun = paint('#373a3a', 0.41, 0.67)
  const dark = paint('#101216', 0.78, 0.15)
  alloy.name = 'Wing rack and collars'
  gun.name = 'Blast tubes and shackles'
  dark.name = 'Muzzle and rack recesses'
  for (const s of sides) {
    for (const [i, z] of gunStations.entries()) {
      const [x, y] = wingSurface(0, z, 1)
      const lip = x - 0.014
      rod([x + 0.086, y, s * z], [lip, y, s * z], 0.054, alloy, 0.034, 24)
      rod([lip, y, s * z], [lip - 0.002, y, s * z], 0.028, dark, 0.028, 24)
      if (i) {
        const tip = lip - (i === 1 ? 0.044 : 0.032)
        rod([lip, y, s * z], [tip, y, s * z], 0.021, gun, 0.019, 20)
        rod([tip, y, s * z], [tip - 0.003, y, s * z], 0.013, dark, 0.013, 20)
      }
    }
    // Streamlined empty tank rack, its release hooks and four sway pads.
    // Follow the curved underside up to the nose and tail of the fairing.
    const [le, te] = section(wing, rackStation)
    const low = (x: number) =>
      wingSurface(Math.acos(1 - (2 * (x - le)) / (te - le)) / Math.PI, rackStation, -1)[1]
    const z = s * rackStation
    mesh(
      grid(
        30,
        24,
        (u, v) => {
          const x = le + 0.18 + 0.83 * u
          const r = Math.sin(Math.PI * u) ** 0.48
          return [x, low(x) + 0.01 + 0.116 * r * cos(TAU * v), z + 0.063 * r * sin(TAU * v), u, v]
        },
        true,
      ),
      alloy,
    )
    block([le + 0.59, low(le + 0.59) - 0.098, z], [0.44, 0.015, 0.047], dark, 0.007)
    for (const dx of [0.41, 0.77]) {
      const x = le + dx
      const h = low(x) - 0.088
      block([x, h - 0.016, z], [0.047, 0.048, 0.016], gun, 0.007)
      for (const j of sides) {
        rod([x, h + 0.058, z + 0.04 * j], [x, h - 0.013, z + 0.105 * j], 0.013, gun, 0.007, 10)
        rod([x, h - 0.011, z + 0.105 * j], [x, h - 0.022, z + 0.098 * j], 0.015, alloy)
      }
    }
  }
  assemble(root, fittings, 1)
  // Port gun camera. The protective door opens when the gear retracts.
  const [x, y] = wingSurface(0, 0.87, 1)
  const camera = workshop(root)
  camera.block([x + 0.03, y, 0.87], [0.078, 0.087, 0.101], alloy, 0.016)
  camera.block([x - 0.009, y, 0.87], [0.006, 0.058, 0.075], dark, 0.003)
  camera.oval([x - 0.012, y, 0.87], [0.004, 0.022, 0.022], paint('#284046', 0.12, 0.4)).name =
    'Gun camera lens'
}

function surfaces(root: T.Group) {
  const { mesh, oval, rod } = workshop(root)
  const stab = [p51Tail(true), p51Tail(false)]
  const rudder = [p51Fin(1), p51Fin(-1)]
  const steel = paint('#8a8d88', 0.36, 0.74)
  const wings = sides.map((s) => [p51Wing(s, true), p51Wing(s, false)])
  for (const [i, s] of sides.entries()) {
    mesh(
      grid(
        60,
        64,
        (u, v) => {
          const h = -0.15 + (finTop + 0.15) * (1 - (1 - v) ** 1.6)
          const [x, z] = foil(u, fin, h, s)
          return [x, h, z, (x - 7.2) / 2.7, (1.75 - h) / 1.95]
        },
        s < 0,
      ),
      rudder[i],
    ).name = 'Fin and rudder'
    for (const face of [1, -1]) {
      mesh(
        grid(
          84,
          90,
          (u, v) => {
            const z = semispan * sin((v * Math.PI) / 2)
            const [x, y] = wingSurface(u, z, face)
            return [x, y, s * z, (x - 2.5) / 3, z / 5.7]
          },
          s * face > 0,
        ),
        wings[i][face > 0 ? 0 : 1],
      ).name = 'Wing'
      mesh(
        grid(
          44,
          28,
          (u, v) => {
            const z = 2 * sin((v * Math.PI) / 2)
            const [x, y] = foil(u, tail, z, face)
            return [x, y, s * z, (x - 7.85) / 1.4, z / 2.05]
          },
          s * face > 0,
        ),
        stab[face > 0 ? 0 : 1],
      ).name = 'Tailplane'
    }
    // Wingtip lights: red to port, green to starboard.
    const nav = paint(s > 0 ? '#b02520' : '#178060', 0.18, 0.27)
    nav.emissive.copy(nav.color).multiplyScalar(0.4)
    // The lens sits on the rim, clear of the rounded tip on both sides.
    oval([3.39, -0.027, s * 5.616], [0.076, 0.025, 0.017], steel)
    oval([3.39, -0.027, s * 5.624], [0.057, 0.019, 0.016], nav).name = 'Wingtip position light'
  }
  wingFittings(root)
  // Three flush recognition lamps outboard of the star and bars. The
  // coloured filters sit level with the metal rim under shallow clear glass.
  const glass = new T.MeshPhysicalMaterial({
    color: '#e8f4fa',
    roughness: 0.11,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
  })
  for (const [i, [name, colour]] of [
    ['red', '#b32319'],
    ['green', '#077458'],
    ['amber', '#d08010'],
  ].entries()) {
    const cx = 3.49 + i * 0.18
    const ring = (inner: number, outer: number, base: number, rise: number) =>
      grid(32, 4, (u, v) => {
        const radius = inner + (outer - inner) * v
        const x = cx + radius * cos(TAU * u)
        const z = 5.23 + radius * sin(TAU * u)
        const [le, te] = section(wing, z)
        const chord = Math.acos(1 - (2 * (x - le)) / (te - le)) / Math.PI
        const [, y] = wingSurface(chord, z, -1)
        return [x, y - base - rise * (1 - v * v), -z, u, v]
      })
    mesh(ring(0.046, 0.061, -0.0002, 0.0013), steel)
    mesh(ring(0, 0.047, 0.001, 0), paint(colour, 0.19, 0.12)).name = 'Recognition light ' + name
    mesh(ring(0, 0.046, 0.0011, 0.003), glass)
  }
  // White aft position light on the widest part of the rudder.
  const aft = section(fin, 0.2)[1]
  oval([aft - 0.043, 0.2, 0], [0.054, 0.035, 0.026], steel)
  oval([aft + 0.005, 0.2, 0], [0.024, 0.026, 0.022], paint('#e8e5d7', 0.17, 0.12)).name =
    'Rudder position light'
  // L-shaped pitot mast under the starboard wing.
  const z = -4.6
  const [, y] = wingSurface(0.25, -z, -1)
  rod([3.33, y + 0.01, z], [3.3, y - 0.14, z], 0.012, steel, 0.006)
  rod([3.31, y - 0.14, z], [2.95, y - 0.14, z], 0.009, steel, 0.008, 10)
}

// Remove whole grid cells while retaining smooth normals at the boundaries.
function cutCells(geometry: T.BufferGeometry, columns: number, cut: (row: number, col: number) => boolean) {
  const index = geometry.index!.array
  const kept: number[] = []
  for (let i = 0; i < index.length; i += 6) {
    const vertex = index[i]
    if (!cut(Math.floor(vertex / (columns + 1)), vertex % (columns + 1)))
      kept.push(...index.subarray(i, i + 6))
  }
  geometry.setIndex(kept)
  return geometry
}

function fuselage(root: T.Group, s: number) {
  const { mesh } = workshop(root)
  const skin = p51Body(s)
  const surface = (u: number, v: number): [...P, number, number] => {
    const x = 0.66 + u * (9.22 - 0.66)
    const [p, paintY] = hull(x, v, s)
    return [...p, x / 9.4, paintY / 2.1]
  }
  const body = grid(360, 72, surface, s > 0)
  // Open the first twelve cells at the keel. Each half-ring meets all
  // three edges of this cut exactly, from the spinner down to the chin.
  cutCells(body, 72, (i, j) => i < 12 && j >= 60)
  mesh(body, skin).name = 'Fuselage'
  const border = Array.from({ length: 37 }, (_, i) => {
    const row = T.MathUtils.clamp(i - 12, 0, 12)
    const col = 60 + Math.max(12 - i, 0, i - 24)
    return surface(row / 360, col / 72)
  })
  const lip = (v: number, roll: number): [...P, number, number] => {
    const a = v * Math.PI,
      r = 0.007 * sin(roll)
    const x = 0.728 - 0.016 * cos(a) - 0.007 * cos(roll)
    const y = -0.491 + (0.051 - r) * sign(cos(a)) * abs(cos(a)) ** 0.78
    const z = (0.126 - r) * sin(a) ** 0.78
    return [x, y, z * s, x / 9.4, (keelV(x) - z) / 2.1]
  }
  const rim = Array.from({ length: 37 }, (_, i) => lip(i / 36, -Math.PI / 2))
  mesh(
    grid(
      8,
      36,
      (u, v) => {
        const i = Math.round(v * 36),
          start = border[i],
          end = rim[i]
        const lerp = (j: number) => T.MathUtils.lerp(start[j], end[j], u)
        return [lerp(0), lerp(1), lerp(2), lerp(3), lerp(4)]
      },
      s < 0,
    ),
    skin,
  ).name = 'Chequered chin'
  mesh(
    grid(12, 36, (u, v) => lip(v, Math.PI * (u - 0.5)), s < 0),
    skin,
  ).name = 'Carburettor intake lip'
  // The throat recedes into the cowling, independent of the side filters.
  const duct = paint('#353631', 0.72, 0.38)
  const mouth = Array.from({ length: 37 }, (_, i) => lip(i / 36, Math.PI / 2))
  mesh(
    grid(
      8,
      36,
      (u, v) => {
        const [x, y, z] = mouth[Math.round(v * 36)]
        return [T.MathUtils.lerp(x, 0.93, u), y + 0.008 * u, z, u, v]
      },
      s < 0,
    ),
    duct,
  ).name = 'Carburettor duct'
  mesh(
    grid(
      2,
      36,
      (u, v) => {
        const [, y, z] = mouth[Math.round(v * 36)]
        return [0.93, y + 0.008, z * (1 - u), u, v]
      },
      s < 0,
    ),
    paint('#0d0e0e', 0.94, 0.09),
  ).name = 'Carburettor throat'
}

// The forward oil cooler has a short trapezoidal outlet under the
// doghouse. The wider radiator exit is aft, under the invasion stripes.
// Door stations and the small openings in the cruise pose are estimates.
function coolingOutlets(root: T.Group) {
  const { mesh, tube } = workshop(root)
  const skin = p51Scoop(),
    liner = paint('#353933', 0.64, 0.52)
  const recess = paint('#131611', 0.88, 0.18),
    hinge = paint('#797c73', 0.49, 0.62)
  const doors = [
    { name: 'Oil cooler', first: 28, last: 42, drop: 0.033 },
    { name: 'Radiator', first: 68, last: 80, drop: 0.05 },
  ]
  // Row, longitudinal station and angular half-width of the door band.
  const stations = [
    [0, 3.9, 0.19],
    [28, 4.84, 0.19],
    [42, 5.25, 0.082],
    [68, 6.2, 0.88],
    [80, 6.46, 0.88],
    [92, scoopEnd, 0.88],
  ]
  const bottom = Math.PI * 1.5
  const point = (row: number, col: number): [...P, number, number] => {
    const [x, span] = section(stations, row)
    // Keep the two edges of the oil cooler door straight in plan. Turn
    // its half-breadth back into the corresponding superellipse angle.
    let width = span
    if (row >= 28 && row <= 42) {
      const breadth = T.MathUtils.lerp(0.15, 0.11, (x - 4.84) / 0.41)
      const base = section(scoop, x)[3]
      width = Math.asin((breadth / base) ** (1 / 0.34))
    }
    const across = (col - 52) / 12
    // Compensate for the broad, almost flat keel of the housing.
    const angle =
      col <= 28
        ? (Math.PI * col) / 28
        : col < 40
          ? Math.PI + ((Math.PI / 2 - width) * (col - 28)) / 12
          : col > 64
            ? TAU - ((TAU - bottom - width) * (76 - col)) / 12
            : bottom + width * across ** 3
    return [...housing(x, angle), (x - 3.9) / 3, angle / TAU]
  }
  const shell = grid(92, 76, (u, v) => point(u * 92, v * 76))
  cutCells(shell, 76, (i, j) => j >= 40 && j < 64 && doors.some((d) => i >= d.first && i < d.last))
  mesh(shell, skin).name = 'Radiator scoop'
  for (const { name, first, last, drop } of doors) {
    const rows = last - first
    const edge = (u: number, v: number) => point(first + u * rows, 40 + 24 * v)
    // Retain the painted underside, extending the hinge into the shell
    // on both sides. Return flanges close the sides of each discharge.
    mesh(
      grid(rows, 24, (u, v) => {
        const [x, y, z, s, t] = edge(u, v)
        return [x, y - drop * u, z, s, t]
      }),
      skin,
    ).name = name + ' exit flap'
    tube(
      Array.from({ length: 25 }, (_, i) => {
        const [x, y, z] = edge(0, i / 24)
        return [x, y, z]
      }),
      0.005,
      hinge,
    ).name = name + ' hinge'
    for (const side of [0, 1]) {
      mesh(
        grid(
          rows,
          4,
          (u, v) => {
            const [x, y, z] = edge(u, side)
            return [x, y - drop * u + (0.074 + drop * u) * v, z, u, v]
          },
          side > 0,
        ),
        liner,
      ).name = name + ' side flange'
      mesh(
        grid(
          4,
          24,
          (u, v) => {
            const [x, y, z] = edge(side, v)
            return [x, y + 0.074 * u, z, u, v]
          },
          side > 0,
        ),
        recess,
      )
    }
    mesh(
      grid(rows, 24, (u, v) => {
        const [x, y, z] = edge(u, v)
        return [x, y + 0.074, z, u, v]
      }),
      recess,
    ).name = name + ' duct roof'
    mesh(
      grid(2, 24, (u, v) => {
        const [x, y, z] = edge(1, v)
        return [x, y - drop + 0.004 * u, z, u, v]
      }),
      hinge,
    )
  }
  tube(
    Array.from({ length: 41 }, (_, i) => housing(3.902, (i * TAU) / 40)),
    0.008,
    skin,
  )
}

// Packard Merlin installation, ejector stacks and belly scoop.
function engine(root: T.Group) {
  const { mesh, block, tube, rod } = workshop(root)
  const core = paint('#141615', 0.9, 0.3),
    dark = paint('#232624', 0.7, 0.4)
  const black = paint('#101112', 0.85, 0.2)
  const exhaust = exhaustSteel()
  const shroud = paint('#766e64', 0.58, 0.59)
  const edge = paint('#62554f', 0.53, 0.56)
  for (const s of sides) {
    // The cowl front closes behind the spinner back plate.
    mesh(
      grid(
        2,
        72,
        (u, v) => {
          const [[, y, z]] = hull(0.66, v, s)
          return [0.66, y * (1 - u), z * (1 - u), u, v]
        },
        s < 0,
      ),
      dark,
    )
    // The photographs of 44-14868 show the common shroud over the
    // six elbows. Roll the edges down into the dark cowl recess.
    const y0 = 0.075
    const cover = (x: number, y: number) => {
      const crown = Math.sqrt(Math.max(0, 1 - ((y - y0) / 0.067) ** 2))
      const end = T.MathUtils.smoothstep(Math.min(x - 1.08, 2.17 - x), 0, 0.068)
      return skin(x, y) + 0.022 * crown * end
    }
    mesh(
      grid(
        68,
        18,
        (u, v) => {
          const d = 2 * v - 1,
            inset = 0.032 * d ** 6
          const x = 1.08 + inset + (1.09 - 2 * inset) * u,
            y = y0 - 0.067 * d
          return [x, y, s * cover(x, y), u, v]
        },
        s > 0,
      ),
      shroud,
    ).name = 'Exhaust shroud'
    for (let j = 0; j < 6; j++) {
      const x = 1.137 + 0.174 * j
      const bend = (t: number) => 0.37 + 0.79 * t
      const out = skin(x + 0.108, y0)
      const pipe = (t: number, a: number, r: number): P => {
        const q = r * cos(a)
        return [
          x + 0.055 * t + 0.053 * t * t - q * cos(bend(t)),
          y0 + 0.95 * r * sin(a),
          s * (out - 0.014 + 0.13 * t - 0.032 * t * t + q * sin(bend(t))),
        ]
      }
      // Shadow around each pierced opening follows the curved shield.
      mesh(
        grid(
          2,
          32,
          (u, v) => {
            const px = x + 0.028 + 0.061 * u * cos(TAU * v),
              y = y0 + 0.045 * u * sin(TAU * v)
            return [px, y, s * (cover(px, y) + 0.0012), u, v]
          },
          s < 0,
        ),
        dark,
      )
      const stack = mesh(
        grid(14, 32, (t, v) => [...pipe(t, v * TAU, 0.042 - 0.004 * t), t, v], s < 0),
        exhaust,
      )
      stack.name = 'Exhaust stack'
      stackUV(stack.geometry, j, s)
      pistonPort(stack, pipe(1, 0, 0), 0.034 * Math.sqrt(0.95), [sin(bend(1)), 0, s * cos(bend(1))], {
        aspect: 0.95,
      })
      mesh(
        grid(1, 32, (u, v) => [...pipe(1, v * TAU, 0.038 - 0.004 * u), u, v], s < 0),
        edge,
      )
      mesh(
        grid(
          8,
          32,
          (u, v) => {
            const d = Math.min((u * 8) / 7, 1)
            return [...pipe(1 - 0.38 * d, v * TAU, u === 1 ? 0 : 0.034 + 0.0015 * d), u, v]
          },
          s > 0,
        ),
        black,
      ).name = 'Exhaust bore'
      tube([pipe(0.25, TAU / 4, 0.041), pipe(0.58, TAU / 4, 0.04), pipe(0.985, TAU / 4, 0.038)], 0.0014, edge)
    }
  }
  coolingOutlets(root)
  block([3.935, -0.945, 0], [0.03, 0.19, 0.53], core, 0.05)
  for (let k = -6; k <= 6; k++) rod([3.95, -1.04, k * 0.04], [3.95, -0.85, k * 0.04], 0.003, dark)
}

export function buildP51() {
  const root = new T.Group()
  root.name = 'North American P-51D-15-NA Mustang • Maj. Richard A. Peterson'
  root.position.x = -4.9
  const { mesh, rod } = workshop(root)
  const black = paint('#101112', 0.85, 0.2),
    steel = paint('#8a8d88', 0.36, 0.74)
  for (const s of sides) fuselage(root, s)
  surfaces(root)
  engine(root)
  // Spinner and four Hamilton Standard paddle blades.
  const nose = [
    [0, 0.005],
    [0.02, 0.06],
    [0.05, 0.1],
    [0.1, 0.145],
    [0.2, 0.215],
    [0.3, 0.265],
    [0.4, 0.31],
    [0.5, 0.35],
    [0.58, 0.372],
    [0.645, 0.385],
  ]
  mesh(
    grid(64, spinnerSides, (u, v) => {
      const x = u * 0.645,
        r = section(nose, x)[0]
      return [x, r * sin(v * TAU), r * cos(v * TAU), u, v]
    }),
    p51Spinner(0.645),
  ).name = 'Spinner'
  rod([0.64, 0, 0], [0.65, 0, 0], 0.383, black, 0.383, 84)
  const bladeStart = root.children.length
  const blade = [
    [0.3, 0.07, 0.05, 0],
    [0.4, 0.115, 0.045, 0.004],
    [0.55, 0.14, 0.036, 0.01],
    [0.8, 0.15, 0.028, 0.016],
    [1.1, 0.152, 0.021, 0.016],
    [1.35, 0.148, 0.016, 0.01],
    [1.52, 0.135, 0.012, 0.003],
    [1.62, 0.11, 0.009, -0.004],
    [1.68, 0.065, 0.006, -0.009],
    [1.7, 0.002, 0.001, -0.012],
  ]
  const hs = hamiltonBlade()
  const px = 0.5
  for (let i = 0; i < 4; i++) {
    const a = TAU * (i / 4 + 0.06),
      sn = sin(a),
      cs = cos(a)
    const pt = (x: number, y: number, z: number): P => [x, y * cs - z * sn, z * cs + y * sn]
    mesh(
      grid(
        40,
        32,
        (u, v) => {
          const r = 0.3 + u * 1.4,
            [width, h, d] = section(blade, r)
          const pitch = 0.78 - 0.3 * r,
            q = width * cos(TAU * v),
            n = h * sin(TAU * v)
          return [...pt(px + q * sin(pitch) + n * cos(pitch), r, d + q * cos(pitch) - n * sin(pitch)), u, v]
        },
        true,
      ),
      hs,
    ).name = 'Propeller blade'
  }
  const prop = new T.Group()
  prop.name = 'Propeller'
  prop.add(...root.children.slice(bladeStart))
  root.add(prop)
  // Raked mast for the VHF radio behind the canopy.
  const mast = rod([6.6, 0.54, 0], [6.655, 1.025, 0], 0.032, steel, 0.014, 16)
  mast.scale.z = 0.36
  mast.name = 'Radio mast'
  const foot = rod([6.6, 0.532, 0], [6.604, 0.567, 0], 0.062, black, 0.045, 20)
  foot.scale.z = 0.46
  cockpit(root)
  return root
}
