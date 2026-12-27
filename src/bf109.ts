import * as T from 'three'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { exhaustSteel, stackUV } from './paint'
import { body, bodyV, cockpit, hull, length, skin, wing } from './bf109Details'
import { bf109Body, bf109Fin, bf109Tail, bf109Wing, spinner70, vdmBlade } from './bf109Paint'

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
    for (const face of [1, -1]) {
      mesh(
        grid(
          72,
          60,
          (u, v) => {
            const z = span * Math.sin((v * Math.PI) / 2)
            const [x, y] = wingSurface(u, z, face)
            return [x, y, s * z, (x - 1.9) / 2.45, z / 5]
          },
          s * face > 0,
        ),
        bf109Wing(s, face > 0),
      ).name = 'Wing'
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

// DB 601N installation: chin oil cooler, shallow wing radiators, the port
// supercharger intake and six short ejector stacks per side.
function engine(root: T.Group, skins: T.Material[]) {
  const { mesh, block, oval, rod, tube } = workshop(root)
  const pale = paint('#abbec1', 0.6, 0.14)
  const core = paint('#141615', 0.9, 0.3),
    dark = paint('#232624', 0.7, 0.4)
  const exhaust = exhaustSteel(),
    black = paint('#101112', 0.85, 0.2)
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
  for (const s of sides) {
    const z = s * 1.1
    const bath = [
      [3.14, -0.4, -0.53, 0.26],
      [3.3, -0.4, -0.56, 0.275],
      [3.8, -0.38, -0.56, 0.275],
      [4.1, -0.36, -0.52, 0.27],
    ]
    mesh(
      grid(30, 40, (u, v) => [...housing(bath, () => z, 3.14 + 0.96 * u, v * TAU), u, v]),
      pale,
    ).name = 'Coolant radiator'
    block([3.2, -0.49, z], [0.05, 0.1, 0.5], core, 0.01)
    for (let k = -6; k <= 6; k++)
      rod([3.165, -0.535, z + k * 0.038], [3.165, -0.44, z + k * 0.038], 0.003, dark)
    tube(
      Array.from({ length: 41 }, (_, i) => housing(bath, () => z, 3.142, (i * TAU) / 40)),
      0.006,
      pale,
    )
    // Split exit flap behind the core, trailing slightly open.
    block([4.036, -0.442, z], [0.022, 0.154, 0.517], core, 0.008)
    for (const face of sides) {
      const hinge = -0.44 + 0.079 * face
      rod([4.096, hinge, z - 0.251], [4.096, hinge, z + 0.251], 0.008, dark)
      block([4.173, hinge + 0.009 * face, z], [0.159, 0.012, 0.519], pale, 0.004).rotation.z = 0.12 * face
    }
    // Exhaust stacks emerge from a recessed panel on each side of the cowl.
    block([1.34, -0.05, s * (skin(1.34, -0.05) - 0.016)], [0.86, 0.1, 0.03], black, 0.012)
    for (let j = 0; j < 6; j++) {
      const x = 0.98 + 0.14 * j
      const w = skin(x, -0.05) - 0.01
      const pipe = (t: number, a: number, r: number): P => [
        x + 0.034 * t + 0.018 * r * Math.cos(a),
        -0.05 - 0.008 * t + 0.032 * r * Math.sin(a),
        s * (w + 0.055 * t),
      ]
      const stack = mesh(
        grid(8, 28, (t, v) => [...pipe(t, v * TAU, 1 - 0.1 * t), t, v], s < 0),
        exhaust,
      )
      stack.name = 'Exhaust stack'
      stackUV(stack.geometry, j, s)
      oval(pipe(1, 0, 0), [0.016, 0.028, 0.004], black)
    }
  }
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
  const rubber = paint('#1a1918', 0.8, 0.04),
    gun = paint('#1d1f1f', 0.42, 0.7)
  const skins = sides.map(bf109Body)
  for (const [i, s] of sides.entries()) {
    mesh(
      grid(
        320,
        48,
        (u, v) => {
          const x = 0.48 + u * (length - 0.48)
          const [p, paintY] = hull(x, v, s)
          return [...p, x / 9, paintY / 1.9]
        },
        s > 0,
      ),
      skins[i],
    ).name = 'Fuselage'
    // Cowl MG 17 barrels lying in their troughs.
    const crown = (x: number) => section(body, x)[0]
    rod([0.72, crown(0.72) - 0.026, s * 0.085], [1.08, crown(1.08) - 0.03, s * 0.085], 0.009, gun, 0.011, 10)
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
  // Semi-retractable tail wheel, here locked down.
  rod([8.12, 0.2, 0], [8.2, 0.12, 0], 0.016, steel)
  const wheel = rod([8.2, 0.12, -0.03], [8.2, 0.12, 0.03], 0.085, rubber, 0.085, 28)
  wheel.name = 'Tail wheel'
  cockpit(root)
  return root
}
