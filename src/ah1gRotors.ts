import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { bellTailRotor } from './uh1hRotors'
import { sheet } from './paint'
import { foil } from './ah1gShape'

const { PI, tan, cos, sin } = Math
const rad = PI / 180
const radius = 6.7056
const chord = 0.6858
const cone = 2.75 * rad
const pitch = (r: number) => (14.8 - (10 * r) / radius) * rad

// FM 101-20 Fig 1-4 dimensions the service Model 540 blade at 27 in.
// The instrumented NASA test blade had an additional pressure sleeve.
// NASA TM 102280 Appendix B supplies precone, twist and both rpm values.
function bladeSkin() {
  const p = sheet(radius, 2 * chord, 307, 1969040)
  const { rect, metal, random, line, rivets, wear } = p
  metal.fillStyle = '#80932b'
  metal.fillRect(0, 0, radius, 2 * chord)
  rect('#58593f', 0, 0, radius, chord)
  rect('#2b2c28', 0, chord, radius, chord)
  rect('#4d4d40', 0, 0, 0.936, 2 * chord)
  rect('#d5ac49', radius - 0.153, 0, 0.16, 2 * chord)
  for (const s of [-1, 1]) {
    const y = chord + s * 0.168
    line('#262624b5', 0.812, y, radius, y, 0.004)
    line('#e1d4a961', 0.812, y + 0.003, radius, y + 0.003, 0.002)
    rivets(radius - 0.032, chord, radius - 0.032, chord + chord * s, 0.048, 0.0035)
    line('#28262387', 0.997, chord, 0.997, chord + chord * s, 0.004)
    line('#2525228f', 0.734, chord, 1.08, chord + chord * s, 0.009)
    rect('#20211c', 1.164, y + 0.157 * s - 0.057, 0.209, 0.114)
    for (let i = 0; i < 6; i++)
      line(
        '#dbd9be',
        1.18,
        y + 0.157 * s + i * 0.014 - 0.034,
        1.308 + (i % 3) * 0.016,
        y + 0.157 * s + i * 0.014 - 0.034,
        0.004,
      )
    for (let i = 0; i < 25; i++) wear(0.906 + 0.139 * random(), chord + s * random() * chord, 0.87)
  }
  p.layer('paintWear', () => {
    for (let i = 0; i < 3700; i++) {
      const r = random() ** 0.68
      const x = 0.816 + (radius - 0.816) * r
      const y = chord + (random() - 0.5) * (0.027 + 0.23 * r ** 3)
      line(
        i % 4 ? '#b8b29565' : '#564f49b3',
        x,
        y,
        x + 0.156 * random() * r,
        y + 0.001,
        0.001 + 0.005 * random(),
      )
      if (i % 12 === 0) wear(x, y, 0.58)
    }
  })
  const m = p.finish(0.46)
  m.clearcoat = 0.08
  m.name = 'Model 540 • erosion strip and blade identification'
  return m
}

function blade() {
  const g = new T.Group()
  g.name = 'Main rotor blade'
  const { mesh } = workshop(g)
  const plan = [
    [0.643, 0.105, -0.095],
    [0.827, 0.138, -0.126],
    [0.928, 0.15, -0.211],
    [1.029, 0.165, -0.405],
    [1.124, 0.17145, -0.51435],
  ]
  function shape(r: number, k: number, h: number): P {
    const [le, te] = section(plan, r)
    const x = le + (te - le) * k
    const a = pitch(r)
    const y = h * foil(k) * (0.056 + 0.038 * Math.min(1, (r - 0.643) / 0.481))
    return [x * cos(a) - y * sin(a), tan(cone) * r + x * sin(a) + y * cos(a), r]
  }
  const enamel = bladeSkin()
  mesh(
    grid(42, 52, (u, v) => {
      const r = u < 0.5 ? 0.643 + 0.962 * u : 1.124 + (radius - 1.124) * (2 * u - 1)
      const k = (1 + cos(2 * PI * v)) * 0.5
      return [...shape(r, k, v < 0.5 ? 1 : -1), r / radius, v]
    }),
    enamel,
  )
  for (const r of [0.643, radius]) {
    mesh(
      grid(
        26,
        1,
        (u, v) => {
          const k = (1 + cos(PI * u)) * 0.5
          return [
            ...shape(r, k, 2 * v - 1),
            (r + (r === radius ? -1 : 1) * (0.005 + v * 0.019)) / radius,
            0.095 + 0.358 * u,
          ]
        },
        r !== radius,
      ),
      enamel,
    )
  }
  mesh(
    grid(10, 1, (u, v) => {
      const p = shape(5.701 + u * 0.323, 1, 0)
      return [p[0] + 0.003 - 0.063 * v, p[1] - 0.008 * v, p[2], u, v]
    }),
    paint('#3f4138'),
  )
  return g
}

function mainRotor() {
  const head = new T.Group()
  head.name = 'Main rotor'
  // Freezing at an oblique phase leaves both the chord and pitch horns legible.
  head.position.set(4.369, 3.54, 0)
  head.rotation.set(0, -54 * rad, 5 * rad, 'ZYX')
  const silver = paint('#aaa99e', 0.4, 0.65)
  const casting = paint('#72756f', 0.49, 0.52)
  const dark = paint('#353733', 0.5, 0.38)
  const yellow = paint('#b7995a', 0.43, 0.57)
  const seal = paint('#242622', 0.88, 0.085)
  const mast = new T.Group()
  const kit = workshop(mast)
  const shaft = (a: number, b: number, r: number, m: T.Material, q = r, n = 24) =>
    kit.rod([0, a, 0], [0, b, 0], r, m, q, n)
  shaft(-0.805, -0.669, 0.141, dark, 0.128)
  shaft(-0.726, -0.686, 0.174, casting, 0.172)
  shaft(-0.677, -0.508, 0.106, casting, 0.077)
  shaft(-0.559, -0.534, 0.099, silver)
  shaft(-0.545, -0.48, 0.088, seal, 0.065)
  shaft(-0.499, 0.171, 0.048, silver)
  shaft(-0.46, -0.415, 0.057, casting)
  shaft(0.126, 0.161, 0.064, casting)
  shaft(0.158, 0.191, 0.047, silver, 0.045, 8)
  shaft(0.189, 0.201, 0.031, dark)
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    const pos = (h: number): P => [0.153 * sin(a), h, 0.153 * cos(a)]
    kit.rod(pos(-0.697), pos(-0.677), 0.009, silver, 0.009, 6)
  }
  assemble(head, mast, 1)
  const piece = new T.Group()
  const { rod, block, mesh } = workshop(piece)
  // AH-1G semirigid, underslung two-blade head. Jack Nemeyer 026/041
  // show the bearing housings, narrow pitch links and absence of a flybar.
  const forged = new T.Shape(
    [
      [-0.109, -0.052],
      [-0.118, 0.025],
      [-0.055, 0.122],
      [0.068, 0.122],
      [0.114, 0.035],
      [0.089, -0.052],
    ].map(([x, y]) => new T.Vector2(x, y)),
  )
  mesh(
    new T.ExtrudeGeometry(forged, {
      depth: 0.077,
      bevelSegments: 1,
      bevelThickness: 0.004,
      bevelSize: 0.004,
    }),
    casting,
    [0, 0, 0.034],
  )
  rod([0, 0.076, 0], [0.149, 0.076, 0], 0.059, casting)
  rod([0.139, 0.076, 0], [0.165, 0.076, 0], 0.048, silver)
  rod([0.166, 0.076, 0], [0.177, 0.076, 0], 0.022, yellow, 0.022, 6)
  const center = (z: number): P => [0, z * tan(cone), z]
  rod(center(0), center(0.307), 0.081, dark)
  rod(center(0.184), center(0.529), 0.092, casting, 0.109, 28)
  for (const z of [0.163, 0.212, 0.403, 0.47]) rod(center(z), center(z + 0.019), 0.117, silver, 0.115, 26)
  // Forked grip and upper/lower retaining plates follow the blade pitch.
  function grip(x: number, y: number, z: number): P {
    const a = pitch(z)
    return [x * cos(a) - y * sin(a), y * cos(a) + x * sin(a) + z * tan(cone), z]
  }
  for (const s of [-1, 1]) {
    const arm = block(grip(0, s * 0.064, 0.647), [0.203, 0.049, 0.46], silver, 0.022)
    arm.rotation.set(-cone, 0, pitch(0.647))
    rod(grip(0, 0.045 * s, 0.794), grip(0, 0.094 * s, 0.794), 0.091, silver, 0.073, 24)
    rod(grip(0, 0.092 * s, 0.794), grip(0, 0.102 * s, 0.794), 0.055, dark, 0.055, 20)
    rod(grip(0, 0.101 * s, 0.794), grip(0, 0.127 * s, 0.794), 0.041, yellow, 0.042, 6)
    for (const z of [0.482, 0.54, 0.651]) {
      const pin = (a: number) => grip(0.067, a * s, z)
      rod(pin(0.081), pin(0.098), 0.014, casting, 0.015, 8)
      rod(pin(0.096), pin(0.108), 0.011, dark, 0.011, 6)
    }
  }
  rod(grip(0, -0.074, 0.794), grip(0, 0.074, 0.794), 0.041, silver)
  const elbow = grip(-0.311, 0.018, 0.314)
  rod(center(0.254), elbow, 0.05, casting, 0.038, 10)
  rod(elbow, grip(-0.094, 0.008, 0.481), 0.031, silver, 0.045, 8)
  rod(elbow, grip(-0.255, 0.008, 1.016), 0.016, casting)
  rod(grip(-0.301, 0.014, 0.478), grip(-0.278, 0.012, 0.711), 0.024, silver, 0.024, 8)
  rod(grip(-0.262, -0.054, 1.016), grip(-0.262, 0.055, 1.016), 0.029, dark)
  const end: P = [-0.207, -0.75, 0.169]
  rod(elbow, end, 0.012, silver)
  const link = (f: number): P => [
    elbow[0] + (end[0] - elbow[0]) * f,
    elbow[1] + (end[1] - elbow[1]) * f,
    elbow[2] + (end[2] - elbow[2]) * f,
  ]
  rod(link(0.208), link(0.626), 0.017, casting)
  rod(link(0.624), link(0.67), 0.021, yellow, 0.021, 8)
  for (const p of [elbow, end]) {
    const [x, y, z] = p
    rod([x, y, z - 0.042], [x, y, z + 0.042], 0.027, casting)
    rod([x, y, z - 0.046], [x, y, z + 0.048], 0.016, silver, 0.016, 6)
  }
  const half = new T.Group()
  assemble(half, piece, 1)
  half.add(blade())
  const opposite = half.clone()
  opposite.rotation.y = PI
  head.add(half, opposite)
  return head
}

export function cobraRotors(root: T.Group) {
  // The left hand tail rotor of the early G predates the right hand
  // retrofit. The two pitch links therefore face outboard to port.
  const tail = new T.Group()
  tail.name = 'Tail rotor'
  tail.position.set(12.49, 2.685, 0.368)
  tail.rotation.set(PI / 2, 0, -29 * rad, 'ZYX')
  bellTailRotor(tail)
  root.add(mainRotor(), tail)
}
