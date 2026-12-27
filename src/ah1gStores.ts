import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { enamel, lacquer } from './uh1hPaint'
import { wingSurface } from './ah1gShape'

const { PI, cos, sin, sqrt } = Math
const iron = paint('#373a39', 0.47, 0.64)
const sleeve = paint('#666762', 0.4, 0.68)
const bright = paint('#b6b5a5', 0.39, 0.64)
const drab = paint('#50513c', 0.61, 0.25)
const dark = paint('#171717', 0.88, 0.07)
const primer = paint('#7a7757', 0.54, 0.29)

// The barrels of the turret gun project through the leather gaiter.
// Only the muzzle cluster can be seen inside the two M18A1 fairings.
function cluster(parts: T.Group, y: number, z: number, nose: number, length: number) {
  const { rod } = workshop(parts)
  for (let i = 0; i < 6; i++) {
    const a = (PI * i) / 3
    const at = (d: number): P => [nose + d, y + 0.032 * cos(a), z + 0.032 * sin(a)]
    rod(at(0), at(length), 0.0105, iron, 0.013, 10)
    rod(at(-0.002), at(0.012), 0.0118, sleeve, 0.0118, 12)
    rod(at(-0.003), at(-0.001), 0.0065, dark, 0.0065, 10)
  }
  for (const d of [0.021, length * 0.68]) {
    rod([nose + d, y, z], [nose + d + 0.017, y, z], 0.048, iron, 0.048, 24)
    rod([nose + d, y, z], [nose + d + 0.003, y, z], 0.049, sleeve, 0.049, 24)
  }
}

// Jack Nemeyer's head-on photograph of 68-17040 shows the light turret,
// right-hand minigun and the larger single bore to the aircraft's left.
function turret(root: T.Group) {
  const group = new T.Group()
  group.name = 'M28A1 chin turret · M134 and M129'
  const parts = new T.Group()
  const { mesh, rod, block } = workshop(parts)
  const w = 2 * PI * 0.402,
    h = 0.462
  const p = lacquer(w, h, 580, 17040, '#b1b09e')
  for (const s of [-1, 1]) {
    const x = w / 2 + s * 0.226
    p.joint(x + s * 0.111, 0.007, x + s * 0.111, h)
    p.rivets(x + s * 0.126, 0.016, x + s * 0.126, h, 0.042, 0.004)
    p.rect('#393931', x - 0.084, 0.056, 0.168, 0.294)
    for (let j = 0; j < 4; j++)
      p.line('#847f6a', x - 0.08, 0.078 + j * 0.012, x + 0.08, 0.078 + j * 0.012, 0.003)
    p.layer('gunResidue', () => {
      for (let j = 0; j < 98; j++)
        p.stain(
          x + s * p.random() ** 2 * 0.343,
          0.258 + (p.random() - 0.5) * 0.177,
          0.056,
          0.026,
          '#271d1412',
        )
    })
  }
  for (const y of [0.022, 0.435]) p.rivets(0, y, w, y, 0.064, 0.0036)
  const skin = enamel(p, 'Weathered turret shroud')
  // The circular turret overlaps a flared lip under the much narrower
  // rounded belly. Roll its edge back into the hull so the side openings
  // stay closed when sighting down across the chin.
  const lip = paint('#953324', 0.54, 0.23)
  mesh(
    grid(
      92,
      8,
      (u, v) => {
        const a = 2 * PI * (u - 0.5),
          r = 0.411 - 0.056 * v
        return [1.2 - r * cos(a), 0.734 + 0.095 * cos(a) + 0.301 * v, r * sin(a), u, v]
      },
      true,
    ),
    lip,
  )
  mesh(
    grid(92, 2, (u, v) => {
      const a = 2 * PI * (u - 0.5),
        r = 0.383 + 0.028 * v
      return [1.2 - r * cos(a), 0.722 + 0.095 * cos(a) + 0.012 * v, r * sin(a), u, v]
    }),
    iron,
  )
  const rows = [
    [0, 0.344, 0.293],
    [0.102, 0.356, 0.366],
    [0.247, 0.403, 0.397],
    [0.79, 0.662, 0.403],
    [1, 0.754, 0.398],
  ]
  mesh(
    grid(
      92,
      23,
      (u, v) => {
        const a = 2 * PI * (u - 0.5),
          [y, r] = section(rows, v)
        return [1.2 - r * cos(a), y + v ** 2 * 0.095 * cos(a), r * sin(a), u, 1 - v]
      },
      true,
    ),
    skin,
  )
  rod([1.2, 0.339, 0], [1.2, 0.351, 0], 0.292, sleeve, 0.31, 56)
  rod([1.2, 0.334, 0], [1.2, 0.34, 0], 0.156, iron, 0.156, 40)
  // Two independently framed slots in the curved face.
  for (const s of [-1, 1]) {
    const z = s * 0.213
    const slot = block([0.861, 0.532, z], [0.039, 0.271, 0.155], dark, 0.019)
    slot.rotation.y = s * 0.54
    for (const edge of [-1, 1]) {
      const zz = z + edge * 0.074
      const x = 1.2 - sqrt(0.407 ** 2 - zz ** 2)
      rod([x, 0.419, zz], [x, 0.68, zz], 0.008, sleeve)
      for (const y of [0.429, 0.654]) rod([x - 0.009, y, zz], [x + 0.011, y, zz], 0.006, bright, 0.006, 6)
    }
    const at = (x: number): P => [x, 0.516, z]
    rod(at(0.787), at(0.968), 0.069, iron, 0.089, 28)
    for (const x of [0.789, 0.804, 0.821, 0.839]) rod(at(x), at(x + 0.007), 0.073, dark, 0.076, 24)
    if (s < 0) cluster(parts, 0.516, z, 0.584, 0.228)
    else {
      rod(at(0.681), at(0.823), 0.043, sleeve, 0.057, 28)
      rod(at(0.659), at(0.704), 0.048, iron, 0.048, 28)
      rod(at(0.657), at(0.667), 0.042, bright, 0.041, 28)
      rod(at(0.655), at(0.659), 0.034, dark, 0.034, 28)
      rod(at(0.654), at(0.656), 0.022, iron, 0.022, 24)
      rod(at(0.653), at(0.655), 0.02, dark, 0.02, 24)
    }
  }
  assemble(group, parts, 1)
  root.add(group)
}

// Both pod finishes wrap from the top, with a second legend on the
// opposite side. Compare the cylindrical M159 with the tapered M18A1.
function podSkin(len: number, r: number, rockets: boolean) {
  const h = 2 * PI * r
  const p = lacquer(len, h, 670, rockets ? 159 : 181, rockets ? '#616044' : '#454738')
  for (const x of rockets
    ? [0.033, 0.277, 0.598, 1.055, len - 0.065]
    : [0.246, 0.478, 0.91, 1.385, len - 0.143]) {
    p.joint(x, 0, x, h)
    p.rivets(x + 0.014, 0, x + 0.014, h, 0.059, 0.003)
    for (let i = 0; i < 12; i++) p.wear(x, p.random() * h, 0.55)
  }
  for (const s of [-1, 1]) {
    const y = h * (0.5 - s * 0.25)
    p.joint(0, y - 0.095, len, y - 0.095)
    p.rivets(0.035, y - 0.082, len - 0.035, y - 0.082, 0.057, 0.003)
    p.text(
      rockets ? 'LAUNCHER  2.75 IN   M159' : 'POD  GUN  7.62 MM   M18A1',
      len * 0.57,
      y + 0.018,
      0.017,
      '#cdc7a0',
      0.79,
      s < 0,
    )
    p.text('LIFT HERE', len * 0.43, y + 0.051, 0.011, '#c7c498', 0.82, s < 0)
    if (!rockets)
      for (let i = 0; i < 8; i++) {
        const x = 0.317 + 0.018 * i
        p.line('#161712', x, y - 0.053, x - 0.009, y + 0.045, 0.011)
        p.line('#777660', x + 0.006, y - 0.053, x - 0.003, y + 0.045, 0.003)
      }
  }
  p.layer('gunResidue', () => {
    for (let j = 0; j < 290; j++) {
      const t = p.random() ** 2
      p.stain(
        rockets && j % 2 ? len - 0.21 * t : 0.31 * t,
        h * p.random(),
        0.03 + p.random() * 0.15,
        0.018,
        '#130f0a19',
      )
    }
  })
  return enamel(p, rockets ? 'M159 launcher skin' : 'M18A1 gun pod skin')
}

function pod(rockets: boolean) {
  const group = new T.Group(),
    parts = new T.Group()
  group.name = rockets ? 'M159 · 19 tubes' : 'M18A1 · minigun pod'
  const { mesh, rod, block } = workshop(parts)
  const len = rockets ? 1.653 : 2.16,
    r = rockets ? 0.201 : 0.158
  const start = -len * 0.5
  const profile = [
    [0, 0.078],
    [0.018, 0.097],
    [0.081, 0.129],
    [0.21, 0.154],
    [0.333, r],
    [1.683, r],
    [1.827, 0.149],
    [2.012, 0.11],
    [2.13, 0.061],
    [len, 0.036],
  ]
  mesh(
    grid(
      rockets ? 4 : 82,
      48,
      (u, v) => {
        const radius = rockets ? r : section(profile, len * u)[0],
          a = 2 * PI * v
        return [start + len * u, radius * cos(a), radius * sin(a), u, v]
      },
      true,
    ),
    podSkin(len, r, rockets),
  )
  const axis = (x: number): P => [x, 0, 0]
  if (rockets) {
    // M159 has two perforated bulkheads. Recess the loaded tips behind
    // individual metallic lips. Stagger the five rows 3/4/5/4/3.
    const face = new T.Shape()
    face.absarc(0, 0, 0.2, 0, 2 * PI, false)
    const holes: P[] = []
    for (let i = -2; i <= 2; i++) {
      const n = 5 - Math.abs(i)
      for (let j = 0; j < n; j++) {
        const z = (j - (n - 1) / 2) * 0.076,
          y = (i * 0.076 * sqrt(3)) / 2
        const bore = new T.Path()
        bore.absarc(-z, y, 0.035, 0, 2 * PI, true)
        face.holes.push(bore)
        holes.push([0, y, z])
      }
    }
    const plate = new T.ShapeGeometry(face, 12).rotateY(PI / 2)
    for (const sign of [-1, 1]) {
      const end = (sign * len) / 2
      mesh(plate, sign < 0 ? bright : sleeve, axis(end))
      mesh(
        new T.CylinderGeometry(0.204, 0.204, 0.032, 48, 1, true).rotateZ(PI / 2),
        sleeve,
        axis(end - sign * 0.02),
      )
      for (const [, y, z] of holes) {
        const at = (d: number): P => [end - sign * d, y, z]
        mesh(new T.CylinderGeometry(0.035, 0.035, 0.041, 20, 1, true).rotateZ(PI / 2), iron, at(0.0205))
        rod(at(0.034), at(0.039), 0.035, dark, 0.035, 20)
        if (sign < 0) rod(at(0.014), at(0.032), 0.007, drab, 0.026, 14)
        else rod(at(0.025), at(0.03), 0.013, iron, 0.021, 12)
      }
    }
  } else {
    rod(axis(start + 0.091), axis(start + 0.097), 0.118, dark, 0.118, 36)
    mesh(new T.CylinderGeometry(0.079, 0.079, 0.097, 32, 1, true).rotateZ(PI / 2), iron, axis(start + 0.047))
    cluster(parts, 0, 0, start + 0.018, 0.093)
    rod(axis(len / 2 - 0.012), axis(len / 2 + 0.002), 0.055, iron, 0.035, 32)
    block([-0.308, -0.159, 0.006], [0.192, 0.02, 0.094], iron, 0.007)
    for (const x of [-0.358, -0.286]) block([x, -0.169, 0.006], [0.055, 0.005, 0.075], dark, 0.002)
  }
  assemble(group, parts, 1)
  return group
}

// The inboard rack hangs lower in Nemeyer’s front view. Use the same
// contact plane for both pod radii and keep the inner launcher off the skid.
const rackHeight = (outer: boolean) => (outer ? 1.087 : 0.939)
function mounts(root: T.Group, outer: boolean) {
  const parts = new T.Group()
  const { rod, block, mesh, tube } = workshop(parts)
  for (const side of [-1, 1]) {
    const z = side * (outer ? 1.345 : 0.877)
    const at = (u: number) => wingSurface(z, u, false)
    const x = at(0.49)[0]
    const top = rackHeight(outer)
    const f = at(0.21),
      b = at(0.77)
    const shape = new T.Shape()
    shape.moveTo(f[0] - 0.093, top + 0.033)
    shape.lineTo(f[0], f[1] + 0.016)
    for (let i = 1; i <= 16; i++) {
      const [a, h] = at(0.21 + (i * 0.56) / 16)
      shape.lineTo(a, h + 0.016)
    }
    shape.lineTo(b[0] + 0.055, top + 0.033)
    shape.closePath()
    mesh(new T.ExtrudeGeometry(shape, { depth: 0.076, bevelEnabled: false }), drab, [0, 0, z - 0.038])
    block([x, top + 0.033, z], [0.547, 0.062, 0.1], iron, 0.012)
    for (const d of [-1, 1]) {
      const a = x + d * 0.178
      block([a, top + 0.033, z], [0.049, 0.039, 0.266], primer, 0.007)
      for (const s of [-1, 1]) {
        rod([a, top + 0.052, z + s * 0.117], [a, top - 0.038, z + s * 0.087], 0.009, bright, 0.011, 8)
        rod([a, top - 0.016, z + s * 0.095], [a, top - 0.043, z + s * 0.077], 0.022, sleeve)
        rod([a, top + 0.049, z + s * 0.117], [a, top + 0.066, z + s * 0.122], 0.013, iron, 0.013, 6)
      }
    }
    tube(
      [
        [b[0] - 0.033, b[1] + 0.007, z + 0.053],
        [b[0] + 0.054, top + 0.042, z + 0.074],
        [x + 0.329, top - 0.024, z + 0.04],
      ],
      0.009,
      dark,
    )
  }
  const rack = new T.Group()
  rack.name = outer ? 'Outboard suspension racks' : 'Inboard suspension racks'
  assemble(rack, parts, 1)
  root.add(rack)
}

function pair(root: T.Group, outer: boolean, rockets: boolean) {
  const store = pod(rockets)
  for (const s of [-1, 1]) {
    const p = s === 1 ? store : store.clone()
    const z = s * (outer ? 1.345 : 0.877)
    const x = wingSurface(z, 0.49, false)[0]
    p.position.set(x - (rockets ? 0.065 : 0.105), rackHeight(outer) - (rockets ? 0.201 : 0.158), z)
    root.add(p)
  }
}
export function cobraStores(root: T.Group) {
  turret(root)
  mounts(root, false)
  mounts(root, true)
  pair(root, false, false)
  pair(root, true, true)
}
export function inboardLaunchers(root: T.Group) {
  pair(root, false, true)
}
