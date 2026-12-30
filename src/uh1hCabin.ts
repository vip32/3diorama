import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { assemble, type FlightKit } from './flightKit'
import { crewman } from './uh1hCrew'
import { enamel, lacquer } from './uh1hPaint'
import { deposit } from './weathering'

function floorPaint() {
  const p = lacquer(4.09, 2.13, 465, 1969, '#56564e')
  for (const x of [0.5, 1.3, 1.738, 2.24, 2.813, 3.376, 3.85]) p.joint(x, 0, x, 2.13)
  for (const y of [0.123, 0.51, 1.065, 1.62, 2.007]) p.joint(0, y, 4.09, y)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const y = 1.065 + s * (0.236 + i * 0.172)
      for (let j = 0; j < 7; j++) {
        const x = 1.819 + j * 0.329
        p.disk('#474841', x, y, 0.039)
        p.disk('#929187', x, y, 0.028)
        p.disk('#252621', x, y, 0.019)
        p.line('#bbb7a9', x - 0.021, y - 0.006, x + 0.021, y - 0.006, 0.007)
      }
    }
    const y = 1.065 + s * 0.91
    deposit(
      p,
      s,
      [
        [1.68, y, 0.11, 0.08],
        [2.25, y, 0.34, 0.69],
        [2.88, y, 0.29, 0.45],
        [3.6, y, 0.19, 0.05],
      ],
      { kind: 'walkwayWear', colour: [38, 32, 27] },
    )
    for (let i = 0; i < 320; i++)
      p.wear(1.7 + p.random() * 1.69, y + (p.random() - 0.5) * 0.291, 0.62 + p.random() * 0.93)
  }
  return enamel(p, 'Non-slip decking and recessed tie-down rings')
}

// Soundproof blankets around the transmission well and over the cargo
// bay. Diamond quilting is relief in the cloth, not a row of painted lines.
function blankets() {
  const p = lacquer(1.82, 1.413, 405, 1324, '#757567')
  for (let i = -16; i < 22; i++) {
    for (const s of [-1, 1]) {
      const x = i * 0.108
      p.line('#3d3f37ad', x, 0, x + s * 1.41, 1.41, 0.006)
      p.line('#babaac96', x + 0.006, 0, x + 0.006 + s * 1.41, 1.41, 0.004)
      p.metal.beginPath()
      p.metal.moveTo(x, 0)
      p.metal.lineTo(x + s * 1.41, 1.41)
      p.metal.lineWidth = 0.014
      p.metal.strokeStyle = '#30d607'
      p.metal.stroke()
    }
  }
  for (const v of [0.028, 1.385]) p.rivets(0.01, v, 1.8, v, 0.147, 0.009)
  const m = enamel(p, 'Quilted soundproofing')
  m.bumpScale = 0.173
  return m
}

export function cargo(root: T.Group, k: FlightKit) {
  const parts = new T.Group()
  const { mesh, tube, rod, block, oval } = workshop(parts)
  const steel = paint('#7d8079', 0.48, 0.57),
    pipe = paint('#575a4b', 0.64, 0.33)
  const cable = paint('#1c201c', 0.66, 0.08),
    ash = paint('#646558', 0.82, 0.18)
  const canvas = k.cloth.clone()
  canvas.name = 'Olive canvas troop seats'
  canvas.color.set('#596040')
  const liner = blankets()
  // Leave the bottom chin glazing clear ahead of the rudder pedals.
  mesh(
    grid(
      14,
      32,
      (u, v) => {
        const z = (v - 0.5) * 2.136
        const x = 0.564 + 0.402 * (Math.abs(z) / 1.068) ** 2
        return [x + u * (4.624 - x), 0.74, z, (x + u * (4.624 - x) - 0.54) / 4.09, v]
      },
      true,
    ),
    floorPaint(),
  )
  block([2.754, 0.692, 0], [3.52, 0.092, 2.112], ash)
  // The sides of the nose equipment bay are visible through both chin
  // bubbles. Pressed ribs and two rows of lightening holes show on 224.
  const web = new T.Shape()
  web.moveTo(0.081, 1.075)
  web.quadraticCurveTo(0.088, 0.873, 0.219, 0.691)
  web.lineTo(0.642, 0.691)
  web.lineTo(0.642, 1.075)
  web.closePath()
  for (const [y, r, start] of [
    [0.803, 0.031, 0.246],
    [0.967, 0.053, 0.19],
  ]) {
    for (let x = start; x < 0.599; x += 0.129) {
      const hole = new T.Path()
      hole.absarc(x, y, r, 0, 2 * Math.PI, false)
      web.holes.push(hole)
    }
  }
  const rib = new T.ExtrudeGeometry(web, {
    depth: 0.004,
    curveSegments: 10,
    bevelSegments: 1,
    bevelSize: 0.002,
    bevelThickness: 0.002,
  })
  const primer = paint('#898c80', 0.64, 0.24)
  primer.name = 'Perforated chin window webs'
  block([0.407, 0.932, 0], [0.47, 0.369, 0.534], cable, 0.042)
  for (const s of [-1, 1]) {
    const z = 0.329 * s
    mesh(rib, primer, [0, 0, z - 0.002])
    for (const [x, y] of [
      [0.203, 0.731],
      [0.129, 0.88],
      [0.082, 1.055],
    ]) {
      block([(x + 0.64) / 2, y, z], [0.64 - x, 0.015, 0.025], primer, 0.005)
      for (let a = x + 0.027; a < 0.64; a += 0.079)
        rod([a, y, z], [a, y, z + s * 0.016], 0.004, steel, 0.004, 8)
    }
    mesh(
      grid(
        34,
        8,
        (u, v) => {
          const z = 1.068 * u
          const x = 0.564 + 0.402 * u * u
          return [x + 0.012 * v, 0.74 - v * (0.199 - 0.157 * u ** 2), z * s, u, v]
        },
        s > 0,
      ),
      ash,
    )
    block([1.54, 0.776, 1.065 * s], [1.16, 0.116, 0.062], ash)
    tube(
      [
        [0.602, 0.731, 0.08 * s],
        [0.694, 0.725, 0.557 * s],
        [0.841, 0.734, 0.868 * s],
        [0.976, 0.725, 1.061 * s],
      ],
      0.014,
      pipe,
    )
  }
  block([3.32, 2.102, 0], [2.34, 0.073, 2.079], liner)
  block([4.528, 1.388, 0], [0.11, 1.363, 2.015], liner)
  block([3.93, 1.391, 0], [1.103, 1.349, 0.811], liner, 0.084)
  for (const x of [3.403, 4.337]) block([x, 1.894, 0], [0.083, 0.252, 0.835], ash)
  for (const s of [-1, 1]) {
    const z = s * 0.441
    // Socket the seat uprights into the deck and the underside of the liner.
    // The aft seat bow sits forward of its upright and needs a short clevis.
    for (const x of [3.476, 3.978]) {
      rod([x, 0.746, z], [x, 2.059, z], 0.021, pipe)
      for (const [y, sign] of [
        [0.74, 1],
        [2.0655, -1],
      ]) {
        block([x, y + sign * 0.004, z], [0.095, 0.01, 0.066], ash, 0.003)
        rod([x, y, z], [x, y + 0.041 * sign, z], 0.028, steel, 0.025)
        for (const dx of [-0.036, 0.036])
          rod([x + dx, y, z], [x + dx, y + 0.014 * sign, z], 0.006, pipe, 0.006, 6)
      }
    }
    for (const y of [1.207, 1.665]) {
      rod([3.908, y, z], [3.978, y, z], 0.013, pipe)
      rod([3.978, y - 0.018, z], [3.978, y + 0.018, z], 0.025, steel)
    }
    // Folding seats facing outboard on either side of the transmission.
    block([3.69, 1.417, 0.477 * s], [0.477, 0.535, 0.058], canvas, 0.028)
    block([3.69, 1.127, 0.701 * s], [0.486, 0.052, 0.455], canvas, 0.026)
    for (const x of [3.477, 3.908]) {
      tube(
        [
          [x, 1.759, z],
          [x, 1.145, z],
          [x, 1.113, s * 0.568],
          [x, 1.113, s * 0.92],
        ],
        0.016,
        steel,
      )
      rod([x, 0.756, s * 0.48], [x, 1.11, s * 0.88], 0.017, steel)
    }
    const chief = crewman(root, k, s)
    // Keep the other end of the personal lead and the safety tether with
    // this occupant. Fixed jack and overhead rail remain when he is hidden.
    const seat = (x: number, y: number, z: number): P => [
      s * chief.position.z - z,
      y - chief.position.y,
      s * (x - chief.position.x),
    ]
    const personal = workshop(chief)
    block([3.368, 2.042, s * 0.434], [0.087, 0.052, 0.069], pipe, 0.007)
    rod([3.368, 2.018, s * 0.434], [3.368, 2.002, s * 0.434], 0.014, steel)
    personal.tube(
      [
        [0.164, 0.164, 0.119],
        seat(3.53, 1.264, 0.552),
        seat(3.273, 1.461, 0.48),
        seat(3.303, 1.865, 0.445),
        seat(3.368, 2.005, 0.434),
      ],
      0.006,
      cable,
    ).name = 'Interphone extension'
    const tether = new T.CatmullRomCurve3([
      new T.Vector3(0.104, 0.145, s * 0.098),
      new T.Vector3(...seat(3.954, 1.248, 0.49)),
      new T.Vector3(...seat(4.12, 1.412, 0.567)),
      new T.Vector3(...seat(4.113, 1.908, 0.817)),
      new T.Vector3(...seat(4.009, 2.025, 0.9)),
    ])
    const frames = tether.computeFrenetFrames(36, false)
    personal.mesh(
      grid(36, 2, (u, v) => {
        const along = frames.normals[Math.round(36 * u)]
        const p = tether.getPointAt(u).addScaledVector(along, (v - 0.5) * 0.041)
        return [p.x, p.y, p.z, u, v]
      }),
      k.web,
    ).name = 'Safety tether'
    personal.rod(seat(4.009, 2.025, 0.9), seat(4.042, 2.025, 0.9), 0.021, k.web).name = 'Tether loop'
    rod([2.229, 2.025, s * 0.9], [4.061, 2.025, s * 0.9], 0.017, steel)
    for (const x of [2.28, 2.96, 3.786, 4.009]) {
      rod([x, 2.083, 0.9 * s], [x, 1.997, 0.9 * s], 0.021, pipe)
      oval([x, 2.05, 0.661 * s], [0.073, 0.022, 0.054], cable)
      oval([x, 2.04, 0.661 * s], [0.051, 0.023, 0.037], ash)
    }
    block([2.188, 1.391, s * 1.058], [0.114, 1.443, 0.098], pipe)
    rod([2.188, 0.703, s * 1.099], [4.18, 0.703, s * 1.099], 0.023, steel)
    for (const x of [2.272, 3.991]) rod([x, 0.668, s * 1.066], [x, 0.744, s * 1.066], 0.021, steel)
    tube(
      [
        [2.205, 1.074, s * 1.086],
        [2.292, 1.121, s * 1.106],
        [2.295, 1.443, s * 1.106],
        [2.211, 1.493, s * 1.086],
      ],
      0.014,
      pipe,
    )
  }
  // Forward-facing bench and tubular folding frame. Keep an unobstructed
  // aisle between this and the two armoured pilot seats.
  for (const x of [2.865, 3.276]) rod([x, 1.09, -0.958], [x, 1.09, 0.958], 0.023, pipe)
  for (const z of [-0.918, -0.465, 0, 0.465, 0.918]) {
    rod([3.296, 0.746, z], [2.876, 1.09, z], 0.014, steel)
    rod([2.891, 0.746, z], [3.314, 1.11, z], 0.014, steel)
    rod([3.292, 1.086, z], [3.31, 1.71, z], 0.014, steel)
  }
  rod([3.31, 1.704, -0.944], [3.31, 1.704, 0.944], 0.019, pipe)
  for (const z of [-0.692, -0.233, 0.233, 0.692]) {
    block([3.083, 1.111, z], [0.41, 0.036, 0.436], canvas)
    block([3.286, 1.455, z], [0.032, 0.481, 0.434], canvas).rotation.z = -0.064
    for (const d of [-1, 1]) {
      const trail: P[] = [
        [3.259, 1.132, z + d * 0.19],
        [3.146, 1.138, z + d * 0.161],
        [3.038, 1.135, z + d * 0.082],
      ]
      mesh(
        grid(2, 1, (u, v) => {
          const [x, y, a] = trail[Math.round(u * 2)]
          return [x, y, a + 0.043 * (v - 0.5), u, v]
        }),
        k.web,
      )
      block(trail[2], [0.061, 0.012, 0.054], steel, 0.003)
    }
  }
  const group = new T.Group()
  group.name = 'Troop seats, doorway sills and transmission well'
  assemble(group, parts, 1)
  root.add(group)
}
