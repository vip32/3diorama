import * as T from 'three'
import { assemble } from './flightKit'
import { paint, workshop, type P } from './geometry'
import { doorStation } from './uh1hDoors'

// No. 9 Squadron RAAF, AWM P05002.025 (parked) and P01951.007 (in flight).
// Model the armament on the existing crew stations. Both guns feed from
// the gunner's left, so one belt hangs between the two receivers.
const pivot = 1.413
const feedZ = 1.297
const axisY = 1.46

function finishes() {
  return {
    gunmetal: paint('#3c4143', 0.46, 0.62),
    dark: paint('#232626', 0.64, 0.3),
    steel: paint('#82837b', 0.41, 0.65),
    guide: paint('#a8aca6', 0.39, 0.6),
    olive: paint('#53563f', 0.63, 0.27),
    rim: paint('#727254', 0.57, 0.3),
    brass: paint('#caa467', 0.4, 0.67),
    copper: paint('#9b6749', 0.48, 0.51),
  }
}
type Finish = ReturnType<typeof finishes>

function gun(finish: Finish) {
  const parts = new T.Group()
  const { mesh, block, tube, rod } = workshop(parts)
  const { dark, gunmetal, steel, guide } = finish
  const y = axisY
  block([0, y, 1.185], [0.072, 0.093, 0.361], gunmetal, 0.007)
  block([0, y + 0.05, 1.223], [0.081, 0.017, 0.276], dark, 0.005)
  block([0, y + 0.061, 1.292], [0.073, 0.011, 0.139], gunmetal, 0.004)
  block([0, y - 0.008, 0.985], [0.063, 0.099, 0.111], dark, 0.009)
  block([0, y - 0.011, 0.934], [0.071, 0.12, 0.018], gunmetal, 0.006)
  block([0, y - 0.058, 1.043], [0.041, 0.034, 0.081], dark, 0.004)
  rod([0, y - 0.051, 1.215], [0, y - 0.051, 1.353], 0.018, dark)
  for (const s of [-1, 1]) {
    for (const z of [1.035, 1.121, 1.177, 1.284, 1.341])
      rod([s * 0.035, y - 0.012, z], [s * 0.04, y - 0.012, z], 0.006, steel, 0.006, 8)
    block([s * 0.029, y + 0.055, 1.123], [0.01, 0.039, 0.042], gunmetal, 0.004)
  }
  rod([-0.038, y + 0.064, 1.116], [0.038, y + 0.064, 1.116], 0.007, steel)
  // The bright curved feed guide is especially visible on A2-377.
  const hood = new T.Shape()
  hood.moveTo(0.032, 0.04)
  hood.lineTo(0.091, 0.04)
  hood.quadraticCurveTo(0.147, 0.04, 0.147, -0.035)
  hood.lineTo(0.142, -0.035)
  hood.quadraticCurveTo(0.142, 0.034, 0.091, 0.034)
  hood.lineTo(0.032, 0.034)
  hood.closePath()
  mesh(new T.ExtrudeGeometry(hood, { depth: 0.094, bevelEnabled: false }), guide, [0, y, feedZ - 0.047])

  rod([0, y, 1.349], [0, y, 1.941], 0.021, gunmetal, 0.012)
  rod([0, y - 0.035, 1.375], [0, y - 0.035, 1.829], 0.014, dark)
  rod([0, y - 0.035, 1.634], [0, y - 0.035, 1.814], 0.017, gunmetal)
  for (const z of [1.384, 1.627, 1.818]) block([0, y - 0.017, z], [0.05, 0.074, 0.02], gunmetal, 0.005)
  // Perforated handguard and open triangular foresight. No M60D ring
  // sight, chute or canvas ejection bag on these paired infantry guns.
  for (const s of [-1, 1]) {
    const x = s * 0.025
    for (const dy of [0.004, -0.038])
      mesh(new T.BoxGeometry(0.006, 0.02, 0.228), gunmetal, [x, y + dy, 1.506])
    for (let i = 0; i <= 11; i++)
      mesh(new T.BoxGeometry(0.006, 0.023, 0.01), gunmetal, [x, y - 0.017, 1.397 + i * 0.02])
  }
  tube(
    [
      [0, y + 0.016, 1.8],
      [0, y + 0.068, 1.827],
      [0, y + 0.015, 1.833],
    ],
    0.005,
    gunmetal,
  )
  rod([0, y, 1.911], [0, y, 1.978], 0.018, gunmetal, 0.016)
  rod([0, y, 1.977], [0, y, 1.979], 0.011, dark)
  const body = new T.Group()
  body.name = 'M60 door gun'
  assemble(body, parts, 1)
  return body
}

function belt(parts: T.Group, finish: Finish, x: number) {
  const { mesh, rod } = workshop(parts)
  const { brass, copper, dark, gunmetal } = finish
  const path = new T.CatmullRomCurve3([
    new T.Vector3(x + 0.076, 1.042, feedZ),
    new T.Vector3(x + 0.09, 1.115, feedZ),
    new T.Vector3(x + 0.124, 1.286, feedZ),
    new T.Vector3(x + 0.121, 1.428, feedZ),
    new T.Vector3(x + 0.098, axisY + 0.009, feedZ),
    new T.Vector3(x + 0.035, axisY + 0.011, feedZ),
  ])
  const count = Math.ceil(path.getLength() / 0.014)
  const link = new T.BoxGeometry(0.013, 0.009, 0.023)
  for (let i = 0; i <= count; i++) {
    const p = path.getPointAt(i / count)
    const t = path.getTangentAt(i / count)
    const at = (z: number): P => [p.x, p.y, p.z + z]
    rod(at(-0.035), at(0.011), 0.006, brass, 0.005, 8)
    rod(at(0.011), at(0.019), 0.005, brass, 0.0038, 8)
    rod(at(0.019), at(0.036), 0.0038, copper, 0.001, 8)
    mesh(link, i % 4 ? dark : gunmetal, at(-0.009)).rotation.z = Math.atan2(t.y, t.x)
  }
}

function cradle(finish: Finish) {
  const parts = new T.Group()
  const { mesh, block, rod } = workshop(parts)
  const { steel, olive, rim, dark, gunmetal, brass } = finish
  const [, seatY, seatZ] = doorStation.position(1)
  const foot = doorStation.foot
  const step = (x: number): P => [x, seatY + foot.y, seatZ - foot.x]
  // The crew's boots stay on the original datum. Tie the step to the
  // cross-members underneath the doorway and carry one post per pair.
  rod(step(-0.26), step(0.26), foot.radius, olive, foot.radius, 24)
  for (const s of [-1, 1]) {
    const x = s * 0.236
    rod(step(x), [x, 0.536, 1.012], 0.029, olive)
    rod(step(x), [x, 0.658, pivot], 0.026, olive)
    rod(step(x), step(s * 0.258), foot.radius + 0.004, rim)
    rod(step(s * 0.259), step(s * 0.271), 0.019, steel, 0.019, 6)
  }
  rod([-0.255, 0.658, pivot], [0.255, 0.658, pivot], 0.035, olive)
  rod([0, 0.65, pivot], [0, 1.333, pivot], 0.023, olive)
  for (const y of [0.667, 0.895, 1.257, 1.303]) rod([0, y, pivot], [0, y + 0.027, pivot], 0.034, gunmetal)
  block([0, 1.348, pivot], [0.286, 0.053, 0.106], olive, 0.007)
  block([0, 1.367, pivot + 0.049], [0.287, 0.071, 0.012], rim, 0.003)
  block([0.081, 0.891, feedZ], [0.455, 0.024, 0.195], olive, 0.004)
  for (const s of [-1, 1]) {
    // Keep the grips coincident with the hand targets used by the crew rig.
    const grip = doorStation.grip(s)
    const local = ([x, y, z]: P): P => [z, y + seatY, seatZ - x]
    const x = grip.start[2]
    rod(local(grip.start), local(grip.end), grip.radius, dark)
    rod(local(grip.end), [x, 1.412, 1.038], grip.radius, gunmetal)
    for (const dx of [-0.032, 0.032]) {
      block([x + dx, 1.395, pivot], [0.012, 0.08, 0.063], gunmetal, 0.003)
      rod([x, 1.416, pivot], [x + 1.4 * dx, 1.416, pivot], 0.009, steel, 0.009, 8)
    }

    // Open steel bins, folded edges, visible top rows and retaining strap.
    const bx = x + 0.081
    block([bx, 0.98, feedZ], [0.19, 0.171, 0.153], olive, 0.006)
    mesh(new T.BoxGeometry(0.181, 0.005, 0.14), dark, [bx, 1.066, feedZ])
    for (const a of [-1, 1]) {
      mesh(new T.BoxGeometry(0.192, 0.016, 0.006), rim, [bx, 1.07, feedZ + a * 0.076])
      mesh(new T.BoxGeometry(0.006, 0.016, 0.15), rim, [bx + a * 0.093, 1.07, feedZ])
      mesh(new T.BoxGeometry(0.009, 0.153, 0.005), rim, [bx + a * 0.086, 0.983, feedZ + 0.078])
    }
    for (let i = -6; i <= 6; i++)
      rod(
        [bx + i * 0.0135, 1.069, feedZ - 0.038],
        [bx + i * 0.0135, 1.069, feedZ + 0.031],
        0.005,
        brass,
        0.004,
        6,
      )
    belt(parts, finish, x)
  }
  block([0.081, 0.955, feedZ + 0.081], [0.405, 0.026, 0.007], rim, 0.002)
  const group = new T.Group()
  group.name = 'Twin pintle and belts'
  assemble(group, parts, 1)
  return group
}

export function addTwinDoorGuns(root: T.Group) {
  const finish = finishes()
  const port = new T.Group()
  const left = gun(finish)
  const right = left.clone()
  left.position.x = doorStation.grip(1).start[2]
  right.position.x = doorStation.grip(-1).start[2]
  port.add(cradle(finish), left, right)
  port.position.x = doorStation.position(1)[0]
  const starboard = port.clone()
  port.name = 'Port twin M60s'
  starboard.name = 'Starboard twin M60s'
  starboard.rotation.y = Math.PI
  root.add(port, starboard)
}
