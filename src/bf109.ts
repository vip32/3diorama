import * as T from 'three'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { exhaustSteel, stackUV } from './paint'
import { pistonPort } from './pistonPower'
import { bodyV, cockpit, hull, length, skin } from './bf109Details'
import { bf109Body, bf109Fin, bf109Tail, spinner70, vdmBlade } from './bf109Paint'

import { foil, wingPanels, wingSurface } from './bf109Wing'
import { cowlAngle, mg17 } from './mg17'

export { foil, span, wingSurface } from './bf109Wing'

const TAU = Math.PI * 2
const sides = [1, -1]

// Fin and rudder by height above the thrust line.
const fin = [
  [0.35, 7.15, 8.81, 0, 0.06],
  [0.6, 7.33, 8.875, 0, 0.058],
  [0.8, 7.474, 8.828, 0, 0.052],
  [0.9, 7.543, 8.796, 0, 0.048],
  [1, 7.614, 8.759, 0, 0.045],
  [1.1, 7.683, 8.708, 0, 0.04],
  [1.2, 7.75, 8.639, 0, 0.035],
  [1.3, 7.826, 8.54, 0, 0.028],
  [1.38, 7.93, 8.4, 0, 0.018],
  [1.42, 8.17, 8.2, 0, 0.004],
]
// The F series dropped the E's struts. The elevator root is cut back
// for the rudder.
const tail = [
  [0, 7.53, 8.46, 0.7, 0.04],
  [0.2, 7.553, 8.459, 0.7, 0.038],
  [0.35, 7.575, 8.5, 0.7, 0.036],
  [0.5, 7.597, 8.486, 0.7, 0.034],
  [0.7, 7.624, 8.486, 0.7, 0.031],
  [0.9, 7.654, 8.439, 0.7, 0.028],
  [1.1, 7.681, 8.417, 0.7, 0.025],
  [1.2, 7.696, 8.405, 0.7, 0.023],
  [1.3, 7.777, 8.13, 0.7, 0.015],
  [1.33, 7.9, 8.07, 0.7, 0.008],
  [1.336, 7.98, 8, 0.7, 0.002],
]
// Radiator housings with a flat face and rounded corners.
function housing(rows: number[][], at: (x: number) => number, x: number, t: number): P {
  const [top, bottom, w] = section(rows, x)
  const sp = (a: number) => Math.sign(a) * Math.abs(a) ** 0.34
  return [x, (top + bottom) / 2 + ((top - bottom) / 2) * sp(Math.sin(t)), at(x) + w * sp(Math.cos(t))]
}

function surfaces(root: T.Group) {
  const { mesh, oval, rod } = workshop(root)
  const stab = [bf109Tail(true), bf109Tail(false)]
  const rudder = [bf109Fin(1), bf109Fin(-1)]
  for (const [i, s] of sides.entries()) {
    mesh(
      grid(
        56,
        44,
        (u, v) => {
          const h = 0.35 + 1.07 * Math.sin((v * Math.PI) / 2)
          const [x, z] = foil(u, fin, h, s)
          return [x, h, z, (x - 7) / 2, (1.5 - h) / 1.2]
        },
        s < 0,
      ),
      rudder[i],
    ).name = 'Fin and rudder'
    wingPanels(root, s)
    for (const face of [1, -1]) {
      mesh(
        grid(
          44,
          28,
          (u, v) => {
            const z = 1.336 * Math.sin((v * Math.PI) / 2)
            const [x, y] = foil(u, tail, z, face)
            return [x, y, s * z, (x - 7.4) / 1.2, z / 1.4]
          },
          s * face > 0,
        ),
        stab[face > 0 ? 0 : 1],
      ).name = 'Tailplane'
    }
    const nav = paint(s > 0 ? '#b02520' : '#178060', 0.18, 0.27)
    nav.emissive.copy(nav.color).multiplyScalar(0.4)
    // The lenses sit on the rounded leading edge, clear of the wing skin.
    const [lightX, lightY] = wingSurface(0, 4.931, 1)
    oval([lightX + 0.012, lightY, s * 4.931], [0.048, 0.017, 0.018], nav).rotation.y = -0.3 * s
  }
  // On the F-2 plan the straight pitot projects 0.39 m from the
  // leading edge, just outboard of the port slat.
  const steel = paint('#8a8d88', 0.36, 0.74)
  const probeZ = 4.5
  const [le, y] = wingSurface(0, probeZ, 1)
  const pitot = (d: number): P => [le - d, y, probeZ]
  rod(pitot(-0.027), pitot(0.016), 0.017, steel, 0.013)
  rod(pitot(0.015), pitot(0.297), 0.011, paint('#828774'), 0.009).name = 'Port pitot tube'
  rod(pitot(0.297), pitot(0.394), 0.006, steel, 0.005)
}

// DB 601 N exhausts. The side elevations of White 10 place the ejectors
// below the thrust line, between the spinner backplate and wing root.
const bankY = -0.148
const bankStart = 0.868,
  bankEnd = 1.992
function ejectors(root: T.Group) {
  const { mesh, tube } = workshop(root)
  const exhaust = exhaustSteel(),
    black = paint('#151414', 0.88, 0.17),
    rim = paint('#67544a', 0.54, 0.57),
    sheet = paint('#98a2a3', 0.58, 0.28)
  // Axial and lateral offsets, half height, and the two components of
  // the transverse radius as each stub turns through the cowl.
  const sections = [
    [0, -0.008, -0.046, 0.042, -0.05, 0],
    [0.2, 0, 0.011, 0.043, -0.04, 0.014],
    [0.46, 0.032, 0.045, 0.045, -0.024, 0.025],
    [0.74, 0.08, 0.066, 0.048, -0.014, 0.025],
    [1, 0.135, 0.086, 0.05, -0.009, 0.022],
  ]
  const round = (n: number) => Math.sign(n) * Math.abs(n) ** 0.61
  for (const s of sides) {
    const edge = (u: number, v: number, depth: number): P => {
      const x = T.MathUtils.lerp(bankStart, bankEnd, u),
        y = bankY + 0.068 * v
      return [x, y, s * (skin(x, y) + depth)]
    }
    // The recess follows the curved sheet all the way to the sixth pipe.
    mesh(
      grid(
        48,
        8,
        (u, v) => {
          const depth = 0.015 * Math.min(1, 24 * Math.min(u, 1 - u), 3 * Math.min(v, 1 - v))
          return [...edge(u, 2 * v - 1, 0.002 - depth), u, v]
        },
        s < 0,
      ),
      black,
    ).name = 'Exhaust recess'
    for (const sign of [-1, 1]) {
      tube(
        Array.from({ length: 19 }, (_, j) => edge(j / 18, sign, 0.004)),
        0.005,
        sheet,
      )
    }
    if (s > 0) {
      // Only the port bank has a turned-down shield under the blower
      // intake. Its return starts behind the first ejector.
      const shield = (u: number, v: number): P => {
        const [x, y, z] = edge(u, 1, 0.003)
        const drop = 0.004 + 0.045 * T.MathUtils.smoothstep(u, 0.15, 0.17)
        const depth = 0.013 + 0.107 * T.MathUtils.smoothstep(u, 0, 0.145)
        return [x, y - drop * Math.max(0, v * 3 - 2), z + depth * Math.min(1, v * 1.5)]
      }
      mesh(
        grid(60, 6, (u, v) => [...shield(u, v), u, v], true),
        sheet,
      ).name = 'Port exhaust deflector'
      tube(
        Array.from({ length: 61 }, (_, j) => shield(j / 60, 1)),
        0.002,
        sheet,
      )
    }
    for (let j = 0; j < 6; j++) {
      const x = 0.941 + 0.176 * j,
        z = skin(x, bankY)
      const pipe = (t: number, v: number, inset = 0, scale = 1): P => {
        const [dx, dz, h, a, b] = section(sections, t)
        const w = scale * round(Math.sin(v * TAU)) * (1 - inset / Math.hypot(a, b))
        return [
          x + dx + a * w,
          bankY - 0.009 * t + (h - inset) * scale * round(Math.cos(v * TAU)),
          s * (z + dz + b * w),
        ]
      }
      const stack = mesh(
        grid(14, 24, (t, v) => [...pipe(t, v), t, v], s > 0),
        exhaust,
      )
      stack.name = 'Exhaust stack'
      stackUV(stack.geometry, j, s)
      mesh(
        grid(1, 24, (u, v) => [...pipe(1, v, 0.003 * u), u, v], s > 0),
        rim,
      ).name = 'Ejector lip'
      mesh(
        grid(5, 24, (u, v) => [...pipe(1 - 0.33 * u, v, 0.003, u === 1 ? 0 : 1), u, v], s > 0),
        black,
      ).name = 'Ejector throat'
      pistonPort(root, pipe(1, 0, 0, 0), 0.03325, [1, -0.05, s * 0.37], { aspect: 0.047 / 0.021 })
    }
  }
}

// DB 601N installation: chin oil cooler, shallow wing radiators, the port
// supercharger intake and six short ejector stacks per side.
function engine(root: T.Group, skins: T.Material[]) {
  const { mesh, block, oval, rod, tube } = workshop(root)
  const pale = paint('#abbec1', 0.6, 0.14)
  const core = paint('#141615', 0.9, 0.3)
  const chin = [
    [1.24, -0.38, -0.5, 0.17],
    [1.35, -0.38, -0.525, 0.19],
    [1.8, -0.4, -0.525, 0.19],
    [2, -0.42, -0.48, 0.12],
  ]
  mesh(
    grid(30, 40, (u, v) => [...housing(chin, () => 0, 1.24 + 0.76 * u, v * TAU), u, v]),
    pale,
  ).name = 'Oil cooler'
  block([1.3, -0.452, 0], [0.04, 0.1, 0.33], core, 0.01)
  tube(
    Array.from({ length: 41 }, (_, i) => housing(chin, () => 0, 1.242, (i * TAU) / 40)),
    0.006,
    pale,
  )
  ejectors(root)
  // Port-side supercharger scoop faired into the cowling.
  const scoop = (x: number, a: number): P => {
    const t = T.MathUtils.clamp((x - 1.75) / 0.65, 0, 1)
    const r = 0.07 - 0.04 * t * t,
      zc = 0.44 - 0.08 * t
    return [x, 0.08 + r * Math.sin(a), zc + r * Math.cos(a)]
  }
  mesh(
    grid(24, 32, (u, v) => {
      const p = scoop(1.75 + 0.65 * u, v * TAU)
      return [...p, p[0] / 9, bodyV(p[0], Math.PI / 2) / 1.9 - (p[1] - 0.08) / 1.9]
    }),
    skins[0],
  ).name = 'Supercharger intake'
  oval([1.76, 0.08, 0.44], [0.004, 0.058, 0.058], core)
  tube(
    Array.from({ length: 41 }, (_, i) => scoop(1.752, (i * TAU) / 40)),
    0.007,
    skins[0],
  )
}

export function buildBf109() {
  const root = new T.Group()
  root.name = 'Messerschmitt Bf 109 F-2 • White 10'
  root.position.x = -4.45
  const { mesh, rod, oval } = workshop(root)
  const steel = paint('#8a8d88', 0.36, 0.74),
    black = paint('#101112', 0.85, 0.2)
  const gun = paint('#1d1f1f', 0.42, 0.7)
  const skins = sides.map(bf109Body)
  for (const [i, s] of sides.entries()) {
    const channel = mg17(root, s, 1.055, 1.586, 0.451, 0.111)
    mesh(
      grid(
        hullRows,
        64,
        (u, v) => {
          const x = 0.48 + u * (length - 0.48)
          const [p, paintY] = hull(x, tailAngle(x, cowlAngle(x, v)), s)
          p[1] = channel(x, p[1], p[2])
          // Return the cowl into the two exhaust slots, below the dark
          // lining and back into the original loft at their rolled edges.
          const margin = Math.min(x - bankStart, bankEnd - x, 0.068 - Math.abs(p[1] - bankY))
          p[2] -= s * 0.025 * T.MathUtils.smoothstep(margin, 0, 0.024)
          return [...p, x / 9, paintY / 1.9]
        },
        s > 0,
      ),
      skins[i],
    ).name = 'Fuselage'
  }
  surfaces(root)
  engine(root, skins)
  // Spinner, hub cannon and three broad VDM blades.
  const nose = [
    [0, 0.012],
    [0.04, 0.09],
    [0.1, 0.16],
    [0.2, 0.235],
    [0.3, 0.28],
    [0.4, 0.308],
    [0.48, 0.318],
  ]
  mesh(
    grid(64, spinnerSides, (u, v) => {
      const x = u * 0.48,
        r = section(nose, x)[0]
      return [x, r * Math.sin(v * TAU), r * Math.cos(v * TAU), u, v]
    }),
    spinner70(0.48, true),
  ).name = 'Spinner'
  rod([-0.03, 0, 0], [0.02, 0, 0], 0.016, gun, 0.016, 20)
  oval([-0.031, 0, 0], [0.002, 0.009, 0.009], black)
  rod([0.476, 0, 0], [0.484, 0, 0], 0.321, black, 0.321, 80)
  const bladeStart = root.children.length
  const blade = [
    [0.24, 0.068, 0.05, 0],
    [0.35, 0.075, 0.048, 0.003],
    [0.58, 0.125, 0.038, 0.012],
    [0.9, 0.145, 0.028, 0.022],
    [1.2, 0.14, 0.019, 0.016],
    [1.38, 0.12, 0.013, 0.005],
    [1.46, 0.085, 0.009, -0.005],
    [1.5, 0.002, 0.001, -0.01],
  ]
  const vdm = vdmBlade()
  for (let i = 0; i < 3; i++) {
    const a = TAU * (i / 3 + 0.08),
      sn = Math.sin(a),
      cs = Math.cos(a)
    const pt = (x: number, y: number, z: number): P => [x, y * cs - z * sn, z * cs + y * sn]
    rod(pt(0.36, 0.2, 0), pt(0.36, 0.3, 0), 0.056, black, 0.054, 32)
    mesh(
      grid(
        34,
        32,
        (u, v) => {
          const r = 0.25 + u * 1.25,
            [width, h, d] = section(blade, r)
          const pitch = 0.72 - 0.36 * r,
            q = width * Math.cos(TAU * v),
            n = h * Math.sin(TAU * v)
          return [
            ...pt(
              0.36 + q * Math.sin(pitch) + n * Math.cos(pitch),
              r,
              d + q * Math.cos(pitch) - n * Math.sin(pitch),
            ),
            u,
            v,
          ]
        },
        true,
      ),
      vdm,
    ).name = 'Propeller blade'
  }
  const prop = new T.Group()
  prop.name = 'Propeller'
  prop.add(...root.children.slice(bladeStart))
  root.add(prop)
  // The F-2 aerial terminates at the fin's leading corner. The separate
  // FuG VII lead runs down and forward to a porcelain fitting just to port.
  const enamel = paint('#3b463a', 0.66, 0.1)
  const ceramic = paint('#d7d1b9', 0.27, 0.05)
  const front: P = [4.24, 1.21, 0]
  const aft: P = [7.903, 1.39, 0]
  oval([4.24, 0.79, 0], [0.049, 0.015, 0.027], enamel)
  rod([4.24, 0.786, 0], front, 0.02, enamel, 0.009)
  rod([7.98, 1.357, 0], aft, 0.017, enamel, 0.009)
  rod(front, aft, 0.0016, black, 0.0016, 8).name = 'Aerial wire'
  const wireAt = (t: number): P => [front[0] + (aft[0] - front[0]) * t, front[1] + (aft[1] - front[1]) * t, 0]
  for (const t of [0.012, 0.979]) rod(wireAt(t), wireAt(t + 0.01), 0.007, ceramic)
  const [foot] = hull(5.89, 0.038, 1)
  const socket: P = [foot[0], foot[1] + 0.029, foot[2]]
  oval(foot, [0.026, 0.012, 0.021], steel)
  rod(foot, socket, 0.015, ceramic, 0.011)
  rod(socket, wireAt(0.514), 0.0016, black, 0.0016, 8).name = 'FuG VII downlead'
  // White tail position light immediately above the rudder's lower bevel.
  oval([8.823, 0.391, 0], [0.042, 0.017, 0.018], paint('#859a9a'))
  oval([8.86, 0.391, 0], [0.012, 0.015, 0.014], paint('#e8e4d3', 0.13, 0.2)).name = 'Tail light'
  tailWheel(root)
  cockpit(root)
  return root
}

// Roll the lower fuselage edges away from the partly retracted tailwheel.
// Sample the pocket on exactly the same stations as the fuselage loft.
const hullRows = 320
function tailAngle(x: number, v: number) {
  const opening = T.MathUtils.smoothstep(x, 7.743, 7.801) * (1 - T.MathUtils.smoothstep(x, 8.094, 8.153))
  return v - Math.max(0, (v - 0.64) / 0.36) * 0.313 * opening
}
function tailWheel(root: T.Group) {
  const { rod, mesh } = workshop(root)
  const steel = paint('#717470', 0.39, 0.68),
    dark = paint('#252927'),
    rubber = paint('#1a1918', 0.83, 0.04)
  const pitch = (length - 0.48) / hullRows
  const i0 = Math.floor((7.743 - 0.48) / pitch)
  const n = Math.ceil((8.153 - 0.48) / pitch) - i0
  for (const s of sides) {
    const rim = (u: number) => {
      const x = 0.48 + (i0 + n * u) * pitch
      return hull(x, tailAngle(x, 1), s)[0]
    }
    mesh(
      grid(
        n,
        2,
        (u, v) => {
          const [x, y, z] = rim(u)
          return [x, v == 0 ? y : 0.328, v === 1 ? 0 : z, u, v]
        },
        s > 0,
      ),
      dark,
    ).name = 'Tailwheel well'
    workshop(root).tube(
      Array.from({ length: n + 1 }, (_, i) => rim(i / n)),
      0.004,
      steel,
    )
    rod([7.849, 0.344, s * 0.058], [7.957, 0.173, s * 0.058], 0.014, steel, 0.011)
    rod([7.957, 0.173, s * 0.06], [7.957, 0.173, s * 0.07], 0.016, dark)
  }
  rod([7.957, 0.173, -0.061], [7.957, 0.173, 0.061], 0.011, steel)
  rod([7.957, 0.173, -0.041], [7.957, 0.173, 0.041], 0.044, steel, 0.044, 24)
  mesh(new T.TorusGeometry(0.09, 0.055, 24, 64), rubber, [7.957, 0.173, 0]).name = 'Tail wheel'
}
