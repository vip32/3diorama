import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { sheet } from './paint'
import { wingHeight } from './f105dPlan'
import { pylonPaint } from './f105dStores'

// NACA RM SL54H27, table I, 450 US gal tank. Use the early test article's
// envelope and incidence, but fit it to the inboard stations of the D.
// The canted fins and dark nose panel follow the 4th TFW refuelling photos.
const { sin, cos, PI } = Math
const tau = PI * 2
const length = 227.55 * 0.0254
const radius = (29 * 0.0254) / 2
const pitch = (3 * PI) / 180
const nose = 8.846
const axis = -1.017
const profile = [
  [0, 0],
  [0.01, 0.043],
  [0.043, 0.082],
  [0.14, 0.143],
  [0.283, 0.194],
  [0.62, 0.276],
  [1.002, 0.338],
  [1.46, 0.365],
  [1.67, radius],
  [3.792, radius],
  [4.033, 0.354],
  [4.502, 0.297],
  [5.171, 0.158],
  [5.559, 0.064],
  [length, 0.014],
]
const span = (x: number) => section(profile, x)[0]

function tankPaint() {
  const circumference = tau * radius
  const p = sheet(length, circumference, 313, 450)
  const { rect, metal, wear, stain, random } = p
  rect('#bcbdb9', 0, 0, length, circumference)
  metal.fillStyle = '#8270ae'
  metal.fillRect(0, 0, length, circumference)
  for (const [x, w, tone] of [
    [0, 1.286, '#93938740'],
    [1.286, 0.677, '#a0957822'],
    [3.38, 0.697, '#d7dbea2c'],
    [4.077, 1.72, '#9a968f55'],
  ] as const)
    rect(tone, x, 0, w, circumference)
  for (const v of [0, 0.75 * circumference]) {
    rect('#38372b', 0, v, 1.963, circumference / 4)
    metal.fillStyle = '#808414'
    metal.fillRect(0, v, 1.963, circumference / 4)
  }
  for (const x of [1.286, 1.963, 3.38, 4.077, 4.978]) {
    p.joint(x, 0, x, circumference, 0.005)
    p.rivets(x + 0.022, 0, x + 0.022, circumference, 0.063, 0.003)
    for (let i = 0; i < 20; i++) wear(x - random() * 0.012, random() * circumference, 0.61)
  }
  for (const v of [0.25, 0.75]) {
    const y = v * circumference
    p.line('#453f344f', 0, y, length, y, 0.004)
    p.c.save()
    p.c.translate(2.318, y)
    if (v > 0.5) p.c.rotate(PI)
    p.text('450 US GAL', 0, 0.009, 0.024, '#383938', 0.88)
    for (let i = 0; i < 3; i++) rect('#37393399', -0.084, 0.021 + i * 0.011, 0.155 - i * 0.016, 0.005)
    p.c.restore()
  }
  for (const x of [2.468, 3.222])
    for (const y of [0.115, circumference - 0.115]) stain(x, y, 0.22, 0.082, '#423d3154')
  for (let i = 0; i < 115; i++)
    stain(random() * length, random() * circumference, 0.06 + random() * 0.26, 0.034, '#36322812')
  return p.finish(0.35)
}

// The tank axis rises aft. Keep the fairing flush against both the tilted
// tank shoulder and the anhedral wing, including the narrower trailing end.
function pylon(z: number) {
  return grid(
    42,
    32,
    (u, v) => {
      const h = (1 - cos(tau * v)) / 2
      const side = sin(tau * v)
      const offset = 0.092 * sin(PI * u) ** 0.35 * Math.sign(side) * Math.abs(side) ** 0.4
      const top = 10.926 + u * 2.118
      const bottom = 1.927 + u * 1.963
      const y = Math.sqrt(span(bottom) ** 2 - offset ** 2) - 0.021
      const x = nose + bottom * cos(pitch) - y * sin(pitch)
      const height = axis + bottom * sin(pitch) + y * cos(pitch)
      const skin = wingHeight(top, z + offset, -1) + 0.018
      return [top + (x - top) * h, skin + (height - skin) * h, offset, u, h]
    },
    true,
  )
}

export function addF105Tanks(root: T.Group) {
  const pair = new T.Group()
  pair.name = '450 US gal wing tanks'
  root.add(pair)
  const skin = tankPaint()
  const fairing = pylonPaint()
  const alloy = paint('#afb1ae', 0.41, 0.65)
  const metal = paint('#727571', 0.42, 0.64)
  alloy.name = 'Swept tank fins'
  metal.name = 'Fin roots and sway braces'
  for (const s of [1, -1]) {
    const station = new T.Group()
    station.name = (s > 0 ? 'Port' : 'Starboard') + ' 450 US gal tank'
    station.position.z = s * 2.58
    pair.add(station)
    workshop(station).mesh(pylon(station.position.z), fairing).name = 'Tank fairing'
    const tank = new T.Group()
    tank.position.set(nose, axis, 0)
    tank.rotation.z = pitch
    station.add(tank)
    workshop(tank).mesh(
      grid(
        96,
        48,
        (u, v) => {
          const x = (length * (1 - cos(PI * u))) / 2
          const r = span(x)
          return [x, r * cos(tau * v), r * sin(tau * v), x / length, v]
        },
        true,
      ),
      skin,
    ).name = '450 US gal tank shell'
    const parts = new T.Group()
    const { mesh, rod } = workshop(parts)
    rod([length - 0.01, 0, 0], [length, 0, 0], 0.016, metal, 0.014)
    // One upright fin and two swept, downward-canted fins. The root
    // follows the taper of the cone, and each tip has a shorter chord.
    for (const angle of [0, tau / 3, -tau / 3]) {
      const point = (x: number, r: number, d = 0): P => [
        x,
        r * cos(angle) - d * sin(angle),
        r * sin(angle) + d * cos(angle),
      ]
      mesh(
        grid(
          10,
          24,
          (u, v) => {
            const f = (1 - cos(tau * v)) / 2
            const base = 5.082 + 0.516 * f
            const x = base + (5.505 + 0.336 * f - base) * u
            const r = (span(base) - 0.009) * (1 - u) + 0.564 * u
            return [...point(x, r, 0.011 * sin(tau * v) * (1 - u) ** 0.24), u, v]
          },
          true,
        ),
        alloy,
      )
      for (const x of [5.082, 5.34])
        rod(point(x, span(x)), point(x + 0.258, span(x + 0.258)), 0.017, metal, 0.017, 8)
    }
    for (const x of [2.468, 3.222])
      for (const side of [-1, 1]) {
        const y = Math.sqrt(radius ** 2 - 0.119 ** 2)
        rod([x, 0.452, side * 0.065], [x, y + 0.014, side * 0.119], 0.022, metal, 0.014, 10)
        rod([x, y + 0.02, side * 0.125], [x, y - 0.004, side * 0.117], 0.032, metal, 0.036)
      }
    assemble(tank, parts, 1)
  }
}
