import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { enamel, lacquer } from './uh1hPaint'
import { jeep, recoveredHuey, truckEyes } from './ch47aLoads'

const { PI, sin, cos } = Math
const paintwork = paint('#646342', 0.69, 0.2)
const rim = paint('#77714d', 0.56, 0.31)
const deep = paint('#393c2c', 0.67, 0.24)
const iron = paint('#44433b', 0.48, 0.65)
const steel = paint('#8a8675', 0.41, 0.7)
const black = paint('#1f201f', 0.82, 0.06)
const rope = paint('#756c49', 0.89, 0.038)
const cable = paint('#544f41', 0.57, 0.33)
const ox = 7.23

// All four loads share the bearing on the longitudinal hook. Install
// pivots only in the viewer, after building the alternate payloads.
export function suspendedLoads(aircraft: T.Object3D) {
  const lifts = aircraft.getObjectsByProperty('name', 'Cargo slings and shackles').map((part) => part.parent!)
  for (const lift of lifts) lift.pivot = new T.Vector3(0, 0.245, 0)
  return lifts
}

export function hangLoads(lifts: T.Object3D[], attitude: T.Quaternion, vertical: boolean) {
  if (!lifts.length) return
  const swing = new T.Quaternion()
  if (vertical) {
    // At steep dives an unrestricted swing would drive cargo into the belly.
    // The recovered Huey's tail extends 9.29 m aft, 5.66 m below the bearing.
    // Leave clearance under the hook plane even at full bank. In ZXY order
    // the available drop is reduced by the cosine of the bank angle.
    const pose = new T.Euler().setFromQuaternion(attitude, 'ZXY')
    pose.z = Math.min(pose.z, Math.atan(0.55 * cos(pose.x)))
    swing.setFromEuler(pose).invert()
  }
  for (const lift of lifts) lift.quaternion.copy(swing)
}

// Hook bearing is longitudinal. All load geometry below is relative to
// this vertical. Keep the eye on the hook only when a sling is present.
function rig(root: T.Group) {
  const hardware = new T.Group()
  const { mesh, rod } = workshop(hardware)
  const eye = (p: P, r: number, d: number) => {
    const part = mesh(new T.TorusGeometry(r, d, 9, 28), steel, p)
    part.rotation.y = PI / 2
    return part
  }
  const link = eye([0, 0.176, 0], 0.062, 0.014)
  link.scale.y = 1.5
  eye([0, 0.042, 0], 0.051, 0.012).rotation.y = 0
  rod([0, 0.02, 0], [0, -0.116, 0], 0.034, iron, 0.036)
  // Sling thimbles, tapered swages and straight loaded lines.
  function sling(a: P, b: P, r = 0.014) {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b)
    const pt = (d: number): P =>
      A.clone()
        .lerp(B, d / A.distanceTo(B))
        .toArray()
    rod(a, b, r, cable, r, 10)
    for (const d of [0, A.distanceTo(B) - 0.118]) {
      rod(pt(d), pt(d + 0.118), r * 1.52, steel, r * 1.52, 12)
      for (const band of [0.009, 0.09]) rod(pt(d + band), pt(d + band + 0.013), r * 1.65, iron, r * 1.65, 12)
    }
  }
  return {
    sling,
    eye,
    top: [0, -0.082, 0] as P,
    finish() {
      const moving = new T.Group()
      moving.name = 'Cargo slings and shackles'
      assemble(moving, hardware, 1)
      root.add(moving)
      root.position.x = ox
    },
  }
}

// M2A2 carriage, in travelling position. AWM REL26769 and P01770.007.
// Axle origin, wheels 2.21 m outside, 5.94 m from muzzle to towing lunette.
function howitzer() {
  const group = new T.Group(),
    parts = new T.Group()
  group.name = 'M2A2 · 105 mm howitzer'
  const { mesh, block, rod, tube } = workshop(parts)
  const along = (x: number, y: number, z: number, length: number, r: number, m: T.Material, r2 = r) =>
    rod([x, y, z], [x + length, y, z], r, m, r2, 28)
  const cross = (x: number, y: number, z: number, length: number, r: number, m: T.Material, n = 24) =>
    rod([x, y, z], [x, y, z + length], r, m, r, n)
  cross(0, 0, -1.035, 2.07, 0.103, deep)
  block([0.075, 0.034, 0], [0.55, 0.254, 1.42], paintwork, 0.051)
  rod([0.069, 0.124, 0], [0.069, 0.317, 0], 0.397, deep, 0.34, 40)
  rod([0.069, 0.21, 0], [0.069, 0.229, 0], 0.399, rim, 0.399, 40)
  for (const s of [-1, 1]) {
    const z = s * 0.979
    // Ribbed road tyres and dished split rims with six studs.
    for (const [a, r, t] of [
      [0, 0.407, 0.115],
      [-0.067, 0.431, 0.071],
      [0.067, 0.431, 0.071],
    ]) {
      const tyre = mesh(new T.TorusGeometry(r, t, 14, 60), black, [0, 0, z + a])
      tyre.scale.z = 1.085
    }
    for (const a of [-0.082, -0.041, 0, 0.041, 0.082])
      mesh(new T.TorusGeometry(0.513 - (0.011 * Math.abs(a)) / 0.082, 0.013, 8, 56), black, [0, 0, z + a])
    for (let i = 0; i < 60; i++) {
      const a = (i * PI) / 30
      for (const t of [-1, 1]) {
        mesh(new T.BoxGeometry(0.033, 0.039, 0.068), black, [
          0.487 * cos(a),
          0.487 * sin(a),
          z + 0.083 * t,
        ]).rotation.z = a
      }
    }
    cross(0, 0, z - 0.098, 0.196, 0.306, paintwork, 48)
    mesh(new T.TorusGeometry(0.294, 0.019, 10, 48), rim, [0, 0, z + s * 0.1])
    cross(0, 0, z + s * 0.086, s * 0.033, 0.183, rim, 32)
    cross(0, 0, z + s * 0.115, s * 0.03, 0.082, deep)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      cross(0.235 * cos(a), 0.235 * sin(a), z + 0.095 * s, 0.008 * s, 0.038, black)
      cross(0.129 * cos(a), 0.129 * sin(a), z + 0.113 * s, 0.03 * s, 0.017, steel, 6)
    }
    // Closed box trails taper toward the joined spades. Riveted side
    // plates share the same centreline as the hand grips and brackets.
    const trail = (u: number): P => [0.115 + 3.55 * u, 0.146 - 0.084 * u, s * (0.493 - 0.372 * u)]
    mesh(
      grid(
        9,
        8,
        (u, v) => {
          const [x, y, t] = trail(u)
          const a = PI * (2 * v + 0.25),
            h = 0.159 - 0.08 * u
          const facet = (w: number) => Math.sign(w) * Math.min(1, Math.abs(w) * 1.415)
          return [x, y + h * facet(cos(a)), t + 0.092 * facet(sin(a)), u, v]
        },
        true,
      ),
      paintwork,
    )
    for (const u of [0.05, 0.19, 0.52, 0.76, 0.899, 0.964]) {
      const [x, y, t] = trail(u),
        h = 0.156 - 0.08 * u
      block([x, y, t], [0.06, 2 * h + 0.019, 0.203], deep, 0.008).rotation.y = 0.105 * s
      for (const d of [-0.59, 0.59]) cross(x, y + h * d, t + s * 0.096, 0.017 * s, 0.014, steel, 6)
    }
    for (const u of [0.58, 0.846]) {
      const [x, y, t] = trail(u),
        h = y + 0.145 - 0.08 * u
      tube(
        [
          [x - 0.102, h, t],
          [x - 0.091, h + 0.077, t],
          [x + 0.091, h + 0.077, t],
          [x + 0.102, h, t],
        ],
        0.014,
        rim,
      )
    }
    block([3.602, -0.048, 0.13 * s], [0.443, 0.138, 0.237], deep, 0.015).rotation.z = -0.49
    block([3.761, -0.169, 0.126 * s], [0.079, 0.226, 0.261], paintwork, 0.014).rotation.z = 0.22
    block([0.027, 0.387, 0.271 * s], [0.648, 0.347, 0.126], paintwork, 0.052)
    // The cradle bears on the inner cheeks of the two trunnions.
    cross(0.075, 0.541, 0.141 * s, 0.274 * s, 0.108, deep)
    cross(0.075, 0.541, 0.164 * s, 0.047 * s, 0.121, rim)
    cross(0.075, 0.541, 0.394 * s, 0.032 * s, 0.081, rim)
    // The thin asymmetric wings of the shield fold around the cradle.
    const shape = new T.Shape()
    const outline = [
      [0.173, 0.263],
      [0.231, 1.104],
      [0.4, 1.117],
      [0.41, 0.964],
      [0.81, 0.936],
      [0.847, 0.831],
      [0.818, 0.146],
      [0.557, 0.148],
      [0.536, 0.268],
    ]
    for (const [i, [t, h]] of outline.entries()) i ? shape.lineTo(-s * t, h) : shape.moveTo(-s * t, h)
    shape.closePath()
    const shield = mesh(
      new T.ExtrudeGeometry(shape, { depth: 0.021, bevelEnabled: false }).rotateY(PI / 2),
      paintwork,
      [-0.372, 0, 0],
    )
    shield.rotation.z = -0.102
    block([-0.314, 0.511, s * 0.445], [0.034, 0.857, 0.052], rim, 0.007).rotation.z = -0.1
    rod([-0.33, 0.718, s * 0.663], [0.163, 0.09, s * 0.6], 0.022, deep)
    for (const y of [0.23, 0.434, 0.652, 0.881]) along(-0.395 + y * 0.1, y, s * 0.445, 0.045, 0.013, steel)
    const handwheel = mesh(new T.TorusGeometry(0.142, 0.012, 8, 26), deep, [0.422, 0.394, 0.51 * s])
    handwheel.rotation.y = PI / 2
    along(0.213, 0.394, 0.51 * s, 0.243, 0.027, rim)
    for (let i = 0; i < 3; i++) {
      const a = (2 * PI * i) / 3
      rod([0.422, 0.394, 0.51 * s], [0.422, 0.394 + 0.142 * cos(a), 0.51 * s + 0.142 * sin(a)], 0.009, deep)
    }
    along(0.415, 0.526, 0.51 * s, 0.071, 0.016, iron)
  }
  block([-0.37, -0.07, 0], [0.031, 0.454, 1.22], paintwork, 0.011).rotation.z = -0.07
  block([3.707, 0.059, 0], [0.312, 0.137, 0.42], paintwork, 0.023)
  mesh(new T.TorusGeometry(0.087, 0.027, 10, 28), iron, [3.923, 0.065, 0]).rotation.x = PI / 2
  // Long tube, short recuperator above, open muzzle with a polished lip.
  block([-0.304, 0.496, 0], [2.011, 0.176, 0.307], deep, 0.029)
  along(-1.773, 0.662, 0, 2.378, 0.095, paintwork, 0.157)
  mesh(new T.CylinderGeometry(0.082, 0.083, 0.132, 36, 1, true).rotateZ(PI / 2), rim, [-1.837, 0.662, 0])
  mesh(new T.RingGeometry(0.0525, 0.083, 36).rotateY(PI / 2), steel, [-1.903, 0.662, 0])
  mesh(new T.CylinderGeometry(0.0525, 0.0525, 0.148, 32, 1, true).rotateZ(PI / 2), iron, [-1.833, 0.662, 0])
  along(-1.817, 0.662, 0, 0.014, 0.0525, black)
  along(-1.372, 0.88, 0, 1.861, 0.072, rim, 0.088)
  for (const x of [-1.322, -0.538, 0.203]) {
    block([x, 0.736, 0], [0.093, 0.393, 0.278], paintwork, 0.045)
    along(x - 0.04, 0.88, 0, 0.077, 0.102, deep)
  }
  block([0.578, 0.639, 0], [0.42, 0.352, 0.387], paintwork, 0.042)
  block([0.799, 0.639, 0], [0.048, 0.3, 0.332], iron, 0.018)
  block([0.438, 0.595, 0.255], [0.109, 0.102, 0.176], deep, 0.014)
  rod([0.443, 0.545, 0.333], [0.444, 0.952, 0.333], 0.043, iron)
  cross(0.444, 0.917, 0.315, 0.16, 0.069, rim)
  assemble(group, parts, 1)
  return group
}

function nettedLoad(large: boolean) {
  const group = new T.Group(),
    parts = new T.Group()
  group.name = large ? 'Netted stores' : 'Ammunition net'
  const { mesh, rod, block } = workshop(parts)
  const p = lacquer(1.034, 0.27, 490, 1968, '#787144')
  for (const x of [0.095, 0.936]) p.rect('#3e4135', x, 0, 0.024, 0.27)
  for (const y of [0.014, 0.074, 0.251]) p.joint(0, y, 1.034, y)
  p.text('105 MM', 0.517, 0.161, 0.044, '#dcd196', 0.89)
  p.text('HANDLE WITH CARE', 0.517, 0.215, 0.022, '#dcd196', 0.78)
  const boxed = enamel(p, 'Stencilled ammunition crates')
  const rows = large ? 4 : 3,
    n = large ? 4 : 3
  const side = (n * 0.368) / 2,
    height = rows * 0.285
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) / 2) * 0.368,
        y = 0.192 + 0.285 * i
      block([x, y, 0], [0.355, 0.271, 1.034], i % 2 ? paintwork : rim, 0.012)
      for (const t of [-1, 1]) {
        for (const z of [-0.405, 0.405]) block([x, y, z], [0.361, 0.28, 0.021], deep, 0.003)
        if (j === (t < 0 ? 0 : n - 1))
          mesh(
            grid(
              1,
              1,
              (u, v) => [t * (side - 0.005), y + 0.135 - 0.27 * v, t * (0.5 - u) * 1.034, u, v],
              true,
            ),
            boxed,
          )
        block([x, y, 0.52 * t], [0.242, 0.039, 0.029], deep, 0.009)
        rod([x - 0.073, y - 0.025, 0.537 * t], [x + 0.073, y - 0.025, 0.537 * t], 0.009, rope)
      }
    }
  }
  for (const t of [-1, 1]) block([t * side * 0.74, -0.02, 0], [0.091, 0.074, 1.121], deep, 0.009)
  block([0, 0.018, 0], [2 * side + 0.056, 0.067, 1.122], rim, 0.007)
  // Each rope passes over the bulge of the cases and comes together
  // above the top layer. The crossing sets meet under the wooden base.
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 7; i++) {
      const f = i / 3.5 - 1
      for (const axis of [0, 1]) {
        const at = (d: number, h: number, t: number): P =>
          axis === 0 ? [sign * d * (side + 0.038), h, t * 0.564] : [t * (side + 0.038), h, sign * d * 0.564]
        const path = [
          at(0, -0.079, f),
          at(0.91, -0.071, f),
          at(1.038, 0.082, f),
          at(1.041, height * 0.62, f * 0.95),
          at(1, height + 0.03, f * 0.88),
          at(0.9, height + 0.127, f * 0.8),
          at(0.48, height + 0.36, f * 0.42),
          at(0, height + 0.63, 0),
        ]
        // Piecewise straight cords avoid splines cutting through the load.
        for (let j = 1; j < path.length; j++) rod(path[j - 1], path[j], 0.009, rope, 0.009, 5)
      }
    }
  }
  for (const y of [0.085, height * 0.59, height + 0.053]) {
    for (const s of [-1, 1]) {
      const k = y > height ? 0.979 : 1.04
      const x = k * (side + 0.038),
        z = k * 0.564
      rod([-x, y, s * z], [x, y, s * z], 0.014, cable)
      rod([s * x, y, -z], [s * x, y, z], 0.014, cable)
    }
  }
  rod([0, height + 0.554, 0], [0, height + 0.675, 0], 0.065, iron, 0.033)
  assemble(group, parts, 1)
  return { group, eye: height + 0.66 }
}

export const coralLoad = 'Coral · field battery lift'
export function chinookCargo(root: T.Group) {
  const lift = new T.Group()
  lift.name = coralLoad
  root.add(lift)
  const lines = rig(lift),
    gun = howitzer()
  gun.position.set(-0.39, -3.59, 0)
  gun.rotation.z = -0.075
  gun.updateMatrix()
  const at = (x: number, y: number, z: number): P => new T.Vector3(x, y, z).applyMatrix4(gun.matrix).toArray()
  lift.add(gun)
  const fork: P = [0, -0.61, 0]
  lines.sling(lines.top, fork, 0.021)
  lines.eye(fork, 0.044, 0.013)
  for (const s of [-1, 1]) {
    lines.sling(fork, at(0, 0.039, s * 0.792))
    lines.sling(fork, at(3.38, 0.13, s * 0.15))
  }
  const ammo = nettedLoad(false)
  ammo.group.position.set(0.085, -8.22, 0)
  lift.add(ammo.group)
  const lower: P = [0.085, -4.413, 0]
  for (const s of [-1, 1]) lines.sling(at(0.457, 0.123, s * 0.473), lower)
  lines.sling(lower, [0.085, ammo.group.position.y + ammo.eye, 0], 0.018)
  lines.finish()
}

export function supplyLoad(root: T.Group) {
  const lines = rig(root),
    load = nettedLoad(true)
  load.group.position.y = -4.891
  root.add(load.group)
  lines.sling(lines.top, [0, load.group.position.y + load.eye, 0], 0.022)
  lines.finish()
}

export function jeepLoad(root: T.Group) {
  const lines = rig(root)
  const truck = jeep()
  truck.position.y = -4.71
  root.add(truck)
  for (const s of [-1, 1]) {
    for (const [x, y, z] of truckEyes(s)) lines.sling(lines.top, [x, truck.position.y + y + 0.03, z])
  }
  lines.finish()
}

export function recoveryLoad(root: T.Group) {
  const lines = rig(root)
  const huey = recoveredHuey()
  const mast = new T.Vector3(3.66, 3.015, 0)
  huey.rotation.z = -0.154
  huey.position.set(0, -5.24, 0).sub(mast.applyQuaternion(huey.quaternion))
  root.add(huey)
  lines.sling(lines.top, [0, -5.24, 0], 0.023)
  lines.finish()
}
