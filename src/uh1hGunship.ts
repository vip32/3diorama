import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { sheet } from './paint'

// An illustrative fit on 237. Greg Goebel's Avhuey_05.jpg shows a short-cabin
// UH-1C. For the long cabin use the separation visible in AWM P02975.035
// and P05002.025. Both gunship studies share this equipment.
const { cos, sin, PI } = Math

function finishes() {
  return {
    drab: paint('#58593e', 0.64, 0.22),
    edge: paint('#74745a', 0.57, 0.32),
    steel: paint('#7a7a70', 0.43, 0.62),
    alloy: paint('#c0bcab', 0.39, 0.68),
    parker: paint('#393b39', 0.49, 0.54),
    black: paint('#1b1d1c', 0.68, 0.19),
  }
}
type Finishes = ReturnType<typeof finishes>

// Box-section cantilever. The holes in the front and back webs are open
// through the beam, so the sky and cabin remain visible between the flanges.
function beam(parts: T.Group, finish: Finishes, x: number, y: number, end: number) {
  const { mesh, rod } = workshop(parts)
  const web = new T.Shape()
  web.moveTo(0.99, -0.084)
  web.lineTo(end, -0.06)
  web.lineTo(end, 0.06)
  web.lineTo(1.09, 0.089)
  web.lineTo(0.99, 0.02)
  web.closePath()
  for (let z = 1.16; z < end - 0.056; z += 0.117) {
    const hole = new T.Path()
    hole.absarc(z, 0, 0.038, 0, PI * 2, true)
    web.holes.push(hole)
  }
  const plate = new T.ExtrudeGeometry(web, { depth: 0.009, bevelEnabled: false, curveSegments: 8 })
  plate.rotateY(-PI / 2)
  for (const d of [-1, 1]) {
    mesh(plate, finish.drab, [x + d * 0.071 + 0.0045, y, 0])
    const a = d < 0 ? 1.001 : 1.094
    mesh(new T.BoxGeometry(0.154, 0.011, end - a), finish.edge, [
      x,
      y + d * 0.073,
      (a + end) / 2,
    ]).rotation.x = d * Math.atan(0.026 / (end - a))
    rod([x + d * 0.068, y, 1.079], [x + d * 0.086, y, 1.079], 0.017, finish.steel, 0.017, 6)
  }
}

function minigun(finish: Finishes) {
  const group = new T.Group()
  group.name = 'M134 minigun and ammunition feed'
  const parts = new T.Group()
  const { mesh, block, tube, rod } = workshop(parts)
  const { drab, edge, steel, alloy, parker, black } = finish
  const z = 1.803,
    y = 0.739
  // The cantilever sits aft of the lower position light. The short
  // angled neck brings the motor fairing forward of the feed chute.
  beam(parts, finish, 2.556, 0.569, 1.486)
  rod([2.556, 0.569, 1.394], [2.445, 0.779, 1.476], 0.071, drab)
  rod([2.445, 0.844, 1.389], [2.445, 0.844, 1.73], 0.107, drab, 0.099, 28)
  for (const v of [1.409, 1.68]) {
    rod([2.445, 0.844, v], [2.445, 0.844, v + 0.022], 0.109, edge, 0.109, 28)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      const p = (r: number): P => [2.445 + cos(a) * r, 0.844 + sin(a) * r, v + 0.011]
      rod(p(0.106), p(0.115), 0.007, steel, 0.007, 6)
    }
  }
  block([2.445, 0.84, 1.734], [0.174, 0.16, 0.091], drab, 0.021)
  rod([2.443, y, 1.68], [2.443, y, z], 0.052, steel)
  rod([2.251, y, z], [2.579, y, z], 0.079, parker, 0.076, 24)
  rod([2.237, y, z], [2.283, y, z], 0.086, black, 0.086, 24)
  rod([2.57, y, z], [2.626, y, z], 0.078, parker, 0.049, 24)
  rod([2.376, y - 0.057, z + 0.082], [2.587, y - 0.057, z + 0.082], 0.042, parker)
  block([2.441, y + 0.069, z + 0.042], [0.162, 0.084, 0.092], parker, 0.009)
  for (const x of [2.386, 2.49]) {
    rod([x, y + 0.069, z + 0.083], [x, y + 0.069, z + 0.096], 0.011, steel, 0.011, 6)
  }
  // Leave daylight between the six dark barrels. Three short collars
  // interrupt the silhouette, with a bright edge around each dark bore.
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3
    const axis = (x: number): P => [x, y + cos(a) * 0.037, z + sin(a) * 0.037]
    rod(axis(1.676), axis(2.252), 0.011, parker, 0.014, 12)
    rod(axis(1.675), axis(1.691), 0.0117, steel, 0.0117, 12)
    rod(axis(1.674), axis(1.676), 0.008, black, 0.008, 12)
  }
  for (const x of [1.703, 1.814, 2.065]) {
    rod([x, y, z], [x + 0.023, y, z], 0.055, parker, 0.055, 24)
    rod([x, y, z], [x + 0.004, y, z], 0.056, black, 0.056, 24)
  }
  tube(
    [
      [2.438, 0.833, 1.001],
      [2.476, 0.961, 1.417],
      [2.632, 0.874, 1.69],
      [2.561, 0.701, 1.891],
    ],
    0.011,
    black,
  )
  tube(
    [
      [2.481, 0.576, 1.124],
      [2.459, 0.491, 1.37],
      [2.396, 0.533, 1.67],
      [2.469, 0.671, z],
    ],
    0.008,
    black,
  )

  // A pair of strapped chests in the aisle between the cockpit and bench.
  for (const x of [2.395, 2.677]) {
    block([x, 0.865, 0.544], [0.265, 0.25, 0.926], drab, 0.007)
    block([x, 0.996, 0.544], [0.273, 0.025, 0.938], edge, 0.004)
    for (const offset of [-0.099, 0.099])
      mesh(new T.BoxGeometry(0.014, 0.217, 0.012), edge, [x + offset, 0.864, 1.009])
    for (const v of [0.2, 0.817]) mesh(new T.BoxGeometry(0.27, 0.276, 0.036), parker, [x, 0.878, v])
    block([x, 0.943, 1.014], [0.119, 0.071, 0.018], black, 0.004)
  }
  // Broad flexible chute with a dark core between the linked metal ribs.
  const path = new T.CatmullRomCurve3([
    new T.Vector3(2.677, 0.943, 1.014),
    new T.Vector3(2.665, 0.9, 1.208),
    new T.Vector3(2.564, 0.98, 1.566),
    new T.Vector3(2.483, 0.963, 1.801),
    new T.Vector3(2.443, 0.838, 1.856),
  ])
  const n = Math.ceil(path.getLength() / 0.016)
  const core = new T.BoxGeometry(0.086, 0.022, 0.02)
  const link = new T.BoxGeometry(0.093, 0.029, 0.012)
  const axis = new T.Vector3(0, 0, 1)
  for (let i = 0; i <= n; i++) {
    const centre = path.getPointAt(i / n).toArray()
    const direction = path.getTangentAt(i / n)
    mesh(core, black, centre).quaternion.setFromUnitVectors(axis, direction)
    mesh(link, i % 6 ? alloy : steel, centre).quaternion.setFromUnitVectors(axis, direction)
  }
  assemble(group, parts, 1)
  return group
}

// The M158 has seven individual exposed tubes, not a cylindrical outer skin.
// Keep the discoloured metal, narrow clamp shadows and blackened ends on
// the same sheet so the bands line up across the whole bundle.
function tubeFinish() {
  const p = sheet(1.46, 0.25, 640, 158)
  p.rect('#c1bba5', 0, 0, 1.46, 0.25)
  p.metal.fillStyle = '#808ba8'
  p.metal.fillRect(0, 0, 1.46, 0.25)
  for (const x of [0, 0.506, 0.918, 1.46]) {
    for (let i = 0; i < 45; i++) p.stain(x, p.random() * 0.25, 0.03 + 0.08 * p.random(), 0.04, '#41382614')
  }
  const skin = p.finish(0.45)
  skin.name = 'M158 exposed tubes'
  return skin
}

function launcher(finish: Finishes) {
  const group = new T.Group()
  group.name = 'M158 seven-tube rocket pod'
  const parts = new T.Group()
  const { mesh, rod, block, tube } = workshop(parts)
  const { drab, edge, steel, black, parker } = finish
  const z = 1.604,
    y = 0.417
  const skin = tubeFinish()
  // Aft support straddles the original door-gun saddle. Keep the centre
  // free for the crewman's boot support and either door installation.
  for (const x of [3.331, 4.048]) beam(parts, finish, x, 0.569, 1.496)
  block([3.69, 0.614, z], [0.876, 0.116, 0.224], drab, 0.014)
  rod([3.69, 0.701, 1.501], [3.69, 0.701, 1.731], 0.142, drab, 0.142, 32)
  rod([3.69, 0.701, 1.729], [3.69, 0.701, 1.744], 0.129, edge, 0.129, 32)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    const p = (v: number): P => [3.69 + 0.118 * sin(a), 0.701 + 0.118 * cos(a), v]
    rod(p(1.741), p(1.753), 0.008, steel, 0.008, 6)
  }
  for (const x of [3.484, 3.896]) {
    block([x, 0.543, z], [0.075, 0.056, 0.151], steel, 0.008)
    for (const dx of [-0.027, 0.027]) {
      const ring = new T.CylinderGeometry(0.127, 0.127, 0.012, 36, 1, true)
      mesh(ring.rotateZ(PI / 2), steel, [x + dx, y, z])
    }
    const band = new T.CylinderGeometry(0.125, 0.125, 0.058, 36, 1, true)
    mesh(band.rotateZ(PI / 2), parker, [x, y, z])
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * PI) / 3
    const cy = y + (i ? 0.081 * sin(a) : 0),
      cz = z + (i ? 0.081 * cos(a) : 0)
    const axis = (x: number): P => [x, cy, cz]
    mesh(
      grid(
        16,
        18,
        (u, v) => {
          const t = 2 * PI * v
          return [2.978 + u * 1.46, cy + 0.04 * cos(t), cz + 0.04 * sin(t), u, v]
        },
        true,
      ),
      skin,
    )
    rod(axis(2.974), axis(2.991), 0.041, steel, 0.041, 18)
    rod(axis(2.973), axis(2.98), 0.036, black, 0.036, 18)
    rod(axis(2.852), axis(2.977), 0.016, drab, 0.034, 18)
    rod(axis(2.816), axis(2.853), 0.007, steel, 0.016, 12)
    rod(axis(4.429), axis(4.456), 0.041, steel, 0.04, 18)
    rod(axis(4.454), axis(4.457), 0.035, black, 0.035, 18)
  }
  tube(
    [
      [4.06, 0.64, 1.441],
      [4.219, 0.623, 1.56],
      [4.414, 0.557, z],
      [4.45, 0.501, z + 0.041],
    ],
    0.008,
    black,
  )
  assemble(group, parts, 1)
  return group
}

export function addHueyGunship(root: T.Group) {
  const finish = finishes()
  const port = new T.Group()
  port.add(minigun(finish), launcher(finish))
  const starboard = port.clone()
  port.name = 'Port gunship stores'
  starboard.name = 'Starboard gunship stores'
  starboard.scale.z = -1
  root.add(port, starboard)
}
