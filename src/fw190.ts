import * as T from 'three'
import { foil } from './bf109'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { exhaustSteel, stackUV } from './paint'
import { pistonPort } from './pistonPower'
import { cowlAngle, mg17 } from './mg17'
import { cockpit, fuelAccess, hull, semispan, sideV, skin, wing } from './fw190Details'
import { fw190Body, fw190Fin, fw190Tail, fw190Wing, spinner70, vdmBlade } from './fw190Paint'

const TAU = Math.PI * 2
const sides = [1, -1]
const smooth = T.MathUtils.smoothstep

// Fin and rudder by height above the thrust line. Below the spine only the
// rudder shows. The dorsal root reaches forward along the spine.
const fin = [
  [-0.15, 8.2, 8.26, 0, 0.004],
  [-0.12, 8.18, 8.44, 0, 0.022],
  [-0.05, 8.12, 8.6, 0, 0.032],
  [0.05, 8, 8.7, 0, 0.038],
  [0.2, 7.75, 8.76, 0, 0.045],
  [0.35, 7.3, 8.775, 0, 0.055],
  [0.466, 6.98, 8.775, 0, 0.06],
  [0.52, 7.16, 8.775, 0, 0.058],
  [0.667, 7.34, 8.77, 0, 0.054],
  [0.92, 7.53, 8.74, 0, 0.048],
  [1.1, 7.66, 8.7, 0, 0.042],
  [1.25, 7.73, 8.66, 0, 0.036],
  [1.36, 7.785, 8.59, 0, 0.03],
  [1.42, 7.82, 8.545, 0, 0.024],
  [1.456, 7.87, 8.52, 0, 0.018],
  [1.474, 7.93, 8.33, 0, 0.012],
  [1.487, 8.03, 8.2, 0, 0.006],
  [1.49, 8.12, 8.14, 0, 0.002],
]
const tail = [
  [0, 7.2, 8.12, 0.26, 0.045],
  [0.5, 7.246, 8.119, 0.26, 0.04],
  [1, 7.286, 8.119, 0.26, 0.034],
  [1.4, 7.33, 8.1, 0.26, 0.028],
  [1.6, 7.38, 8.06, 0.26, 0.022],
  [1.72, 7.45, 7.98, 0.26, 0.016],
  [1.8, 7.56, 7.86, 0.26, 0.009],
  [1.84, 7.7, 7.72, 0.26, 0.002],
]

// The large root fillet climbs the fuselage side behind the cowl and runs
// down past the flaps, as in the side view.
function fillet(x: number, z: number) {
  if (z >= 1.05) return 0
  return 0.38 * smooth(x, 1.62, 2.18) * (1 - smooth(x, 3.1, 4.1)) * Math.min(1, ((1.05 - z) / 0.43) ** 2)
}
export function wingSurface(u: number, z: number, face: number) {
  const [x, y] = foil(u, wing, z, face, 0.18)
  return [x, face > 0 ? y + fillet(x, z) : y]
}
// Dense rows near the root, where the fillet curves fastest.
const spanAt = (v: number) =>
  v < 0.3 ? (1.2 * v) / 0.3 : 1.2 + (semispan - 1.2) * Math.sin(((v - 0.3) / 0.7) * (Math.PI / 2))

// Oval fairings on the lower cowl sides, rounded in front and pointed
// behind, standing about 70 mm proud of the cowl.
function ear(x: number, y: number) {
  if (x <= 0.95 || x >= 1.79) return 0
  const front = x < 1.2 ? Math.sqrt(1 - ((1.2 - x) / 0.25) ** 2) : 1
  const rear = x > 1.55 ? (1.79 - x) / 0.24 : 1
  const reach = 0.13 * Math.min(front, rear)
  const r = Math.abs(y + 0.135) / Math.max(reach, 1e-4)
  return 0.07 * Math.min(front, Math.sqrt(rear)) * (1 - smooth(r, 0.4, 1))
}

function surfaces(root: T.Group) {
  const { mesh, oval, rod } = workshop(root)
  const stab = [fw190Tail(true), fw190Tail(false)]
  const rudder = [fw190Fin(1), fw190Fin(-1)]
  for (const [i, s] of sides.entries()) {
    mesh(
      grid(
        56,
        64,
        (u, v) => {
          const h = -0.15 + 1.64 * (1 - (1 - v) ** 1.6)
          const [x, z] = foil(u, fin, h, s)
          return [x, h, z, (x - 6.9) / 2, (1.55 - h) / 1.75]
        },
        s < 0,
      ),
      rudder[i],
    ).name = 'Fin and rudder'
    for (const face of [1, -1]) {
      mesh(
        grid(
          80,
          90,
          (u, v) => {
            const z = spanAt(v)
            const [x, y] = wingSurface(u, z, face)
            return [x, y, s * z, (x - 1.55) / 2.8, z / 5.3]
          },
          s * face > 0,
        ),
        fw190Wing(s, face > 0),
      ).name = 'Wing'
      mesh(
        grid(
          44,
          28,
          (u, v) => {
            const z = 1.84 * Math.sin((v * Math.PI) / 2)
            const [x, y] = foil(u, tail, z, face)
            return [x, y, s * z, (x - 7.15) / 1.05, z / 1.9]
          },
          s * face > 0,
        ),
        stab[face > 0 ? 0 : 1],
      ).name = 'Tailplane'
    }
    const nav = paint(s > 0 ? '#b02520' : '#178060', 0.18, 0.27)
    nav.emissive.copy(nav.color).multiplyScalar(0.4)
    const [lightX, lightY] = wingSurface(0, 5.2, 1)
    oval([lightX + 0.009, lightY, s * 5.2], [0.06, 0.02, 0.023], nav).rotation.y = -0.39 * s
  }
  // Pitot boom ahead of the starboard leading edge.
  const steel = paint('#8a8d88', 0.36, 0.74)
  const z = -2.58,
    [lead] = section(wing, -z)
  const [, y] = wingSurface(0, -z, 1)
  const pitot = (d: number): P => [lead - d, y, z]
  rod(pitot(-0.03), pitot(0.024), 0.021, steel, 0.012)
  rod(pitot(0.022), pitot(0.746), 0.011, paint('#616761'), 0.009).name = 'Starboard pitot boom'
  rod(pitot(0.745), pitot(1.11), 0.0055, steel, 0.0045)
}

// BMW 801 C installation: the cowl lip rolled into the annular intake, the
// fan behind the spinner and the lower exhaust outlets ahead of the wing
// root. The A-1 recess behind the cowl has no cooling slots, unlike the A-2.
function engine(root: T.Group, skins: T.Material[]) {
  const { mesh, oval, rod } = workshop(root)
  const core = paint('#141615', 0.9, 0.3),
    dark = paint('#232624', 0.7, 0.4)
  const fan = paint('#2b2f2d', 0.5, 0.55),
    black = paint('#101112', 0.85, 0.2)
  // Cooling air and the short exhaust stubs share the aft-facing gaps
  // in the cowl. Four outlets on each cheek and a bank beneath the engine.
  const exhaust = exhaustSteel()
  function stub(y: number, z: number, ry: number, rz: number, index: number, side: number) {
    const round = (n: number) => Math.sign(n) * Math.abs(n) ** 0.72
    const sectionAt = (x: number, r: number, a: number): P => {
      // Start the pipes inside the narrower forward cowl, then turn out
      // through the slot. A straight extrusion exposes their cut ends.
      const inset = 0.024 * (1 - smooth(x, 1.764, 1.848))
      return [
        x,
        y + ry * r * round(Math.sin(a)) + (y < 0 ? inset : 0),
        z + rz * r * round(Math.cos(a)) - (y > 0 ? side * inset : 0),
      ]
    }
    const stack = mesh(
      grid(7, 24, (u, v) => {
        // Turn the aft edge inward for a narrow steel lip around the throat.
        const t = Math.min(1, (u * 7) / 6)
        const r = u === 1 ? 0.81 : 1 - 0.08 * t
        return [...sectionAt(1.764 + 0.126 * t, r, v * TAU), u, v]
      }),
      exhaust,
    )
    stack.name = 'Exhaust stack'
    stackUV(stack.geometry, index, side)
    mesh(
      grid(2, 24, (t, v) => [...sectionAt(1.865 + 0.025 * t, Math.min(0.81, t * 1.62), v * TAU), t, v], true),
      black,
    )
    // The side jets turn up and out over the root fillet. The five lower
    // jets follow the underside of the cowl between the wheel wells.
    const flow: P = y > 0 ? [1, 0.15, 0.25 * side] : [1, -0.14, 0.2 * z]
    pistonPort(root, sectionAt(1.89, 0, 0), 0.0235, flow, { aspect: ry / rz })
  }
  for (const [i, s] of sides.entries()) {
    // Rolled lip, scaled from the cowl section at its front edge.
    mesh(
      grid(
        14,
        48,
        (u, v) => {
          const t = Math.PI * u
          const k = 1 - (0.09 * (1 - Math.cos(t))) / 2
          const x = 0.55 - 0.018 * Math.sin(t) + 0.05 * ((1 - Math.cos(t)) / 2) ** 2
          const [[, y, z], paintY] = hull(0.55, v, s)
          return [x, y * k, z * k, x / 9, paintY / 2.15]
        },
        s < 0,
      ),
      skins[i],
    ).name = 'Cowl lip'
    for (let j = 0; j < 4; j++) {
      const y = 0.055 + 0.081 * j
      stub(y, s * (skin(1.89, y) - 0.022), 0.035, 0.022, j, s)
    }
  }
  for (let j = -2; j <= 2; j++) {
    const z = 0.081 * j
    // Follow the curved belly rather than dropping the whole row below it.
    const y = -0.63 + 0.68 * (1 - Math.sqrt(1 - (z / 0.65) ** 2))
    stub(y, z, 0.023, 0.035, j + 2, 1)
  }
  // Dark intake lining, the twelve-bladed fan and the engine face.
  mesh(
    grid(4, spinnerSides, (u, v) => {
      const x = 0.585 + 0.18 * u,
        r = 0.405 + 0.09 * u
      return [x, r * Math.sin(v * TAU), r * Math.cos(v * TAU), u, v]
    }),
    core,
  )
  rod([0.762, 0, 0], [0.77, 0, 0], 0.5, core, 0.5, 64)
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU
    oval([0.758, 0.33 * Math.cos(a), 0.33 * Math.sin(a)], [0.02, 0.07, 0.07], dark)
  }
  rod([0.52, 0, 0], [0.6, 0, 0], 0.12, dark, 0.12, 40)
  rod([0.6, 0, 0], [0.645, 0, 0], 0.13, fan, 0.13, 48)
  // The fan and the propeller have separate shaft speeds. Keep only the
  // twelve vanes in this group so exposure leaves the hub and duct intact.
  const rotor = new T.Group()
  rotor.name = 'BMW 801 cooling fan'
  root.add(rotor)
  const { block } = workshop(rotor)
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU
    const blade = block([0.622, 0.255 * Math.cos(a), 0.255 * Math.sin(a)], [0.01, 0.25, 0.075], fan, 0.004)
    blade.name = 'Cooling fan blade'
    blade.rotation.set(a, 0.6, 0, 'XYZ')
  }
}

export function buildFw190() {
  const root = new T.Group()
  root.name = 'Focke-Wulf Fw 190 A-1 • Hptm. Walter Adolph'
  root.position.x = -4.4
  const { mesh, rod, oval, block } = workshop(root)
  const steel = paint('#8a8d88', 0.36, 0.74),
    black = paint('#101112', 0.85, 0.2)
  const rubber = paint('#1a1918', 0.8, 0.04),
    gun = paint('#1d1f1f', 0.42, 0.7)
  const skins = sides.map(fw190Body)
  for (const [i, s] of sides.entries()) {
    const channel = mg17(root, s, 0.915, 1.622, 0.639, 0.115)
    mesh(
      grid(
        340,
        72,
        (u, v) => {
          const x = 0.55 + u * (8.3 - 0.55)
          const [[px, y, z], paintY] = hull(x, cowlAngle(x, v), s)
          // Cut the cheeks back abruptly behind the cowl lip, then blend
          // into the unvented A-1 panel. The belly outlets sit between the legs.
          const relief = 0.063 * smooth(x, 1.784, 1.827) * (1 - smooth(x, 1.935, 2.38))
          const cheek = relief * smooth(y, -0.038, 0.023) * (1 - smooth(y, 0.331, 0.392))
          const belly = y < 0 ? relief * (1 - smooth(Math.abs(z), 0.195, 0.25)) : 0
          return [px, channel(x, y, z) + belly, z + s * (ear(x, y) - cheek), x / 9, paintY / 2.15]
        },
        s > 0,
      ),
      skins[i],
    ).name = 'Fuselage'
    serviceFittings(root, s, skins[i])
    // Wing-root MG 17 muzzles just ahead of the leading edge.
    const lead = section(wing, 0.94)[0]
    const [, y] = foil(0.25, wing, 0.94, 0, 0.18)
    rod([lead - 0.1, y, s * 0.94], [lead + 0.05, y, s * 0.94], 0.01, gun, 0.012, 10)
    // Steps and the hand hold on the port side only.
    if (s > 0) block([4.3, -0.18, skin(4.3, -0.18) + 0.004], [0.12, 0.05, 0.012], black, 0.004)
  }
  surfaces(root)
  engine(root, skins)
  // Spinner and three broad VDM blades.
  const nose = [
    [0, 0.01],
    [0.04, 0.08],
    [0.1, 0.14],
    [0.2, 0.2],
    [0.3, 0.225],
    [0.4, 0.235],
    [0.52, 0.24],
  ]
  mesh(
    grid(64, spinnerSides, (u, v) => {
      const x = u * 0.52,
        r = section(nose, x)[0]
      return [x, r * Math.sin(v * TAU), r * Math.cos(v * TAU), u, v]
    }),
    spinner70(0.52),
  ).name = 'Spinner'
  rod([0.515, 0, 0], [0.525, 0, 0], 0.238, black, 0.238, 84)
  const bladeStart = root.children.length
  const blade = [
    [0.26, 0.07, 0.05, 0],
    [0.38, 0.08, 0.048, 0.003],
    [0.64, 0.13, 0.038, 0.012],
    [1, 0.15, 0.028, 0.022],
    [1.32, 0.145, 0.019, 0.016],
    [1.52, 0.125, 0.013, 0.005],
    [1.61, 0.09, 0.009, -0.005],
    [1.65, 0.002, 0.001, -0.01],
  ]
  const vdm = vdmBlade()
  for (let i = 0; i < 3; i++) {
    const a = TAU * (i / 3 + 0.08),
      sn = Math.sin(a),
      cs = Math.cos(a)
    const pt = (x: number, y: number, z: number): P => [x, y * cs - z * sn, z * cs + y * sn]
    rod(pt(0.43, 0.19, 0), pt(0.43, 0.28, 0), 0.06, black, 0.058, 32)
    mesh(
      grid(
        34,
        32,
        (u, v) => {
          const r = 0.26 + u * 1.39,
            [width, h, d] = section(blade, r)
          const pitch = 0.74 - 0.32 * r,
            q = width * Math.cos(TAU * v),
            n = h * Math.sin(TAU * v)
          return [
            ...pt(
              0.43 + q * Math.sin(pitch) + n * Math.cos(pitch),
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
  // A-1 hood pulley and the low sloping fin fitting, before the
  // upright mast introduced on the A-4. Keep the two end insulators
  // and their tapered fittings on the taut line between them.
  const porcelain = paint('#d5cebb', 0.3, 0.07)
  const grey = paint('#596061', 0.59, 0.21)
  const axle = 0.949
  rod([3.96, axle, -0.009], [3.96, axle, 0.009], 0.027, black, 0.027, 24)
  for (const s of sides) {
    rod([3.96, axle, s * 0.008], [3.96, axle, s * 0.013], 0.031, grey, 0.031, 24)
    oval([3.96, axle, s * 0.014], [0.006, 0.006, 0.003], steel)
  }
  const front: P = [3.957, axle + 0.027, 0]
  const aft: P = [7.823, 1.445, 0]
  rod(aft, [7.971, 1.466, 0], 0.012, grey, 0.024)
  rod(front, aft, 0.0016, black, 0.0016, 8).name = 'Aerial wire'
  const wireAt = (t: number): P => [front[0] + (aft[0] - front[0]) * t, front[1] + (aft[1] - front[1]) * t, 0]
  for (const [t, direction] of [
    [0.013, 1],
    [0.978, -1],
  ]) {
    rod(wireAt(t), wireAt(t + direction * 0.0045), 0.003, grey, 0.009)
    rod(wireAt(t + direction * 0.006), wireAt(t + direction * 0.012), 0.005, porcelain)
  }
  // The aft position light sits just below the trim tab, level with the stabiliser.
  oval([8.746, 0.26, 0], [0.05, 0.02, 0.019], paint('#93a7aa'))
  rod([8.769, 0.26, 0], [8.788, 0.26, 0], 0.02, steel)
  oval([8.788, 0.26, 0], [0.012, 0.017, 0.017], paint('#e8e4d3', 0.13, 0.2)).name = 'Tail light'
  // Semi-retracted tail wheel in its fork.
  for (const z of [-0.045, 0.045]) rod([7.92, -0.12, z], [8.0, -0.27, z], 0.012, steel)
  const wheel = rod([8, -0.27, -0.035], [8, -0.27, 0.035], 0.175, rubber, 0.175, 32)
  wheel.name = 'Tail wheel'
  rod([8, -0.27, -0.04], [8, -0.27, 0.04], 0.05, steel, 0.05, 20)
  cockpit(root)
  return root
}

// A-1 manual III 02–03. Two closed tank access flaps to starboard, one
// oil filling point on the port armoured ring. Carry the original enamel
// and mottling onto each curved door, with a recessed seam and a hinge.
function serviceFittings(root: T.Group, side: number, enamel: T.Material) {
  const { mesh, tube, rod } = workshop(root)
  const iron = paint('#45433d', 0.57, 0.55),
    steel = paint('#797872', 0.38, 0.72)
  const point = (x: number, y: number, d: number): P => [x, y, side * (skin(x, y) + d)]
  if (side > 0) {
    const x = 0.799,
      y = 0.277
    const cap = (u: number, v: number, d: number): P =>
      point(x + 0.039 * v * Math.cos(u * TAU), y + 0.042 * v * Math.sin(u * TAU), d)
    mesh(
      grid(32, 5, (u, v) => [...cap(u, v, 0.006), u, v], true),
      iron,
    ).name = 'Oil filler cap'
    tube(
      Array.from({ length: 33 }, (_, i) => cap(i / 32, 1, 0.004)),
      0.006,
      steel,
    )
    rod(point(x, y - 0.027, 0.009), point(x, y + 0.027, 0.009), 0.006, steel)
    return
  }
  for (const { x, y } of fuelAccess) {
    const at = (u: number, v: number): P => {
      const round = (t: number) => Math.sign(t) * Math.abs(t) ** 0.78
      return point(x + 0.076 * v * round(Math.cos(u * TAU)), y + 0.042 * v * round(Math.sin(u * TAU)), 0.004)
    }
    mesh(
      grid(40, 5, (u, v) => {
        const [px, py, pz] = at(u, v)
        return [px, py, pz, px / 9, sideV(px, py) / 2.15]
      }),
      enamel,
    ).name = 'Starboard fuel access'
    tube(
      Array.from({ length: 41 }, (_, i) => at(i / 40, 1)),
      0.0045,
      iron,
    )
    rod(point(x - 0.026, y - 0.041, 0.004), point(x + 0.026, y - 0.041, 0.004), 0.005, steel)
    rod(point(x, y + 0.01, 0.002), point(x, y + 0.01, 0.008), 0.01, iron)
    rod(point(x - 0.005, y + 0.01, 0.008), point(x + 0.005, y + 0.01, 0.008), 0.002, steel)
  }
}
