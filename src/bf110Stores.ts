import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop } from './geometry'
import { sheet } from './paint'
import { rlm65 } from './bf110Paint'

// A separate, removable interpretation of the later C fighter-bomber fit.
// The whole saddle comes off with the two stores for the Fornebu aircraft.
export const rackName = 'Fighter-bomber fit'

const profile = [
  [0, 0.003],
  [0.015, 0.057],
  [0.054, 0.103],
  [0.131, 0.147],
  [0.219, 0.174],
  [0.322, 0.184],
  [0.865, 0.184],
  [0.99, 0.179],
  [1.139, 0.158],
  [1.173, 0.15],
  [1.186, 0.144],
  [1.614, 0.025],
  [1.624, 0.023],
]
function shell() {
  const p = sheet(1.624, 1.156, 512, 110250)
  p.rect('#696a50', 0, 0, 1.624, 1.156)
  for (const x of [0.322, 1.17, 1.186]) {
    p.joint(x, 0, x, 1.156, 0.005)
    p.line('#8e8c6b', x + 0.006, 0, x + 0.006, 1.156, 0.003)
  }
  for (const y of [0.29, 0.865]) {
    p.text('SC 250', 0.63, y, 0.047, '#282922', 0.92, y > 0.6)
    p.text('250 kg', 0.798, y + 0.03, 0.02, '#27271c', 1, y > 0.6)
  }
  for (let i = 0; i < 130; i++) {
    const x = 1.6 * p.random(),
      v = p.random() * 1.156
    p.stain(x, v, 0.09 * p.random(), 0.026 * p.random(), '#46403129')
    if (i % 3 === 0) p.wear(x, v, 0.43)
  }
  return p.finish(0.42)
}

export function bombFit(root: T.Group) {
  const rack = new T.Group()
  rack.name = rackName
  root.add(rack)
  const { mesh } = workshop(rack)
  const skin = shell()
  const blue = paint(rlm65, 0.67, 0.23),
    dark = paint('#353b3a', 0.67, 0.31)
  const metal = paint('#676962', 0.43, 0.57),
    fins = paint('#65674f', 0.68, 0.22)
  const yellow = paint('#d7b24a', 0.7, 0.1)
  skin.name = 'Olive casing'
  blue.name = 'Carrier plinth'
  fins.name = 'Pressed tail fins'
  yellow.name = 'Yellow fin stripes'
  metal.name = 'Sway braces'
  dark.name = 'Suspension rack'
  // Rounded fairing sunk into the underside of the centre section.
  const stations = [
    [2.953, 0.096, -0.265],
    [3.015, 0.277, -0.336],
    [3.182, 0.427, -0.405],
    [3.446, 0.448, -0.438],
    [4.09, 0.444, -0.444],
    [4.31, 0.397, -0.409],
    [4.51, 0.218, -0.331],
    [4.625, 0.058, -0.268],
  ]
  mesh(
    grid(
      54,
      36,
      (u, v) => {
        const x = 2.953 + 1.672 * u
        const [w, bottom] = section(stations, x)
        const a = 2 * Math.PI * v
        const f = (t: number) => Math.sign(t) * Math.abs(t) ** 0.54
        return [x, -0.273 + (-0.273 - bottom) * f(Math.cos(a)), w * f(Math.sin(a)), u, v]
      },
      true,
    ),
    blue,
  ).name = 'Twin carrier fairing'
  for (const s of [-1, 1]) {
    const assembly = new T.Group()
    assembly.name = (s > 0 ? 'Port' : 'Starboard') + ' SC 250'
    assembly.position.set(3.008, -0.713, 0.278 * s)
    rack.add(assembly)
    const parts = new T.Group()
    const { mesh, rod, block } = workshop(parts)
    mesh(
      grid(
        65,
        40,
        (u, v) => {
          const x = u * 1.624
          const r = section(profile, x)[0],
            a = 2 * Math.PI * v
          return [x, r * Math.cos(a), r * Math.sin(a), u, v]
        },
        true,
      ),
      skin,
    )
    rod([0, 0, 0], [0.013, 0, 0], 0.024, metal, 0.027, 24)
    rod([1.62, 0, 0], [1.64, 0, 0], 0.024, dark, 0.023)
    // Four folded sheet fins with open gaps between the diagonal tips.
    for (let i = 0; i < 4; i++) {
      const a = ((i + 0.5) * Math.PI) / 2
      for (const d of [-1, 1]) {
        mesh(
          grid(
            10,
            1,
            (u, v) => {
              const x = 1.171 + 0.464 * u
              const r = 0.145 - 0.133 * u + (0.061 + 0.133 * u) * v
              return [x, r, d * 0.003, u, v]
            },
            d < 0,
          ),
          fins,
        ).rotation.x = a
      }
      block(
        [1.403, 0.205 * Math.cos(a), 0.205 * Math.sin(a)],
        [0.464, 0.007, 0.012],
        fins,
        0.002,
      ).rotation.x = a
      const b = block(
        [1.415, 0.181 * Math.cos(a), 0.181 * Math.sin(a)],
        [0.415, 0.028, 0.0068],
        yellow,
        0.001,
      )
      b.rotation.x = a

      const brace = block(
        [1.576, 0.145 * Math.cos(a + Math.PI / 4), 0.145 * Math.sin(a + Math.PI / 4)],
        [0.019, 0.009, 0.29],
        fins,
        0.002,
      )
      brace.rotation.x = a + Math.PI / 4
    }
    block([0.727, 0.285, 0], [1.045, 0.121, 0.137], dark, 0.027)
    block([0.727, 0.217, 0], [0.852, 0.026, 0.097], metal, 0.006)
    block([0.727, 0.195, 0], [0.18, 0.042, 0.049], dark, 0.008)
    for (const x of [0.394, 1.016])
      for (const d of [-1, 1]) {
        rod([x, 0.271, d * 0.04], [x, 0.152, d * 0.135], 0.018, metal, 0.015, 8)
        rod([x, 0.154, 0.134 * d], [x, 0.128, 0.114 * d], 0.035, dark, 0.033, 16)
        rod([x, 0.27, 0.059 * d], [x, 0.27, 0.08 * d], 0.021, metal, 0.02, 6)
      }
    assemble(assembly, parts, 1)
  }
}
