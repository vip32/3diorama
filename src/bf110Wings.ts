import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { sheet } from './paint'
import { skin } from './bf110Shape'
import { rlm65, rlm70 } from './bf110Paint'
import {
  aileron,
  chord,
  height,
  hinge,
  joint,
  lead,
  root,
  sheetHeight,
  sheetWidth,
  sheetX,
  slat,
  slot,
  span,
  tip,
} from './bf110WingShape'
import { wingSkin } from './bf110WingPaint'
import { empennage } from './bf110Tail'

const { PI, sin, cos } = Math
const samples = (a: number, b: number, n: number) =>
  Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n)
const intake = { z: 3.24, half: 0.098, depth: 0.022, rows: 12 }
const lamp = { z: 4.135, half: 0.145, depth: 0.061, rows: 16 }
type Cut = typeof intake
const low = (c: Cut) => c.z - c.half
const high = (c: Cut) => c.z + c.half
const stations = [
  ...samples(0, 1.35, 34),
  ...samples(1.35, 2.3, 15),
  ...samples(2.3, joint, 8),
  ...samples(joint, low(intake), 6),
  ...samples(low(intake), high(intake), intake.rows),
  ...samples(high(intake), low(lamp), 10),
  ...samples(low(lamp), high(lamp), lamp.rows),
  ...samples(high(lamp), slat, 3),
  ...samples(slat, aileron, 6),
  ...samples(aileron, tip, 48),
  ...samples(0, 1, 16).map((t) => tip + (span - tip) * sin((PI * t) / 2)),
  span,
]

// Both holes in the port leading edge are cut from actual wing bays.
// Their outer lips and the transparent cover share the exact edge vertices.
const noseBands = [
  ...samples(0, 1, 13).map((t) => intake.depth * t * t),
  ...samples(intake.depth, lamp.depth, 8),
]
const rest = [
  ...samples(0, 1, 9),
  0.982,
  1,
  1.018,
  ...samples(1.06, 2, 27),
  1.984,
  2,
  2.016,
  ...samples(2.055, 3, 15),
  3,
]
function chordLine(row: number, z: number) {
  if (row < noseBands.length) return noseBands[row]
  const u = rest[row - noseBands.length]
  const edge = (slot(z) - lead(z)) / chord(z)
  const pivot = (hinge(z) - lead(z)) / chord(z)
  if (u < 1) return lamp.depth + (edge - lamp.depth) * u
  if (u < 2) return edge + (pivot - edge) * (u - 1)
  return pivot + (1 - pivot) * (u - 2)
}
const lines = stations.map((z) => {
  const n = noseBands.length + rest.length
  return Array.from({ length: n }, (_, i) => chordLine(i, Math.min(z, tip)))
})

// The fillet runs slightly forward of the leading edge and flares over
// the wing root. Each inner vertex terminates just inside the curved shell.
function surface(t: number, at: number, face: number): P {
  let z = at
  if (at < 1.35) {
    const curve = (1 - at / 1.35) ** 2
    const radius = (1 - Math.min(at / 0.67, 1)) ** 3
    for (let k = 0; k < 6; k++) {
      const x = lead(z) + t * chord(z)
      const width = sin(PI * t) ** 0.63
      // The underside blends up into the shallow flat belly, leaving the
      // lower spar surface fair under the centre panel.
      const rise = face > 0 ? 0.085 * radius : 0.063 * (1 - at / 1.35) ** 2
      const y = height(x, z, face) + rise * width
      const edge = x - 0.078 * radius * Math.exp(-t * 18) + 0.067 * radius * t ** 19
      if (k === 5) return [edge, y, z]
      z = at + curve * Math.max(0, skin(edge, y) - 0.018)
    }
  }
  const x = lead(z) + chord(z) * t
  let y = height(x, z, face)
  if (z <= tip) {
    if (z > root) y -= face * 0.008 * Math.max(0, 1 - Math.abs(x - hinge(z)) / 0.014)
    if (z >= slat) y -= face * 0.005 * Math.max(0, 1 - Math.abs(x - slot(z)) / 0.013)
  }
  return [x, y, z]
}

function plane(s: number, face: number) {
  const count = stations.length
  const geo = grid(
    lines[0].length - 1,
    count - 1,
    (u, v) => {
      const row = Math.round(u * (lines[0].length - 1))
      const col = Math.round(v * (count - 1))
      const [x, y, z] = surface(lines[col][row], stations[col], face)
      return [x, y, z * s, (x - sheetX) / sheetWidth, z / sheetHeight]
    },
    face * s > 0,
  )
  if (s > 0) {
    const indices = geo.getIndex()!.array
    const kept: number[] = []
    for (let i = 0; i < indices.length; i += 6) {
      const row = Math.floor(indices[i] / count)
      const col = indices[i] % count
      const cut = (c: Cut) => stations[col] >= low(c) && stations[col] < high(c) && lines[col][row] < c.depth
      if (!cut(intake) && !cut(lamp)) kept.push(...indices.subarray(i, i + 6))
    }
    geo.setIndex(kept)
  }
  return geo
}

function metals() {
  const pale = paint(rlm65, 0.55, 0.21)
  const dark = paint('#15191a', 0.81, 0.12)
  const steel = paint('#5d6260', 0.46, 0.63)
  const bright = paint('#c5c6b7', 0.23, 0.83)
  const olive = paint(rlm70, 0.51, 0.28)
  pale.name = 'RLM 65 fairings'
  dark.name = 'Intake recesses'
  steel.name = 'Wing mechanisms'
  bright.name = 'Lamp reflector and pressure head'
  olive.name = 'Upper wing hardware'
  return { pale, dark, steel, bright, olive }
}
type Finish = ReturnType<typeof metals>

function leadingEdge(parts: T.Group, f: Finish) {
  const { rod, mesh, oval, tube } = workshop(parts)
  const glass = new T.MeshPhysicalMaterial({
    color: '#dde2da',
    roughness: 0.08,
    metalness: 0.18,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    clearcoat: 1,
    side: T.DoubleSide,
  })
  glass.name = 'Port landing light glazing'
  for (const hole of [intake, lamp]) {
    const n = hole === intake ? 13 : noseBands.length
    const spanAt = (u: number) => stations[stations.indexOf(low(hole)) + Math.round(u * hole.rows)]
    const at = (e: number, z: number, face: number): P => surface(noseBands[e] ?? lamp.depth, z, face)
    const back = lead(hole.z) + (hole === lamp ? 0.235 : 0.158)
    const edge = (v: number, face: number) => at(n, spanAt(v), face)
    for (const face of [-1, 1]) {
      const path = Array.from({ length: hole.rows + 1 }, (_, i) => edge(i / hole.rows, face))
      tube(path, hole === lamp ? 0.007 : 0.008, face < 0 ? f.pale : f.olive)
      mesh(
        grid(
          hole.rows,
          3,
          (u, v) => {
            const [x, y, z] = edge(u, face)
            return [x + (back - x) * v, y, z, u, v]
          },
          face < 0,
        ),
        f.dark,
      )
      if (hole === lamp)
        mesh(
          grid(n, hole.rows, (u, v) => [...at(Math.round(n * u), spanAt(v), face), u, v], face > 0),
          glass,
        )
      for (const z of [low(hole), high(hole)]) {
        const points = Array.from({ length: n + 1 }, (_, i) => at(i, z, face))
        tube(points, 0.007, face > 0 ? f.olive : f.pale)
        mesh(
          grid(n, 3, (u, v) => {
            const [x, y] = at(Math.round(u * n), z, face)
            return [x + (back - x) * v, y, z, u, v]
          }),
          f.dark,
        )
      }
    }
    mesh(
      grid(hole.rows, 3, (u, v) => {
        const [, y, z] = edge(u, -1)
        return [back, y + (edge(u, 1)[1] - y) * v, z, u, v]
      }),
      f.dark,
    )
    if (hole === intake) {
      // Seven vertical guides turn the flow inwards to the port DB 601.
      for (let i = 1; i <= 7; i++) {
        const z = low(hole) + (i * hole.half) / 4
        const [x, y] = at(n, z, -1)
        const top = at(n, z, 1)[1]
        mesh(
          grid(8, 3, (u, v) => [
            x + 0.001 + 0.068 * u,
            y + (top - y) * v,
            z - 0.017 * u * u + 0.004 * (1 - v),
            u,
            v,
          ]),
          f.steel,
        )
        rod([x + 0.001, y, z + 0.004], [x + 0.001, top, z], 0.0036, f.steel, 0.0036, 8)
      }
    } else {
      const y = height(lead(hole.z) + 0.037, hole.z, 0)
      mesh(
        grid(44, 14, (u, v) => {
          const a = u * 2 * PI
          return [back - 0.007 - 0.093 * v * v, y + 0.106 * v * cos(a), hole.z + 0.106 * v * sin(a), u, v]
        }),
        f.bright,
      )
      const rim = mesh(new T.TorusGeometry(0.108, 0.007, 8, 44), f.steel, [back - 0.102, y, hole.z])
      rim.rotation.y = PI / 2
      rod([back - 0.004, y, hole.z], [back - 0.089, y, hole.z], 0.021, f.steel, 0.012)
      oval([back - 0.095, y, hole.z], [0.024, 0.018, 0.018], f.bright)
    }
  }
}

// Shallow underwing water radiators immediately outboard of the engines.
// Rounded lower corners lead to the movable exit lip behind each core.
function radiatorSkin() {
  const p = sheet(1.63, 1.52, 362, 11314)
  p.rect(rlm65, 0, 0, 1.63, 1.52)
  for (const z of [0.218, 1.302]) {
    p.joint(0.095, z, 1.536, z)
    p.rivets(0.115, z - 0.019, 1.47, z - 0.019, 0.037)
    p.rivets(0.115, z + 0.019, 1.47, z + 0.019, 0.037)
  }
  for (const x of [0.25, 1.19]) {
    p.joint(x, 0.195, x, 1.325, 0.005)
    p.rivets(x - 0.029, 0.212, x - 0.029, 1.308, 0.034)
  }
  p.joint(1.231, 0.203, 1.231, 1.317, 0.009)
  p.panel(0.379, 0.486, 0.58, 0.536, 0.034)
  for (let i = 0; i < 80; i++) {
    const z = 0.219 + p.random() * 1.08
    p.wear(0.131 + 0.049 * p.random() ** 2, z, 0.49)
    p.stain(1.32, z, 0.286, 0.018, '#47392413')
  }
  const m = p.finish(0.42)
  m.name = 'Cooling fairings and outlet shutters'
  return m
}
function radiator(parts: T.Group, s: number, f: Finish, finish: T.Material) {
  const { mesh, rod } = workshop(parts)
  const centre = 3.332
  const depth = [
    [3.522, 0.015],
    [3.57, 0.087],
    [3.638, 0.136],
    [3.735, 0.172],
    [4.01, 0.196],
    [4.38, 0.191],
    [4.68, 0.176],
    [4.922, 0.183],
  ]
  const underside = (x: number, z: number) => height(x, z, -1)
  const shell = (u: number, v: number, inside: boolean): [number, number, number, number, number] => {
    const a = 2 * v - 1
    const t = Math.abs(a)
    const offset = inside ? 0.009 : 0
    const corner = Math.max(0, Math.min(1, (t - 0.647) / 0.128))
    const wall = Math.max(0, (t - 0.775) / 0.225)
    const dz =
      Math.sign(a) *
      (0.44 * Math.min(1, t / 0.647) + (0.065 - offset) * sin((PI / 2) * corner) + 0.012 * wall)
    const z = centre + dz
    const x0 = 3.657 - 0.131 * wall + 0.032 * (1 - cos(a * 2.7))
    const x = x0 + (4.922 - x0) * u
    const d = section(depth, x)[0]
    const h = (d - offset - (0.065 - offset) * (1 - cos((PI / 2) * corner))) * (1 - wall) - 0.016 * wall
    return [x, underside(x, z) - h, s * z, (x - 3.397) / 1.63, v]
  }
  const strips = 48
  for (const inside of [false, true])
    mesh(
      grid(41, strips, (u, v) => shell(u, v, inside), s < 0 !== inside),
      inside ? f.steel : finish,
    )
  for (const end of [0, 1]) {
    mesh(
      grid(strips, 2, (u, v) => {
        const [x, y, z] = shell(end, u, false)
        const [, yy, zz] = shell(end, u, true)
        return [x, y + (yy - y) * v, z + (zz - z) * v, u, v]
      }),
      f.pale,
    )
  }
  for (const x of [3.939, 4.323]) {
    mesh(
      grid(24, 2, (u, v) => {
        const z = centre - 0.494 + 0.988 * u
        return [x, underside(x, z) - v * 0.19 + 0.004, s * z, u, v]
      }),
      f.dark,
    )
    for (let i = 0; i < 43; i++) {
      const z = centre - 0.471 + (i * 0.942) / 42
      const y = underside(x, z)
      const dx = x + (x < 4 ? -0.009 : 0.009)
      const h = 0.172 - 0.028 * (Math.abs(i - 21) / 21) ** 16
      rod([dx, y, s * z], [dx, y - h, s * z], 0.0037, f.steel, 0.0037, 5)
    }
  }
  for (const z of [centre - 0.322, centre + 0.322]) {
    const x = 4.37
    rod([x, underside(x, z), s * z], [4.82, underside(4.82, z) - 0.164, s * z], 0.008, f.steel)
  }
}
function fittings(parts: T.Group, f: Finish) {
  const { rod, oval, block } = workshop(parts)
  const balance = f.pale.clone()
  balance.name = 'Aileron mass balances'
  // Early T-shaped pressure head slung under the starboard wing.
  const x = 3.809,
    z = 6.586,
    h = height(x, z, -1)
  oval([x, h, -z], [0.078, 0.017, 0.041], f.pale)
  rod([x, h, -z], [x - 0.027, h - 0.165, -z], 0.025, f.pale, 0.012).scale.z = 0.56
  rod([x + 0.065, h - 0.166, -z], [x - 0.169, h - 0.166, -z], 0.013, f.steel, 0.011)
  rod([x - 0.165, h - 0.166, -z], [x - 0.237, h - 0.166, -z], 0.011, f.bright, 0.007)
  rod([x - 0.237, h - 0.166, -z], [x - 0.238, h - 0.166, -z], 0.005, f.dark)
  for (const s of [1, -1]) {
    const red = s > 0
    const glass = paint(red ? '#a21b18' : '#145741', 0.11, 0.22)
    glass.name = red ? 'Port position light' : 'Starboard position light'
    glass.emissive.copy(glass.color).multiplyScalar(0.29)
    const u = 3.616,
      v = 8.072
    const y = height(u, v, 0)
    oval([u, y, s * v], [0.102, 0.045, 0.034], f.steel)
    oval([u - 0.012, y, s * (v + 0.022)], [0.085, 0.041, 0.03], glass)
    for (const z of [4.996, 5.83, 6.693, 7.77]) {
      const x = hinge(z)
      const h = height(x, z, -1)
      oval([x - 0.054, h, s * z], [0.157, 0.034, 0.027], f.pale)
      rod([x - 0.064, h - 0.023, s * z], [x + 0.094, h - 0.02, s * z], 0.012, f.steel)
      rod([x + 0.094, h - 0.02, s * z], [x + 0.104, height(x + 0.104, z, -1) + 0.003, s * z], 0.009, f.pale)
    }
    // Two G48 locations per panel on the C underside assembly drawing.
    // Keep the low hinges and pushrod distinct from the balance arms.
    for (const z of [5.29, 7.205]) {
      const pivot = hinge(z)
      const x = pivot + 0.102
      const y = height(x, z, -1)
      const centre: P = [pivot - 0.157, y - 0.192, s * z]
      const foot: P = [x, y - 0.014, s * z]
      block(foot, [0.105, 0.04, 0.067], balance, 0.009)
      for (const dx of [-0.038, 0.038])
        rod([x + dx, y - 0.032, s * z], [x + dx, y - 0.038, s * z], 0.007, f.steel, 0.007, 6)
      const arm = block(
        [(x + centre[0]) / 2, (foot[1] + centre[1]) / 2, s * z],
        [Math.hypot(x - centre[0], foot[1] - centre[1]), 0.04, 0.029],
        balance,
        0.008,
      )
      arm.rotation.z = Math.atan2(foot[1] - centre[1], x - centre[0])
      oval(centre, [0.099, 0.046, 0.044], balance)
    }
    const at = 6.513
    const pivot = hinge(at)
    const low = height(pivot, at, -1)
    rod([pivot - 0.137, low - 0.014, s * at], [pivot + 0.102, low - 0.113, s * at], 0.009, f.steel)
    rod(
      [pivot + 0.102, low - 0.113, s * at],
      [pivot + 0.178, height(pivot + 0.178, at, -1), s * at],
      0.014,
      f.pale,
    )
    rod(
      [pivot + 0.102, low - 0.113, s * at],
      [pivot + 0.041, height(pivot + 0.041, at, -1), s * at],
      0.012,
      f.pale,
    )
  }
}

export function wings(root: T.Group) {
  const { mesh } = workshop(root)
  const f = metals()
  const parts = new T.Group()
  const radiators = radiatorSkin()
  for (const s of [1, -1]) {
    for (const face of [1, -1])
      mesh(plane(s, face), wingSkin(s, face > 0)).name = s > 0 ? 'Port wing' : 'Starboard wing'
    radiator(parts, s, f, radiators)
  }
  leadingEdge(parts, f)
  fittings(parts, f)
  assemble(root, parts, 1)
  empennage(root)
}
