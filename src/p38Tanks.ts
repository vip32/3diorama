import * as T from 'three'
import { grid, paint, section, workshop } from './geometry'
import { sheet } from './paint'
import { gray } from './p38Paint'
import { wingUnderside } from './p38Wings'

// The small centre-section tanks have a full nose and a long tapered
// stern. The joint between pressed halves follows the horizontal meridian.
const tau = 2 * Math.PI
const centre = -0.848
const nose = 2.89
const length = 2.96
const radii = [
  [0, 0.001],
  [0.016, 0.057],
  [0.06, 0.107],
  [0.196, 0.177],
  [0.36, 0.231],
  [0.591, 0.284],
  [0.88, 0.327],
  [1.156, 0.346],
  [1.31, 0.349],
  [1.672, 0.329],
  [2.015, 0.266],
  [2.439, 0.151],
  [2.77, 0.061],
  [length, 0.006],
]
const radius = (x: number) => section(radii, x - nose)[0]

function tankSkin(s: number) {
  const p = sheet(length, 2.2, 372, 384 + s)
  p.rect('#949892', 0, 0, length, 2.2)
  p.rect('#737873', 0, 1.1, length, 1.1)
  for (const a of [0, 1.1, 2.2]) {
    p.line('#282b2abc', 0, a, length, a, 0.01)
    p.line('#d7d4be70', 0, a + 0.006, length, a + 0.006, 0.004)
  }
  for (const x of [0.43, 2.16]) {
    p.line('#3d42426a', x, 0, x, 2.2, 0.004)
    p.line('#e2e2d353', x + 0.005, 0, x + 0.005, 2.2, 0.003)
  }
  for (let i = 0; i < 80; i++) {
    const x = p.random() * length,
      v = p.random() * 2.2
    p.stain(x, v, 0.055 + p.random() * 0.17, 0.023 + p.random() * 0.045, '#2a2a2111')
    p.wear(x, p.random() < 0.5 ? 1.103 : 0.004, 0.5)
  }
  for (const v of [0.112, 0.988]) {
    for (const x of [1.01, 1.48]) p.stain(x, v, 0.142, 0.054, '#39362b4d')
    for (let i = 0; i < 7; i++) p.stain(0.697 + p.random() * 0.12, v, 0.22, 0.022, '#44392915')
  }
  return p.finish(0.33)
}

export function tanks(root: T.Group) {
  const rib = paint('#828780', 0.5, 0.4),
    metal = paint('#676962', 0.36, 0.72)
  const fairing = paint(gray, 0.6, 0.18),
    rubber = paint('#232421', 0.74, 0.07)
  for (const s of [-1, 1]) {
    const assembly = new T.Group()
    assembly.name = (s > 0 ? 'Port' : 'Starboard') + ' 150 US gal drop tank'
    root.add(assembly)
    const tank = new T.Group()
    tank.name = '150 US gal drop tank'
    assembly.add(tank)
    const body = workshop(tank)
    const z = 1.253 * s
    body.mesh(
      grid(92, 56, (u, v) => {
        const x = nose + length * (0.5 - 0.5 * Math.cos(Math.PI * u)),
          r = radius(x)
        return [x, centre + r * Math.sin(tau * v), z + r * Math.cos(tau * v), u, v]
      }),
      tankSkin(s),
    ).name = 'Pressed tank shell'
    for (const side of [1, -1]) {
      body.mesh(
        grid(
          92,
          6,
          (u, v) => {
            const x = nose + length * (0.5 - 0.5 * Math.cos(Math.PI * u))
            return [
              x,
              centre + 0.005 * Math.sin(tau * v),
              z + side * (radius(x) + 0.011 * Math.cos(tau * v)),
              u,
              v,
            ]
          },
          side < 0,
        ),
        rib,
      ).name = 'Tank flange'
    }
    const a = 3.59
    const capY = centre + Math.sqrt(radius(a) ** 2 - 0.108 ** 2)
    body.rod([a, capY - 0.022, z + 0.099 * s], [a - 0.006, capY + 0.01, z + 0.112 * s], 0.05, rib, 0.047, 28)
    body.rod(
      [a - 0.006, capY + 0.009, z + 0.112 * s],
      [a - 0.007, capY + 0.016, z + 0.115 * s],
      0.039,
      metal,
      0.038,
      28,
    )
    body.block([a - 0.008, capY + 0.018, z + 0.116 * s], [0.046, 0.009, 0.009], rubber, 0.003)
    // Fuel coupling ahead of the forward shackle.
    body.tube(
      [
        [3.777, centre + radius(3.777) - 0.015, z],
        [3.776, -0.468, z],
        [3.854, -0.424, z],
        [3.863, -0.38, z],
      ],
      0.017,
      rubber,
    )

    // The rack saddle bears on the wing. Each foot reaches the actual
    // curvature of the tank, with paired pads on each side.
    const { mesh, rod, block } = workshop(assembly)
    const bottom = -0.458
    mesh(
      grid(
        32,
        8,
        (u, v) => {
          const x = 3.426 + 1.431 * u
          const sh = Math.sin(u * Math.PI) ** 0.46
          const side = Math.cos(v * tau)
          const station = z + side * 0.075 * sh
          const top = wingUnderside(x, Math.abs(station)) + 0.008
          return [x, top + (bottom - top) * Math.max(0, Math.sin(v * tau)) * sh, station, u, v]
        },
        true,
      ),
      fairing,
    ).name = 'Tank rack fairing'
    block([4.14, bottom + 0.036, z], [0.59, 0.08, 0.096], metal, 0.016)
    for (const x of [3.966, 4.322]) {
      block([x, bottom - 0.03, z], [0.05, 0.075, 0.025], rubber, 0.008)
      for (const side of [-1, 1]) {
        const y = centre + Math.sqrt(radius(x) ** 2 - 0.134 ** 2)
        rod([x, bottom + 0.064, z + side * 0.036], [x, y + 0.012, z + side * 0.134], 0.019, metal, 0.012, 10)
        rod([x, y + 0.021, z + side * 0.134], [x, y - 0.005, z + side * 0.127], 0.029, rubber, 0.033)
      }
    }
  }
}
