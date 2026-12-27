import * as T from 'three'
import { assemble, flightKit, type FlightKit } from './flightKit'
import { flightSuit } from './flightSuit'
import { grid, section, workshop, type P } from './geometry'
import { collectivePlate, instruments, switches } from './uh1hPanel'

const sides = [-1, 1]
const { sin, cos, PI } = Math
const lerp = T.MathUtils.lerp
const seatX = 1.62,
  height = 1.165,
  offset = 0.5
const ground = -425
const line = (n: number, point: (u: number) => P) => Array.from({ length: n + 1 }, (_, i) => point(i / n))

// SPH-4 as issued from 1969. AWM REL29777.001 shows the single smoked
// shield, black ear seals, webbing and the M-87/AIC on the wearer's left.
function helmet(parent: T.Group, k: FlightKit, yaw: number) {
  const head = new T.Group()
  parent.add(head)
  head.name = 'SPH-4 and boom microphone'
  head.position.set(-0.011, 0.55, 0)
  head.rotation.set(0.022, yaw, 0.044, 'YXZ')
  const parts = new T.Group()
  const { mesh, rod, tube, block, oval } = workshop(parts)
  const { helmet, steel, rubber, skin, dark } = k
  function patch(mat: T.Material, n: number, m: number, fn: (u: number, v: number) => P, reverse = false) {
    mesh(
      grid(n, m, (u, v) => [...fn(u, v), u, v], reverse),
      mat,
    )
  }
  // With the visor down the nose, jaw, cheekbones and chin are exposed.
  const sections = [
    [-125, -77, -57, 8],
    [-117, -95, -32, 37],
    [-98, -102, 11, 53],
    [-87, -99, 32, 63],
    [-74, -104, 51, 70],
    [-44, -104, 79, 79],
    [-30, -108, 86, 84],
    [18, -103, 85, 87],
    [65, -93, 76, 72],
  ]
  patch(skin, 44, 28, (u, v) => {
    const y = lerp(-125, 65, v),
      t = (2 * u - 1) * PI
    const [a, b, z] = section(sections, y)
    const cheek = 8 * Math.exp(-((Math.abs(t) - 0.54) ** 2 / 0.054 + (y + 34) ** 2 / 650))
    const lip =
      (1.9 * Math.exp(-((y + 81) ** 2 / 20)) + 2.6 * Math.exp(-((y + 71) ** 2 / 21))) *
      Math.exp(-(t * t) / 0.057)
    return [lerp(a, b, (1 - cos(t)) / 2) - cheek - lip, y, z * sin(t)]
  })
  const nose = [
    [-65, -104, 7],
    [-58, -119, 19],
    [-52, -130, 15],
    [-46, -132, 12],
    [-20, -119, 11],
    [4, -105, 10],
  ]
  patch(skin, 16, 15, (u, v) => {
    const y = -65 + 69 * v,
      [x, r] = section(nose, y)
    return [lerp(-97, x, sin(PI * u) ** 0.73), y, (2 * u - 1) * r]
  })
  const lip = skin.clone()
  lip.name = 'Chin and lip shadows'
  lip.color.set('#783f32')
  tube(
    [
      [-99, -78, -22],
      [-104, -77, -10],
      [-105, -78, 0],
      [-104, -77, 10],
      [-99, -78, 22],
    ],
    1.25,
    lip,
  )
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
    oval([-116, -57, s * 8], [5, 2.1, 3.8], lip)
    const strap = new T.CatmullRomCurve3([
      new T.Vector3(-56, -127, 0),
      new T.Vector3(-57, -112, s * 50),
      new T.Vector3(-35, -83, s * 78),
      new T.Vector3(2, -48, s * 100),
    ])
    patch(
      k.web,
      20,
      5,
      (u, v) => {
        const p = strap.getPoint(u)
        return [p.x + 21 * (v - 0.5), p.y - 1.6 * sin(v * PI), p.z]
      },
      s < 0,
    )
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
  patch(k.visor, 36, 13, lens)
  tube(
    line(43, (u) => lens(u, 0)),
    2.5,
    rubber,
  )
  function fairing(u: number, v: number, d = 0): P {
    const f = u * 2 - 1,
      a = f * 1.384,
      y = lerp(33 - 21 * f * f, 145 - 98 * f * f, v)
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
  rod(fairing(0.5, 0.126), fairing(0.5, 0.126, 15), 11, dark, 8, 16)
  rod(fairing(0.5, 0.126, 14), fairing(0.5, 0.126, 17), 7, helmet)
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
  block([-140, -74, 1], [29, 30, 53], rubber, 10)
  for (let i = -1; i <= 1; i++) rod([-154, -74 + i * 5, -14], [-154, -74 + i * 5, 14], 1.2, dark, 1.2, 6)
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

function legs(parent: T.Group, k: FlightKit, cabin: boolean) {
  const { cloth, leather, rubber, web } = k
  const parts = new T.Group()
  const { block, rod, tube } = workshop(parts)
  for (const s of sides) {
    const dx = cabin ? 148 : 0,
      z = 122 * s
    rod([-7, 66, 89 * s], [-335, 59, z], 77, cloth, 63, 18)
    block([-346, 57, z], [130, 138, 122], cloth, 49)
    rod([-345, 44, z], [-534 + dx, -243, z], 61, cloth, 55, 18)
    rod([-353, 29, z], [-411 + dx * 0.27, -48, z], 66, cloth, 59, 18)
    rod([-502 + dx, -188, z], [-570 + dx, -309, z], 56, leather, 51, 18)
    for (let i = 0; i < 3; i++) {
      const x = -497 + dx - i * 8,
        y = -184 - i * 12
      rod([x, y, z], [x - 3, y - 7, z], 59, cloth, 57, 18)
    }
    block([-618 + dx, -333, z], [214, 110, 108], leather, 39).rotation.z = 0.081
    block([-620 + dx, -378, z], [231, 25, 109], rubber, 11).rotation.z = 0.081
    for (let i = 0; i < 4; i++)
      rod(
        [-581 + dx - i * 15, -273 - i * 2, z - 22],
        [-578 + dx - i * 15, -273 - i * 2, z + 22],
        2,
        web,
        2,
        6,
      )
    tube(
      [
        [-143, 41, 136 * s],
        [-209, 38, 151 * s],
        [-307, 38, 180 * s],
        [-366, 18, 172 * s],
      ],
      2.6,
      k.lining,
    )
  }
  assemble(parent, parts)
}

function airman(station: T.Group, k: FlightKit, yaw: number, cabin: boolean, name: string) {
  const pilot = new T.Group()
  pilot.name = name
  station.add(pilot)
  const suit = new T.Group(),
    sleeves = new T.Group()
  flightSuit(suit, sleeves, k, cabin)
  // Retain full sleeve reach and lengthen the upright torso for the
  // helicopter's more vertical seating posture. Keep the elbow aligned.
  for (const child of suit.children) {
    if (!(child instanceof T.Mesh)) continue
    const p = child.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      p.setY(i, y + 0.2 * Math.max(0, y - 90))
    }
    child.geometry.computeVertexNormals()
  }
  // The left hand wraps over a sloped twist throttle. Pose the palm
  // rigidly, then blend the sleeve into the new wrist at the elbow.
  if (!cabin)
    for (const child of sleeves.children) {
      if (!(child instanceof T.Mesh)) continue
      child.updateMatrix()
      if (child.geometry.type !== 'CylinderGeometry' && child.material === k.glove) {
        if (
          new T.Vector3()
            .fromBufferAttribute(child.geometry.attributes.position, 0)
            .applyMatrix4(child.matrix).z < 0
        )
          continue
        const axis = new T.Vector3(-1, 0.38, 0).normalize()
        const across = new T.Vector3(0.13, 0.34, -0.93).normalize()
        const normal = new T.Vector3().crossVectors(across, axis).normalize()
        across.crossVectors(axis, normal)
        child.applyMatrix4(
          new T.Matrix4()
            .makeTranslation(-251, 91, 224)
            .multiply(new T.Matrix4().makeBasis(across, axis, normal))
            .multiply(new T.Matrix4().makeTranslation(280, -180, -215)),
        )
      } else {
        const inv = child.matrix.clone().invert()
        const p = child.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          const point = new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(child.matrix)
          if (point.z < 120) continue
          const f = T.MathUtils.smoothstep(-point.x, 15, 222)
          point.x += 7 * f
          point.y -= 69 * f
          point.z -= 28 * f
          point.applyMatrix4(inv)
          p.setXYZ(i, point.x, point.y, point.z)
        }
        child.geometry.computeVertexNormals()
      }
    }
  assemble(pilot, suit)
  const arms = new T.Group()
  arms.name = 'Hands on controls'
  pilot.add(arms)
  assemble(arms, sleeves)
  // Door gunners bring both hands inboard to the paired grips. Bend
  // only the forearms so the shoulders retain their natural width.
  if (cabin)
    for (const child of arms.children) {
      if (!(child instanceof T.Mesh)) continue
      const p = child.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const dz = 0.104 * T.MathUtils.smoothstep(-p.getX(i), 0.035, 0.231)
        p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * dz)
      }
      // The palms translate rigidly. Preserve the analytic normals at the
      // unwelded poles of the finger caps. Only the sleeves change shape.
      if (child.material !== k.glove) child.geometry.computeVertexNormals()
    }
  const head = helmet(pilot, k, yaw)
  legs(pilot, k, cabin)
  const lead = new T.Group()
  const { tube } = workshop(lead)
  const earpiece = new T.Vector3(0.05, -0.095, 0.06).applyEuler(head.rotation)
  tube(
    [
      [1000 * earpiece.x - 11, 1000 * earpiece.y + 550, 1000 * earpiece.z],
      [95, 411, 134],
      [105, 346, 180],
      [122, 269, 165],
      [164, 164, 119],
    ],
    4,
    k.rubber,
  )
  assemble(pilot, lead)
  return pilot
}

export function crewman(parent: T.Group, k: FlightKit, yaw: number) {
  return airman(parent, k, yaw, true, 'Crew chief')
}

// Armoured seat and outboard sliding wing, TM 55-1520-210-10 fig. 2-3.
// All the fittings here use mm relative to the top of the cushion.
function seat(station: T.Group, k: FlightKit, side: number) {
  const parts = new T.Group()
  const { rod, block, mesh, tube } = workshop(parts)
  const { steel, dark, web } = k
  const armour = k.helmet.clone()
  armour.name = 'Seat frame'
  armour.color.set('#596050')
  const cover = k.leather.clone()
  cover.name = 'Headrest hide'
  cover.color.set('#464b39')
  const pad = k.cloth.clone()
  pad.name = 'Seat cushion'
  pad.color.set('#71745d')
  block([-16, -66, 0], [485, 54, 480], armour, 11)
  block([-25, -19, 0], [461, 84, 451], pad, 35)
  block([175, 240, 0], [86, 510, 382], pad, 40).rotation.z = -0.11
  block([207, 244, 0], [33, 620, 455], armour, 14).rotation.z = -0.11
  block([203, 484, 0], [67, 154, 241], cover, 29).rotation.z = -0.11
  rod([228, 486, -179], [228, 486, 179], 17, dark)
  for (const s of sides) {
    const z = 165 * s
    // Floor runners and the crossed height adjustment braces.
    block([15, ground + 12, z], [497, 27, 42], armour, 4)
    rod([-174, ground + 36, z], [151, -79, z], 18, armour, 18, 8)
    rod([180, ground + 36, z + 32 * s], [-159, -80, z + 32 * s], 18, armour, 18, 8)
    rod([190, ground + 22, z - 39 * s], [189, -74, z - 39 * s], 12, steel)
    rod([190, ground + 22, z - 39 * s], [189, -201, z - 39 * s], 18, dark, 16)
    for (const [x, y] of [
      [-174, -387],
      [179, -387],
      [0, -225],
      [-161, -87],
      [152, -87],
    ]) {
      rod([x, y, z - 15 * s], [x, y, z + 47 * s], 19, armour, 18, 12)
      rod([x, y, z + 45 * s], [x, y, z + 56 * s], 9, steel, 9, 6)
    }
    for (const x of [-215, 247]) rod([x, -406, z], [x, -389, z], 8, steel, 8, 6)
    // Swept edge of the armoured pan and vertical return beside the back.
    const edge = (u: number): P => [
      -251 + 465 * u,
      -55 + 66 * T.MathUtils.smoothstep(u, 0, 0.24) + 137 * T.MathUtils.smoothstep(u, 0.72, 1),
      235 * s,
    ]
    mesh(
      grid(
        21,
        3,
        (u, v) => {
          const [x, y, z] = edge(u)
          return [x, lerp(-82, y, v), z, u, v]
        },
        s < 0,
      ),
      armour,
    )
    tube(line(17, edge), 6, armour)
    tube(
      [
        [92, 201, z],
        [153, 344, z],
        [193, 390, z],
        [165, 437, 111 * s],
        [146, 393, 100 * s],
      ],
      6,
      web,
    )
    block([189, 422, 105 * s], [34, 42, 63], dark, 5)
    // Rounded lap belt through the slot on the side of the bucket.
    mesh(
      grid(
        16,
        3,
        (u, v) => {
          const t = PI * 0.5 * u
          return [56 - 157 * sin(t) + 48 * (v - 0.5), 35 + 72 * sin(2 * t), s * (235 - 83 * u * u), u, v]
        },
        s < 0,
      ),
      web,
    )
    const b = s === side ? 299 : 253
    const wing = (u: number, v: number, thickness: number): P => {
      const x = 217 - u * (s === side ? 306 : 109)
      const upper = 560 - 24 * u - 43 * T.MathUtils.smoothstep(u, 0.79, 1)
      const lower = s === side ? 144 + 56 * u : 134
      return [x, lerp(lower, upper, v), s * (226 + thickness + (b - 226) * Math.min(u * 3, 1))]
    }
    for (const d of [0, 10])
      mesh(
        grid(18, 3, (u, v) => [...wing(u, v, d), u, v], s < 0 !== !!d),
        armour,
      )
    for (const v of [0, 1])
      tube(
        line(19, (u) => wing(u, v, 5)),
        6,
        armour,
      )
    rod(wing(1, 0, 5), wing(1, 1, 5), 6, armour)
    for (const v of [0.18, 0.87])
      for (const u of [0.46, 0.91]) rod(wing(u, v, 8), wing(u, v, 14), 6, steel, 6, 6)
    if (s === side) {
      block([28, 430, side * 310], [146, 32, 8], dark, 6)
      block([29, 430, side * 315], [119, 11, 6], steel, 3)
      rod([85, 429, side * 314], [85, 429, side * 329], 7, k.brass, 6)
    }
  }
  rod([-173, -388, -183], [-173, -388, 183], 13, armour)
  assemble(station, parts)
}

function controls(station: T.Group, k: FlightKit, legend: T.Material) {
  const parts = new T.Group()
  const { rod, block, tube } = workshop(parts)
  const { rubber, dark, steel } = k
  // Torque pedals have short pivoting risers. The boots rest on the bars.
  for (const s of sides) {
    const z = 122 * s
    rod([-842, ground, z], [-801, -303, z], 13, dark)
    rod([-801, -303, z], [-713, -320, z], 12, steel)
    rod([-713, -320, z - 67], [-713, -320, z + 67], 20, dark, 19)
    for (const f of [-1, 1]) rod([-713, -320, z + 67 * f], [-716, -282, z + 67 * f], 6, steel)
    rod([-713, -320, z - 50], [-713, -320, z + 50], 22, rubber)
  }
  // Dog-legged cyclic and the collapsible boot at its friction collar.
  block([-374, ground + 20, 0], [135, 43, 123], dark, 12)
  for (let i = 0; i < 5; i++) {
    const y = ground + 39 + 16 * i
    rod([-374, y, 0], [-374, y + 18, 0], 52 - i * 6, rubber, 41 - i * 6, 16)
  }
  rod([-374, -311, 0], [-374, -287, 0], 24, steel, 27)
  tube(
    [
      [-374, -302, 0],
      [-373, -150, 0],
      [-369, 15, 0],
      [-361, 103, -3],
      [-296, 104, -32],
      [-287, 136, -32],
    ],
    15,
    dark,
  )
  rod([-290, 120, -32], [-285, 219, -32], 17, rubber, 16)
  block([-285, 223, -32], [44, 40, 47], rubber, 10)
  rod([-282, 236, -31], [-281, 248, -31], 9, dark, 11, 10)
  rod([-273, 222, -52], [-272, 222, -62], 6, k.stripe)
  rod([-303, 214, -32], [-319, 193, -32], 5, steel, 3)
  // Collective with twist throttle to the left of each seat. The control
  // box is canted toward the occupant, just beyond the gripping fingers.
  const lever = (x: number): P => [x, 91 - 0.38 * (x + 251), 224]
  block([79, -217, 224], [147, 399, 63], dark, 12)
  rod(lever(105), lever(-173), 18, dark, 14, 16)
  rod(lever(-147), lever(-177), 24, steel, 21, 16)
  rod(lever(-174), lever(-330), 19, rubber, 18, 20)
  for (const x of [-178, -186, -192, -321, -329]) rod(lever(x), lever(x - 5), 21, dark, 21, 12)
  const tilt = -0.389
  block(lever(-352), [60, 64, 96], dark, 6).rotation.z = tilt
  const onBox = (u: number, v: number, h: number): P => {
    const d = v - 26
    return [-352 + d * cos(tilt) - h * sin(tilt), 129.38 + d * sin(tilt) + h * cos(tilt), 268 - u]
  }
  workshop(parts).mesh(
    grid(2, 2, (u, v) => [...onBox(u * 88, v * 52, 32.4), u, v], true),
    legend,
  )
  for (const u of [15, 44, 73]) {
    rod(onBox(u, 23, 32), onBox(u, 23, 36), 6, steel, 5.6, 6)
    if (u === 44) rod(onBox(u, 23, 36), onBox(u, 23, 47), 7, rubber, 6.6, 9)
    else rod(onBox(u, 23, 36), onBox(u, 18, 46), 2, steel, 2.4, 8)
  }
  rod(onBox(72, 44, 32), onBox(72, 44, 38), 5, k.stripe)
  block(lever(-395), [37, 49, 65], rubber, 5).rotation.z = tilt
  for (const z of [210, 238]) rod([-386, 164, z], [-378, 185, z], 3, steel, 4, 8)
  rod([-363, 101, 227], [-360, 79, 227], 4, steel, 4)
  assemble(station, parts)
}

export function flightDeck(root: T.Group) {
  const k = flightKit('usaf')
  k.badge = undefined
  k.helmet.name = 'Olive fibreglass'
  k.helmet.color.set('#636845')
  k.cloth.color.set('#778061')
  k.web.color.set('#969c79')
  k.glove.color.set('#878d78')
  k.vest.color.set('#586044')
  k.leather.color.set('#353531')
  k.edge.color.set('#35342e')
  k.visor.color.set('#252c2c')
  k.visor.metalness = 0.47
  const legend = collectivePlate()
  for (const s of sides) {
    const station = new T.Group()
    station.name = s < 0 ? 'Pilot station' : 'Copilot station'
    root.add(station)
    station.position.set(seatX, height, offset * s)
    seat(station, k, s)
    controls(station, k, legend)
    airman(station, k, s < 0 ? -0.19 : 0.39, false, s < 0 ? 'Pilot' : 'Copilot')
    if (s < 0) {
      switches(station, k, false)
      switches(station, k, true)
    }
  }
  instruments(root, k)
  return k
}
