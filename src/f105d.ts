import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { body, canopy, hull, joint, length, muzzle, opening, shell, sill, skin } from './f105dShape'
import { bodyUV, thunderchiefBody } from './f105dPaint'
import { surfaces } from './f105dSurfaces'
import { cockpit } from './f105dDetails'
import { stores } from './f105dStores'
import { jetPipe, petals } from './f105dEngine'

const { PI, cos, sin } = Math
const sides = [1, -1]

function nose(root: T.Group) {
  const fittings = new T.Group()
  const { mesh, rod, oval, tube } = workshop(fittings)
  const silver = paint('#b7b5ab', 0.37, 0.68)
  const steel = paint('#777772', 0.43, 0.68)
  const charcoal = paint('#282926', 0.52, 0.19)
  const red = paint('#aa2d22', 0.28, 0.29)
  const y = -0.2905
  rod([0, y, 0], [0.202, y, 0], 0.004, silver, 0.009, 14)
  rod([0.192, y, 0], [0.213, y, 0], 0.009, steel, 0.013, 16)
  rod([0.213, y, 0], [0.797, y, 0], 0.013, silver, 0.023, 24)
  rod([0.79, y, 0], [0.814, y, 0], 0.024, steel, 0.025, 24)
  rod([0.814, y, 0], [1.028, y, 0], 0.025, charcoal, 0.048, 30)

  // The rolled edges flank the recessed port trough in the skin.
  for (const sign of sides) {
    const y = muzzle.y + sign * (muzzle.half + 0.005)
    tube(
      Array.from({ length: 10 }, (_, i): P => {
        const x = T.MathUtils.lerp(muzzle.front, muzzle.rear, i / 9)
        return [x, y, skin(x, y)]
      }),
      0.0048,
      steel,
    )
  }
  // Two flush refuelling provisions on the D: a boom receptacle on the
  // centreline and the doors over the retracted probe on the port shoulder.
  function cover(x0: number, x1: number, a: number, w: number, material: T.Material) {
    for (const rim of [true, false]) {
      mesh(
        grid(
          32,
          14,
          (u, v) => {
            const x = x0 + (x1 - x0) * u
            const round = 1 - 0.245 * Math.abs(2 * u - 1) ** 10
            const [, h, z] = hull(x, a + w * (v - 0.5) * round * (rim ? 1 : 0.92), 1)
            const d = rim ? 1.005 : 1.009
            const waist = section(body, x)[4]
            return [x, waist + (h - waist) * d, z * d, u, v]
          },
          true,
        ),
        rim ? charcoal : material,
      )
    }
  }
  cover(3.616, 4.367, 0, 0.259, paint('#4e4934', 0.63, 0.18))
  cover(3.497, 4.939, 0.187, 0.061, silver)
  for (const x of [3.649, 4.331]) {
    const crown = section(body, x)[0]
    rod([x, crown + 0.005, -0.078], [x, crown + 0.005, 0.078], 0.006, steel)
  }
  oval([3.549, section(body, 3.549)[0] + 0.001, 0], [0.059, 0.012, 0.042], red)
  const axle = (x: number, y: number, s: number, d: number): P => [x, y, s * (skin(x, y) + d)]
  rod(axle(3.192, 0.009, -1, -0.005), axle(3.192, 0.009, -1, 0.012), 0.048, steel, 0.042, 22)
  rod(axle(3.192, 0.009, -1, 0.005), axle(3.192, 0.009, -1, 0.089), 0.019, silver, 0.01)
  rod(axle(3.192, 0.009, -1, 0.081), axle(3.116, -0.001, -1, 0.118), 0.014, silver, 0.011)
  for (const s of sides) {
    rod(axle(6.047, -0.342, s, -0.009), axle(6.047, -0.342, s, 0.009), 0.041, steel, 0.039, 18)
    rod(axle(6.047, -0.342, s, 0.009), axle(6.047, -0.342, s, 0.014), 0.018, charcoal, 0.017)
  }
  const group = new T.Group()
  group.name = 'Pitot, cannon opening and refuelling doors'
  assemble(group, fittings, 1)
  root.add(group)
}

function fittings(root: T.Group) {
  const parts = new T.Group()
  const { rod, oval, mesh } = workshop(parts)
  const dark = paint('#31302d', 0.54, 0.41)
  const metal = paint('#97968e', 0.39, 0.69)
  const seal = paint('#5d5750', 0.71, 0.23)
  // The pale aerial in USAF photo 060901-F-1234S-013 has a swept
  // leading edge and a much longer chord than the small drain stubs.
  const base = section(body, 7.226)[1]
  oval([7.226, base, 0], [0.242, 0.016, 0.049], metal)
  mesh(
    grid(
      16,
      24,
      (u, v) => {
        const a = 2 * PI * v
        const cap = Math.sqrt(1 - u ** 12)
        return [
          7.226 + 0.056 * u + (0.214 - 0.043 * u) * cap * cos(a),
          base - 0.096 * u,
          0.019 * cap * sin(a),
          u,
          v,
        ]
      },
      true,
    ),
    paint('#e1ded1', 0.49, 0.12),
  )
  for (const x of [4.261, 5.493, 6.531]) {
    const h = section(body, x)[1]
    oval([x, h + 0.003, 0], [0.074, 0.013, 0.043], metal)
  }
  for (const s of sides) {
    for (const x of [13.946, 14.585, 15.141]) {
      const [, y, z] = hull(x, 0.704, s)
      rod([x, y + 0.018, z - s * 0.016], [x + 0.014, y - 0.011, z + s * 0.014], 0.019, seal)
    }
  }
  const [, y, z] = hull(15.959, 0.719, -1)
  rod([15.947, y + 0.019, z + 0.024], [16.019, y - 0.046, z - 0.035], 0.024, metal, 0.018)
  rod([16.019, y - 0.046, z - 0.035], [16.031, y - 0.053, z - 0.041], 0.015, dark, 0.013)
  const group = new T.Group()
  group.name = 'Ventral aerial and service fittings'
  assemble(group, parts, 1)
  root.add(group)
}

export function buildThunderchief() {
  const root = new T.Group()
  root.name = 'Republic F-105D-30-RE Thunderchief • 62-4234'
  root.position.x = -length / 2
  const { mesh } = workshop(root)
  const [front, back] = opening
  const frames = [body[0][0], front, back, joint]
  for (const s of sides) {
    const mat = thunderchiefBody(s)
    for (let i = 0; i < frames.length - 1; i++) {
      const a = frames[i],
        b = frames[i + 1]
      mesh(
        grid(
          Math.ceil((b - a) * 23),
          84,
          (u, v) => {
            const p = shell(a + (b - a) * u, v, s, i === 1)
            return [...p, ...bodyUV(...p)]
          },
          s > 0,
        ),
        mat,
      ).name = 'Area-ruled fuselage'
    }
    petals(root, s, mat)
  }
  for (const x of opening) {
    mesh(
      grid(
        5,
        64,
        (u, v) => {
          const [, y, z] = canopy(x, v)
          return [x, sill(x) + u * (y - sill(x)), z, u, v]
        },
        x === back,
      ),
      paint('#262823', 0.78),
    )
  }
  nose(root)
  jetPipe(root)
  fittings(root)
  surfaces(root)
  stores(root)
  cockpit(root)
  return root
}
