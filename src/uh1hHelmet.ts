import * as T from 'three'
import type { CrewPose } from './crew'
import { assemble, type FlightKit } from './flightKit'
import { createCrewFace } from './crewFace'
import { people } from './crewIdentities'
import { grid, section, workshop, type P } from './geometry'

const sides = [-1, 1]
const { sin, cos, PI } = Math
const lerp = T.MathUtils.lerp
const line = (n: number, point: (u: number) => P) => Array.from({ length: n + 1 }, (_, i) => point(i / n))

const settings = new WeakMap<T.Object3D, (pose: CrewPose) => void>()

export function setHeadgear(head: T.Object3D, pose: CrewPose, transform: T.Matrix4) {
  head.position.set(-0.011, 0.55, 0).applyMatrix4(transform)
  head.quaternion.setFromRotationMatrix(transform)
  head.rotateX(0.022)
  settings.get(head)!(pose)
}

// SPH-4 as issued from 1969. AWM REL29777.001 shows the single smoked
// shield, black ear seals, webbing and the M-87/AIC on the wearer's left.
export function helmet(parent: T.Group, k: FlightKit, identity: number) {
  const head = new T.Group()
  parent.add(head)
  const early = k.aircraft === 'ch47a'
  head.name = early ? 'APH-5A and boom microphone' : 'SPH-4 and boom microphone'
  const parts = new T.Group()
  const { mesh, rod, tube, block, oval } = workshop(parts)
  const { helmet, steel, rubber, dark } = k
  const tape = early ? k.web.clone() : k.web
  if (early) {
    tape.name = 'Cotton chin strap'
    tape.color.set('#d7d1bb')
  }
  function patch(mat: T.Material, n: number, m: number, fn: (u: number, v: number) => P, reverse = false) {
    mesh(
      grid(n, m, (u, v) => [...fn(u, v), u, v], reverse),
      mat,
    )
  }
  const face = createCrewFace(head, k, identity)
  const rim = [
    [0, 48],
    [0.66, 39],
    [0.99, 19],
    [1.15, -29],
    [1.37, -81],
    [1.67, -92],
    [1.985, -77],
    [2.43, -54],
    [PI, -52],
  ]
  const cut = (a: number) => section(rim, Math.abs(a))[0]
  const shell = (a: number, y: number, d = 0): P => {
    const f = Math.sqrt(Math.max(0, 1 - ((y - 17) / (y > 17 ? 138 : 245)) ** 2))
    return [10 - (130 * f + d) * cos(a), y, (119 * f + d) * sin(a)]
  }
  const theta = (u: number) => (u * 2 - 1) * PI
  patch(helmet, 66, 23, (u, v) => {
    const a = theta(u)
    return shell(a, lerp(cut(a), 155, sin((PI * v) / 2)))
  })
  patch(
    rubber,
    66,
    5,
    (u, v) => {
      const a = theta(u)
      return shell(a, cut(a) - 6 * sin(PI * v) + 13 * v, -23 * v)
    },
    true,
  )
  tube(
    line(65, (u) => shell(theta(u), cut(theta(u)))),
    4,
    rubber,
  )
  for (const s of sides) {
    oval([7, -25, s * 87], [60, 66, 24], rubber)
    // The chin cup follows the lower jaw. The outer webbing runs
    // outboard of the cheek and under the ear pad at the retention point.
    const jaw = [0, 4, 2, -6][identity] ?? people[identity].chin + 43 * (people[identity].jaw - 1)
    const strap = new T.CatmullRomCurve3([
      new T.Vector3(-74, -123, 0),
      new T.Vector3(-72, -120, s * 19),
      new T.Vector3(-67, -110 - 0.8 * jaw, s * 38),
      new T.Vector3(-56, -99 - jaw, s * 52),
      new T.Vector3(-39, -83 - 0.5 * jaw, s * 67),
      new T.Vector3(-19, -65, s * 79),
      new T.Vector3(2, -48, s * 93),
    ])
    const belt = (u: number, v: number): P => {
      const p = strap.getPoint(u)
      const spread = v - 0.5
      const lift = sin(PI * v)
      return [p.x + 21 * spread, p.y - 1.65 * lift - 3.2 * spread, p.z + s * lift * u * 1.6]
    }
    patch(tape, 32, 5, belt, s < 0)
    for (const edge of [0, 1])
      tube(
        line(18, (u) => belt(u, edge)),
        1.1,
        k.lining,
      )
    // Doubled webbing at the adjuster, with a rolled edge under the chin.
    patch(
      k.lining,
      12,
      4,
      (u, v) => {
        const [x, y, z] = belt(0.52 * u, v)
        return [x + 5 * (v - 0.5), y - 1.6, z + s * 1.8 * u]
      },
      s < 0,
    )
    const adjust = (u: number, v: number): P => {
      const [x, y, z] = belt(u, v)
      return [x, y - 1.7, z + s * 2.7]
    }
    for (const t of [0.6, 0.69]) rod(adjust(t, -0.12), adjust(t, 1.12), 1.25, steel)
    for (const v of [-0.12, 1.12]) rod(adjust(0.6, v), adjust(0.69, v), 1.35, dark)
    if (early) {
      // Earlier APH-5A. AWM REL35286.001 has a pale strap, press stud
      // and the small oxygen-clip fittings ahead of both earphones.
      rod([-20, -64, 77 * s], [-20, -64, 87 * s], 6.6, steel, 6.3, 16)
      block([-42, -17, 111 * s], [16, 49, 7], dark, 2).rotation.z = 0.21
      for (const y of [-32, -24, -16, -8, 0]) {
        const x = -42 - (y + 17) * 0.21
        rod([x - 6, y, 115 * s], [x + 6, y + 2, 115 * s], 1.3, steel, 1.3, 6)
      }
    }
    for (const [a, b] of [
      [1.39, -56],
      [1.78, -63],
      [2.33, -28],
      [1.86, 31],
    ]) {
      rod(shell(a * s, b, -2), shell(a * s, b, 3), 4.6, dark, 4.2, 12)
      rod(shell(a * s, b, 2), shell(a * s, b, 4), 2.6, steel, 2.6, 10)
    }
  }
  const lens = (u: number, v: number): P => {
    const f = u * 2 - 1,
      a = f * 1.3
    const y = lerp(-56 + 31 * Math.exp(-((f / 0.205) ** 2)) + 36 * f ** 4, 54 - 26 * f * f, v)
    return [-8 - 140 * cos(a) * (1 - (y * y) / 76000), y, 119 * sin(a)]
  }
  // Only the exposed section is visible outside the brow housing.
  const shield = new T.Group()
  shield.name = 'Retractable sun shield'
  shield.userData.retractable = true
  const lensParts = new T.Group()
  const glass = workshop(lensParts)
  glass.mesh(
    grid(48, 16, (u, v) => [...lens(u, v), u, v]),
    k.visor,
  )
  glass.tube(
    line(55, (u) => lens(u, 0)),
    2.5,
    rubber,
  )
  assemble(shield, lensParts)
  head.add(shield)
  function fairing(u: number, v: number, d = 0): P {
    const f = u * 2 - 1,
      a = f * 1.384,
      y = early ? lerp(34 - 18 * f * f, 141 - 77 * f * f, v) : lerp(33 - 21 * f * f, 145 - 98 * f * f, v)
    const [x, , z] = shell(a, y)
    const q = 1 - T.MathUtils.smoothstep(y, 35, 147)
    return [x - (38 * q + 3 + d) * cos(a), y, z + (9 * q + 3 + d) * sin(a)]
  }
  patch(helmet, 47, 14, fairing)
  for (const v of [0, 1]) {
    tube(
      line(40, (u) => fairing(u, v)),
      2.6,
      rubber,
    )
    patch(rubber, 36, 2, (u, w) => fairing(u, v, -w * 18), !v)
    patch(helmet, 2, 12, (u, t) => fairing(v, t, -u * 17), !v)
    for (const q of [0.22, 0.74]) rod(fairing(v, q, -1), fairing(v, q, 3), 4, dark, 3.33, 10)
  }
  patch(rubber, 3, 14, (u, v) => fairing(0.485 + u * 0.03, 0.064 + v * 0.78, 1.5))
  // The thumb lock travels in the centre slot with the sliding visor.
  const thumb = new T.Group(),
    lock = new T.Group()
  thumb.name = 'Visor lock'
  thumb.userData.retractable = true
  const knob = workshop(lock)
  knob.rod([0, 0, 0], [-8, 0, 0], 6, dark, 6, 16)
  knob.rod([-7, 0, 0], [-15, 0, 0], 11, dark, 10, 32)
  knob.rod([-15, 0, 0], [-17, 0, 0], 8, helmet, 7, 24)
  knob.rod([-17, 0, 0], [-18, 0, 0], 2.3, steel, 2.1, 12)
  assemble(thumb, lock)
  head.add(thumb)
  function slide(up: boolean) {
    shield.visible = !up
    const t = up ? 0.78 : 0.126
    thumb.position.set(...fairing(0.5, t)).multiplyScalar(0.001)
    const [x, y] = fairing(0.5, t + 0.01)
    const [x0, y0] = fairing(0.5, t - 0.01)
    thumb.rotation.z = -Math.atan2(x - x0, y - y0)
  }
  settings.set(head, (pose) => {
    const { visorUp, eyeYaw, eyePitch, expression, intensity } = pose
    slide(visorUp)
    face(T.MathUtils.degToRad(eyeYaw), T.MathUtils.degToRad(eyePitch), expression, intensity, pose)
  })
  // Boom pivot, twin wire arms, foam microphone and intercom lead.
  rod([3, -35, 96], [3, -35, 128], 18, helmet, 16, 20)
  rod([3, -35, 127], [3, -35, 136], 11, dark, 10, 9)
  rod([3, -35, 135], [3, -35, 139], 5, steel, 4, 8)
  for (const dy of [-3, 3])
    tube(
      [
        [4, -35 + dy, 129],
        [-63, -46 + dy, 124],
        [-108, -59 + dy, 92],
        [-140, -74 + dy, 23],
      ],
      2,
      dark,
    )
  if (early) {
    // M-33 type microphone with an oval grille and a rear earphone jack.
    oval([-143, -74, 1], [14, 18, 31], dark)
    for (let i = -3; i <= 3; i++)
      rod(
        [-155, -74 + i * 3, -15 + Math.abs(i) * 2],
        [-155, -74 + i * 3, 15 - Math.abs(i) * 2],
        0.85,
        rubber,
        0.85,
        6,
      )
    rod([116, -39, 41], [131, -41, 47], 9, dark, 7, 12)
    tube(
      [
        [42, -97, 60],
        [76, -83, 87],
        [112, -54, 65],
        [127, -41, 46],
      ],
      2.8,
      rubber,
    )
  } else {
    block([-140, -74, 1], [29, 30, 53], rubber, 10)
    for (let i = -1; i <= 1; i++) rod([-154, -74 + i * 5, -14], [-154, -74 + i * 5, 14], 1.2, dark, 1.2, 6)
  }
  tube(
    [
      [6, -29, 126],
      [33, -14, 125],
      [60, -45, 106],
      [53, -77, 81],
      [42, -97, 60],
    ],
    3,
    rubber,
  )
  assemble(head, parts)
  return head
}
