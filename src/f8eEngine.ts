import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { variableNozzle } from './jetPower'
import { hotMetal } from './f8eHeat'
import { hull } from './f8eShape'
import { gull } from './f8ePaint'

const { PI, sin, cos } = Math
const tau = 2 * PI

// The two long afterburner cooling scoops sit at ten and two o'clock,
// following the taper of the hot section all the way to the nozzle.
function cooler(root: T.Group, s: number) {
  const { mesh, tube } = workshop(root)
  const finish = paint(gull, 0.51, 0.21)
  const steel = paint('#82817c', 0.4, 0.61)
  const arch = (u: number, v: number, scale = 1): P => {
    const x = 14.661 + 1.267 * u
    const a = 0.83 + 0.312 * (v - 0.5) * scale
    const [, y, z] = hull(x, a / PI, s)
    const r = 0.123 * (1 - u * u) * sin(PI * v) ** 0.57 * scale - 0.002
    return [x, y + r * cos(a), z + s * r * sin(a)]
  }
  mesh(
    grid(32, 26, (u, v) => [...arch(u, v), u, v], s > 0),
    finish,
  ).name = 'Afterburner cooling scoop'
  mesh(
    grid(3, 26, (u, v) => [...arch(0.009 * u, v, 1 - 0.115 * u), u, v], s < 0),
    steel,
  )
  mesh(
    grid(8, 26, (u, v) => [...arch(0.009 + 0.159 * u, v, 0.885 * (1 - u)), u, v], s < 0),
    paint('#262424', 0.74),
  )
  tube(
    Array.from({ length: 27 }, (_, j) => arch(0, j / 26)),
    0.005,
    steel,
  )
}

// NAVWEPS 01-45HHD-1, Fig. 1-9. Eight flap actuators, closed from
// just above idle through military power. Exit radii estimated from
// the recessed nozzle in E. Banon's F-8E(FN) rear view, ARC photo 32.
const outlet = {
  start: 15.611,
  end: 15.956,
  y: 0.2135,
  z: 0,
  cruise: 0.311,
  military: 0.311,
  afterburner: 0.413,
}
const point = (x: number, r: number, a: number): P => [x, outlet.y + r * cos(a), r * sin(a)]
function finish(name: string, colour: string, roughness: number, metalness: number) {
  const mat = paint(colour, roughness, metalness)
  mat.name = name
  return mat
}

// Revolve the folded profiles of rolled edges and heat shields about X.
function turn(profile: number[][], reverse = false) {
  return grid(
    profile.length - 1,
    96,
    (u, v) => {
      const [x, r] = profile[Math.round(u * (profile.length - 1))]
      return [...point(x, r, tau * v), u, v]
    },
    reverse,
  )
}

function flameholder(parts: T.Group) {
  const { mesh, rod } = workshop(parts)
  const recess = finish('J57 turbine shadow', '#131314', 0.84, 0.13)
  const oxide = finish('J57 centrebody', '#48433e', 0.61, 0.45)
  const trough = finish('J57 flameholder channels', '#968673', 0.57, 0.43)
  const edge = finish('J57 flameholder lips', '#b5a994', 0.46, 0.52)
  const strut = finish('J57 flameholder supports', '#796d5e', 0.52, 0.58)
  rod(point(14.02, 0, 0), point(14.04, 0, 0), 0.462, recess, 0.462, 96)
  mesh(
    turn(
      [
        [14.034, 0.174],
        [14.062, 0.168],
        [14.17, 0.116],
        [14.234, 0.104],
        [14.235, 0.088],
      ],
      true,
    ),
    oxide,
  )
  rod(point(14.211, 0, 0), point(14.232, 0, 0), 0.093, recess, 0.09, 48)
  // Recessed guide vanes visible through the annular gutters.
  for (let i = 0; i < 48; i++) {
    mesh(
      grid(4, 3, (u, v) => [
        ...point(14.039 + 0.038 * v, 0.144 + 0.32 * u, (tau * i) / 48 + 0.076 * v + 0.018 * u),
        u,
        v,
      ]),
      oxide,
    )
  }
  // Three concentric flame gutters. Roll both lips round a darker,
  // upstream V so the rings remain open looking forward up the tailpipe.
  for (const [r, w] of [
    [0.159, 0.014],
    [0.265, 0.016],
    [0.36, 0.02],
  ]) {
    mesh(
      turn([
        [14.229, r - w],
        [14.193, r - 0.003],
        [14.193, r + 0.003],
        [14.229, r + w],
      ]),
      trough,
    )
    for (const s of [-1, 1]) {
      const radius = r + s * w
      mesh(
        turn(
          [
            [14.218, radius - s * 0.004],
            [14.228, radius - s * 0.003],
            [14.232, radius],
            [14.23, radius + s * 0.003],
            [14.218, radius + s * 0.003],
          ],
          s < 0,
        ),
        edge,
      )
    }
  }
  // Four radial stays and recessed tie rods from the outer gutter to the liner.
  for (let i = 0; i < 4; i++) {
    const a = tau * (i / 4 - 1 / 16)
    rod(point(14.234, 0.09, a), point(14.234, 0.359, a), 0.013, strut, 0.014, 12)
    rod(point(14.206, 0.36, a), point(14.137, 0.464, a), 0.009, oxide)
    for (const r of [0.159, 0.265, 0.36]) {
      rod(point(14.211, r, a), point(14.245, r, a), 0.017, strut, 0.015, 10)
      rod(point(14.242, r, a), point(14.25, r, a), 0.006, edge, 0.006, 6)
    }
  }
}

function duct(parts: T.Group) {
  const { mesh, rod } = workshop(parts)
  const steel = finish('J57 shroud bands', '#70685e', 0.44, 0.69)
  const overlap = finish('J57 liner seams', '#716359', 0.57, 0.5)
  const seal = finish('J57 fixed nozzle surround', '#313032', 0.62, 0.46)
  const rim = finish('J57 polished edges', '#9a9287', 0.37, 0.72)
  const barrel = (start: number, end: number, r0: number, r1: number, mat: T.Material, inside = false) => {
    mesh(
      grid(
        3,
        96,
        (u, v) => [...point(start + (end - start) * u, r0 + (r1 - r0) * u, v * tau), u, v],
        !inside,
      ),
      mat,
    )
  }
  barrel(15.553, 15.645, 0.523, 0.515, steel)
  barrel(15.63, 16.01, 0.515, 0.4895, seal)
  mesh(
    turn(
      [
        [15.642, 0.516],
        [15.646, 0.518],
        [15.67, 0.515],
        [15.672, 0.51],
      ],
      true,
    ),
    rim,
  )
  mesh(
    turn(
      [
        [15.986, 0.49],
        [15.989, 0.494],
        [16.006, 0.492],
        [16.01, 0.489],
        [16.01, 0.462],
        [16.005, 0.46],
      ],
      true,
    ),
    rim,
  )
  barrel(15.68, 16.01, 0.472, 0.462, seal, true)
  barrel(14.029, 15.68, 0.46, 0.474, hotMetal('liner'), true)
  for (let i = 0; i < 8; i++) {
    const x = 14.264 + i * 0.162
    const r = 0.46 + (0.014 * (x - 14.029)) / 1.651
    mesh(
      turn([
        [x - 0.013, r + 0.001],
        [x - 0.008, r - 0.005],
        [x + 0.004, r - 0.005],
        [x + 0.012, r + 0.001],
      ]),
      overlap,
    )
  }
  // The short corrugated liner leaves overlap one another under a
  // common return. They stop at the hinges of the eight nozzle flaps.
  barrel(15.505, 15.538, 0.476, 0.457, steel, true)
  mesh(
    turn([
      [15.596, 0.474],
      [15.606, 0.442],
      [15.618, 0.442],
      [15.622, 0.474],
    ]),
    steel,
  )
  const shroud = hotMetal('shroud')
  // The eight pivots bridge the rear support ring and the actuator links.
  for (let i = 0; i < 8; i++) {
    const a = (tau * (i + 0.5)) / 8
    rod(point(outlet.start, 0.443, a), point(outlet.start, 0.474, a), 0.009, steel)
  }
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    mesh(
      grid(
        8,
        9,
        (u, v) => {
          const r = 0.518 - 0.024 * u + 0.004 * sin(PI * v)
          return [...point(15.669 + 0.32 * u, r, a + 0.251 * v), u, (i + v) / 24]
        },
        true,
      ),
      shroud,
    )
    mesh(
      grid(6, 9, (u, v) => {
        const r = 0.464 - 0.02 * u + 0.005 * sin(PI * v) + 0.003 * v
        return [...point(15.524 + 0.087 * u, r, a + (tau / 24 + 0.008) * v), u, v]
      }),
      overlap,
    )
    for (const x of [15.707, 15.962]) {
      const r = 0.522 - (x - 15.669) * 0.075
      rod(point(x, r - 0.004, a + 0.121), point(x, r + 0.001, a + 0.121), 0.007, rim, 0.007, 8)
    }
  }
}

function nozzle(pipe: T.Group) {
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const face = hotMetal('flap')
  const seal = finish('J57 sliding seals', '#5f514b', 0.58, 0.49)
  const edge = finish('J57 flap trailing edges', '#b19e88', 0.41, 0.59)
  const link = finish('J57 flap links', '#73685c', 0.4, 0.63)
  const step = tau / 8
  const x = (t: number) => outlet.start + (outlet.end - outlet.start) * t
  const radius = (t: number) => 0.44 + (outlet.cruise - 0.44) * t
  for (let i = 0; i < 8; i++) {
    const angle = (v: number) => step * (i + 0.05 + v * 0.9)
    // The tongue overlaps both adjacent flaps behind their side lips.
    // Two shallow pressed stiffeners cross the hot face of each flap.
    mesh(
      grid(22, 20, (u, v) => {
        const rib = 0.0025 * (Math.exp(-(((u - 0.45) / 0.045) ** 2)) + Math.exp(-(((u - 0.82) / 0.045) ** 2)))
        return [...point(x(u), radius(u) - rib * sin(PI * v), angle(v)), u, (i + v) / 8]
      }),
      face,
    )
    mesh(
      grid(12, 6, (u, v) => {
        const a = step * (i + 0.18 * (v - 0.5))
        return [...point(x(u) - 0.0025, radius(u) + 0.006 + 0.002 * sin(PI * v), a), u, v]
      }),
      seal,
    )
    for (const end of [0, 1]) {
      mesh(
        grid(12, 2, (u, v) => [...point(x(u), radius(u) + 0.008 * v, angle(end)), u, v], !!end),
        seal,
      )
    }
    mesh(
      grid(3, 20, (u, v) => {
        const [dx, dr] = [
          [0, 0],
          [0, 0.004],
          [-0.003, 0.008],
          [-0.013, 0.011],
        ][Math.round(u * 3)]
        return [...point(outlet.end + dx, outlet.cruise + dr, angle(v)), u, v]
      }),
      edge,
    )
    const a = angle(0.5)
    rod(point(x(0), 0.456, a), point(x(0.94), radius(0.94) + 0.019, a), 0.006, link, 0.007, 10)
    rod(point(x(0.94), radius(0.94) + 0.002, a), point(x(0.94), radius(0.94) + 0.024, a), 0.009, link)
    rod(
      point(x(0.94), radius(0.94) + 0.018, a - 0.047),
      point(x(0.94), radius(0.94) + 0.018, a + 0.047),
      0.006,
      edge,
      0.006,
      8,
    )
  }
  const moving = new T.Group()
  moving.name = 'J57 variable nozzle'
  assemble(moving, parts, 1)
  pipe.add(moving)
  variableNozzle(moving, outlet)
}

export function tailpipe(root: T.Group) {
  const pipe = new T.Group()
  pipe.name = 'J57 tailpipe and nozzle'
  const parts = new T.Group()
  flameholder(parts)
  duct(parts)
  assemble(pipe, parts, 1)
  nozzle(pipe)
  root.add(pipe)
  for (const s of [1, -1]) cooler(root, s)
}
