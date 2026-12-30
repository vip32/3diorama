import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { wing } from './bf109Details'
import { bf109Wing } from './bf109Paint'
import { rlm } from './luftwaffe'

export const span = 4.958

// Cosine spacing keeps a rolled leading edge and a sharp trailing edge.
// Camber lifts the upper surface relative to the lower.
export function foil(u: number, rows: number[][], at: number, face: number, camber = 0) {
  const [front, back, mid, half] = section(rows, at)
  const t = (1 - Math.cos(Math.PI * u)) / 2
  const f = 1.48 * Math.sin(Math.PI * u) * (1 - 0.91 * t)
  return [front + t * (back - front), mid - camber * half + face * half * (1 + face * camber) * f]
}
export const wingSurface = (u: number, z: number, face: number) => foil(u, wing, z, face, 0.18)

const tau = 2 * Math.PI
const { lerp, clamp, smoothstep } = T.MathUtils
const wheelX = 2.61,
  wheelZ = 1.56,
  wellRadius = 0.35
const inlet = 3.046,
  hinge = 3.53,
  inner = 0.47,
  outer = 1.16
const aft = (z: number) => section(wing, z)[1]
function fraction(x: number, z: number) {
  const [le, te] = section(wing, z)
  return Math.acos(clamp(1 - (2 * (x - le)) / (te - le), -1, 1)) / Math.PI
}
const height = (x: number, z: number, f = -1) => wingSurface(fraction(x, z), z, f)[1]
const arc = (n: number, point: (t: number) => P) => Array.from({ length: n + 1 }, (_, i) => point(i / n))

// Inboard wing panels end on the radiator hinges. Ahead of them the
// underside splits either side of the wheel aperture. Its stations follow
// equal angles around the rim, so no intact wing passes over either tyre.
export function wingPanels(root: T.Group, s: number) {
  const { mesh } = workshop(root)
  const skins = [bf109Wing(s, true), bf109Wing(s, false)]
  const stations = [
    ...Array.from({ length: 5 }, (_, i) => (inner * i) / 5),
    ...Array.from({ length: 11 }, (_, i) => lerp(inner, outer, i / 10)),
    ...Array.from({ length: 33 }, (_, i) => wheelZ - wellRadius * Math.cos((Math.PI * i) / 32)),
    ...Array.from({ length: 48 }, (_, i) =>
      lerp(wheelZ + wellRadius, span, Math.sin(((i + 1) * Math.PI) / 96)),
    ),
  ]
  for (const [i, f] of [1, -1].entries()) {
    const rows = stations.map((z) => {
      const blend = smoothstep(z, 2, 3.38)
      const half = f > 0 ? 0 : Math.sqrt(Math.max(0, wellRadius ** 2 - (z - wheelZ) ** 2))
      const split = (x: number) => lerp(fraction(x, z), 0.38, blend)
      return [
        0,
        split(wheelX - half),
        split(wheelX + half),
        lerp(fraction(f > 0 ? hinge : inlet, z), 0.66, blend),
        1,
      ]
    })
    function panel(first: number, last: number, from: number, to: number, n: number) {
      mesh(
        grid(
          n,
          last - first,
          (u, v) => {
            const j = first + Math.round(v * (last - first)),
              z = stations[j]
            const [x, y] = wingSurface(lerp(rows[j][from], rows[j][to], u), z, f)
            return [x, y, s * z, (x - 1.9) / 2.45, z / 5]
          },
          s === f,
        ),
        skins[i],
      ).name = 'Wing'
    }
    const last = rows.length - 1
    panel(0, last, 0, 1, 25)
    panel(0, last, 2, 3, 21)
    panel(0, 5, 3, 4, 26)
    panel(15, last, 3, 4, 26)
  }
  radiator(root, s, skins)
  gear(root, s, skins[1])
  balance(root, s)
}

function gear(root: T.Group, s: number, skin: T.Material) {
  const { mesh, tube, rod } = workshop(root)
  const pale = paint(rlm.blue76),
    lining = paint('#45483e'),
    metal = paint('#6e726d', 0.4, 0.65)
  const rubber = paint('#201f1e', 0.85, 0.04),
    dark = paint('#171a19')
  const y = height(wheelX, wheelZ)
  const at = (u: number, v: number): P => {
    const x = wheelX + wellRadius * Math.cos(tau * u),
      z = wheelZ + wellRadius * Math.sin(tau * u)
    return [x, lerp(height(x, z), height(x, z, 1) - 0.005, v), s * z]
  }
  mesh(
    grid(64, 2, (u, v) => [...at(u, v), u, v], s < 0),
    lining,
  ).name = 'Undercarriage bay'
  tube(
    arc(64, (t) => at(t, 0)),
    0.006,
    pale,
  ).name = 'Wheel well lip'
  // Tilt the wheel plane with the wing. F-1/F-2 equipment sheet, 650 x 150 mm.
  const wheel = new T.Group()
  wheel.position.set(wheelX, y + 0.094, s * wheelZ)
  wheel.rotation.x = -s * 0.095
  root.add(wheel)
  const w = workshop(wheel)
  const tyre = w.mesh(new T.TorusGeometry(0.25, 0.075, 28, 72), rubber)
  tyre.rotation.x = Math.PI / 2
  tyre.name = 'Main tyre'
  w.rod([0, -0.05, 0], [0, 0.049, 0], 0.187, dark, 0.187, 48)
  w.rod([0, -0.055, 0], [0, -0.045, 0], 0.159, lining, 0.159, 48)
  for (const [r, d] of [
    [0.174, -0.045],
    [0.14, -0.055],
    [0.065, -0.055],
  ]) {
    w.mesh(new T.TorusGeometry(r, 0.007, 8, 56), metal, [0, d, 0]).rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      dx = Math.sin(a),
      dz = Math.cos(a)
    w.oval([0.105 * dx, -0.055, 0.105 * dz], [0.018, 0.002, 0.026], dark).rotation.y = a
    w.rod([dx * 0.053, -0.061, dz * 0.053], [dx * 0.053, -0.054, dz * 0.053], 0.006, metal, 0.006, 6)
  }
  w.rod([0, -0.082, 0], [0, -0.046, 0], 0.041, metal, 0.055)
  // The narrow leg cover overhangs the inboard part of the exposed wheel.
  const door = (u: number, v: number): P => {
    const z = lerp(0.414, 1.58, u)
    const x = lerp(2.42, wheelX, u) + (v - 0.5) * (0.204 + 0.153 * smoothstep(u, 0.77, 0.93))
    return [x, height(x, z) - 0.007, s * z]
  }
  mesh(
    grid(
      24,
      8,
      (u, v) => {
        const [x, h, z] = door(u, v)
        return [x, h, z, (x - 1.9) / 2.45, Math.abs(z) / 5]
      },
      s < 0,
    ),
    skin,
  ).name = 'Main leg cover'
  for (const edge of [0, 1]) {
    tube(
      arc(24, (t) => door(t, edge)),
      0.006,
      metal,
    )
    tube(
      arc(8, (t) => door(edge, t)),
      0.006,
      metal,
    )
    for (const t of [0.09, 0.52, 0.79, 0.965]) {
      const [x, h, z] = door(t, edge ? 0.93 : 0.07)
      rod([x, h - 0.002, z], [x, h + 0.005, z], 0.005, metal)
    }
  }
  rod([2.42, height(2.42, 0.414) - 0.005, s * 0.414], [2.61, y + 0.011, s * wheelZ], 0.018, lining)
}

// Report 110, p. 2. A narrow boundary-layer duct runs over the core.
// Its hinged inlet plate separates the two flows. The split exit leaves
// terminate on the actual planform, including the sweep of the trailing edge.
function radiator(root: T.Group, s: number, skins: T.Material[]) {
  const { mesh, rod, tube } = workshop(root)
  const core = paint('#1a1d1b', 0.8),
    frame = paint('#585c56', 0.52, 0.5),
    pale = paint(rlm.blue76)
  const spanAt = (v: number) => lerp(inner, outer, v)
  const upper = (x: number, z: number) =>
    height(x, z, 1) + 0.029 * Math.max(0, (x - hinge) / (aft(z) - hinge))
  const lower = (x: number, z: number) =>
    height(inlet, z) - 0.096 - 0.018 * Math.sin((Math.PI * (x - inlet)) / (hinge - inlet))
  const divider = (x: number, z: number) =>
    lerp(height(inlet, z) - 0.021, upper(x, z) - 0.029, smoothstep(x, inlet, 3.38))
  const cheek = (x: number, z: number, t: number): P => [x, lerp(lower(x, z), upper(x, z), t), s * z]
  const sheet = (
    name: string,
    x0: number,
    x1: number,
    y: (x: number, z: number) => number,
    mat: T.Material,
    up = false,
  ) => {
    mesh(
      grid(
        18,
        10,
        (u, v) => {
          const x = lerp(x0, x1, u),
            z = spanAt(v)
          return [x, y(x, z), s * z, u, v]
        },
        up ? s > 0 : s < 0,
      ),
      mat,
    ).name = name
  }
  sheet('Coolant radiator', inlet, hinge, lower, pale)
  sheet('Boundary layer divider', inlet, hinge, divider, frame, true)
  for (const z of [inner, outer]) {
    const portFace = z === outer ? s > 0 : s < 0
    mesh(
      grid(18, 1, (u, v) => [...cheek(lerp(inlet, hinge, u), z, v), u, v], !portFace),
      pale,
    )
    // Close the adjacent wing bay at the edges of the exit. The upper
    // and lower leaves can still project above and below this fixed rib.
    mesh(
      grid(
        24,
        1,
        (u, v) => {
          const x = lerp(hinge, aft(z), u)
          return [x, height(x, z, v ? 1 : -1), s * z, u, v]
        },
        portFace,
      ),
      frame,
    ).name = 'Radiator end rib'
    rod(cheek(inlet, z, 0), [inlet, height(inlet, z), s * z], 0.009, pale)
  }
  for (const level of [divider, lower]) {
    tube(
      arc(10, (t) => [inlet, level(inlet, spanAt(t)), s * spanAt(t)]),
      0.007,
      pale,
    )
  }
  // Core and fins are set back inside the opening, clear of the bypass.
  const matrix = (v: number, t: number): P => {
    const z = spanAt(v),
      x = 3.362
    return [x, lerp(lower(x, z), divider(x, z), t), s * z]
  }
  mesh(
    grid(10, 1, (u, v) => [...matrix(u, v), u, v], s < 0),
    core,
  ).name = 'Radiator matrix'
  for (let k = 1; k < 38; k++) rod(matrix(k / 38, 0), matrix(k / 38, 1), 0.0025, frame, 0.0025, 6)
  for (const [i, f] of [1, -1].entries()) {
    const leaf = (u: number, v: number): P => {
      const z = spanAt(v),
        x = lerp(hinge, aft(z), u)
      return [x, f > 0 ? upper(x, z) : lerp(lower(hinge, z), height(aft(z), z) - 0.091, u), s * z]
    }
    mesh(
      grid(
        12,
        10,
        (u, v) => {
          const [x, y, z] = leaf(u, v)
          return [x, y, z, (x - 1.9) / 2.45, Math.abs(z) / 5]
        },
        s === f,
      ),
      skins[i],
    ).name = f > 0 ? 'Upper radiator flap' : 'Lower radiator flap'
    for (const v of [0, 1])
      tube(
        arc(12, (t) => leaf(t, v)),
        0.0045,
        frame,
      )
    tube(
      arc(10, (t) => leaf(0, t)),
      0.007,
      frame,
    )
    tube(
      arc(10, (t) => leaf(1, t)),
      0.004,
      frame,
    )
  }
}

function balance(root: T.Group, s: number) {
  const { rod, block, oval, mesh } = workshop(root)
  const pale = paint(rlm.blue76),
    metal = paint('#767a78', 0.42, 0.57)
  const z = 3.59
  const x = aft(z) - 0.231,
    y = height(x, z)
  const base: P = [x, y - 0.002, z * s]
  const tip: P = [x - 0.162, y - 0.125, z * s]
  block(base, [0.079, 0.014, 0.048], pale, 0.006).rotation.z = 0.09
  rod(base, tip, 0.013, metal, 0.009).name = 'Aileron balance arm'
  oval(tip, [0.069, 0.025, 0.025], pale).name = 'Aileron mass balance'
  for (const dx of [-0.027, 0.027]) oval([x + dx, y - 0.01, z * s], [0.005, 0.003, 0.005], metal)
  // Thin, ground-adjustable metal trim tab aft of the fabric trailing edge.
  mesh(
    grid(
      2,
      8,
      (u, v) => {
        const at = lerp(3.91, 4.14, v)
        return [aft(at) - 0.009 + 0.041 * u, height(aft(at), at) - 0.002 * u, s * at, u, v]
      },
      s > 0,
    ),
    pale,
  ).name = 'Aileron trim tab'
}
