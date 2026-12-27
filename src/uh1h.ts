import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { aft, crown, join, mix, noseStation, pan, sill } from './uh1hShape'
import { drab, shellPaint } from './uh1hPaint'
import { rotors } from './uh1hRotors'
import { tail } from './uh1hTail'
import { powerplant } from './uh1hEngine'
import { flightDeck } from './uh1hCrew'
import { windows } from './uh1hGlazing'
import { doorMounts } from './uh1hDoors'
import { cargo } from './uh1hCabin'

export function shell(root: T.Group) {
  const skin = shellPaint()
  const parts = new T.Group()
  const { mesh, block, rod, oval, tube } = workshop(parts)
  const dark = paint('#262823', 0.68, 0.22),
    blade = paint(drab, 0.62, 0.22)
  const silver = paint('#a39f8e', 0.38, 0.67)
  const white = paint('#dfdcc8', 0.22, 0.22)
  white.name = 'White roof and belly position lights'
  for (const s of [-1, 1]) {
    mesh(
      grid(
        52,
        30,
        (u, v) => {
          const x = mix(noseStation, join, u)
          return [...pan(x, s, v), (x - 0.885) / 5.77, 1 - 0.31 * v]
        },
        s < 0,
      ),
      skin,
    )
    mesh(
      grid(
        80,
        100,
        (u, v) => {
          const x = mix(join, 6.572, u)
          return [...aft(x, s, v), (x - 0.885) / 5.77, v]
        },
        s > 0,
      ),
      skin,
    )
    for (const x of [4.254, 4.876, 5.644, 6.233]) {
      const at = (v: number) => aft(x, s, v)
      tube(
        Array.from({ length: 31 }, (_, i) => at(0.52 + i * 0.015)),
        0.006,
        blade,
      )
    }
    // Jamb reinforcements wrap the lower longeron. The aft pair lie
    // directly beneath the cabin track, ahead of the M23 mount.
    for (const x of [2.26, 3.012, 3.336]) {
      const [a, y, z] = pan(x, s, 0.86)
      block([a, (sill + y) / 2, z], [0.104, sill - y + 0.016, 0.053], blade, 0.009)
      for (const h of [y + 0.031, sill - 0.049])
        rod([a, h, z + 0.019 * s], [a, h, z + 0.037 * s], 0.012, silver, 0.011, 6)
    }
    // TM 55-1520-210-10, 2-65. Each side has two coloured lights,
    // plus a white lens inboard of the upper one on the crown.
    const lens = paint(s > 0 ? '#ab211c' : '#186d4e', 0.19, 0.28)
    lens.name = (s > 0 ? 'Port' : 'Starboard') + ' upper and lower position lights'
    oval([2.35, 2.14, s * 1.033], [0.133, 0.043, 0.083], blade)
    oval([2.328, 2.14, 1.091 * s], [0.064, 0.034, 0.044], lens)
    const [, y, z] = crown(2.35, s, 0.577)
    oval([2.35, y, z], [0.086, 0.027, 0.057], blade)
    oval([2.339, y + 0.019, z], [0.054, 0.027, 0.037], white)
    const [, low, side] = pan(2.35, s, 0.873)
    oval([2.35, low, side], [0.112, 0.048, 0.052], blade)
    oval([2.326, low - 0.021, side + s * 0.037], [0.059, 0.028, 0.033], lens)
    oval([6.094, 1.343, 0.723 * s], [0.14, 0.074, 0.035], blade)
    tube(
      [
        [5.493, 1.391, 0.931 * s],
        [5.774, 1.505, 1.033 * s],
        [6.355, 1.521, 1.116 * s],
      ],
      0.009,
      dark,
    )
    // Step and handhold alongside the transmission inspection platform.
    tube(
      [
        [3.509, 2.188, 0.942 * s],
        [3.559, 2.249, 0.964 * s],
        [3.802, 2.249, 0.964 * s],
        [3.856, 2.187, 0.942 * s],
      ],
      0.011,
      blade,
    )
  }
  // Fig. 2-1, sheet 2. Retracted searchlight under the chin and
  // landing light aft of the front cross tube, both on the centreline.
  for (const [x, y, r] of [
    [0.666, 0.511, 0.126],
    [2.611, pan(2.611, 1, 0)[1], 0.118],
  ]) {
    rod([x, y + 0.055, 0], [x, y - 0.016, 0], r, blade, r, 32)
    rod([x, y - 0.015, 0], [x, y - 0.023, 0], r * 0.95, dark, r * 0.95, 32)
    oval([x, y - 0.022, 0], [r * 0.849, 0.014, r * 0.849], silver)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      const u = x + 0.91 * r * Math.cos(a),
        v = 0.91 * r * Math.sin(a)
      rod([u, y - 0.022, v], [u, y - 0.025, v], 0.004, silver, 0.004, 6)
    }
  }
  oval([3.23, 0.403, 0], [0.086, 0.032, 0.058], dark)
  oval([3.23, 0.385, 0], [0.054, 0.035, 0.037], white)
  block([3.62, 0.407, 0], [0.39, 0.076, 0.29], dark)
  rod([3.62, 0.388, 0], [3.62, 0.283, 0], 0.059, silver)
  tube(
    [
      [3.609, 0.314, 0],
      [3.673, 0.241, 0],
      [3.598, 0.208, 0],
      [3.551, 0.261, 0],
    ],
    0.022,
    dark,
  )
  for (const [x, y] of [
    [1.826, 0.453],
    [4.917, 0.53],
  ]) {
    block([x, y, 0], [0.202, 0.037, 0.089], blade)
    block([x + 0.027, y - 0.092, 0], [0.101, 0.216, 0.022], dark, 0.009).rotation.z = 0.28
  }
  const group = new T.Group()
  group.name = 'Cabin shell, cargo hook and landing lights'
  assemble(group, parts, 1)
  root.add(group)
}

export function skids(root: T.Group) {
  const parts = new T.Group()
  const { rod, block, tube, oval } = workshop(parts)
  const tubePaint = paint('#34352d', 0.56, 0.36)
  tubePaint.name = 'Skid tubes and shoes'
  const collar = paint('#4e5042', 0.59, 0.32)
  const steel = paint('#827f70', 0.46, 0.63)
  // 8 ft 6 39/64 in outside the skid tubes. Cross tubes arch over the
  // skids to two saddle fittings on each side of the lower longerons.
  const spacing = 1.253
  for (const x of [2.077, 4.46]) {
    const curve: P[] = []
    for (const s of [-1, 1]) {
      const side: P[] = [
        [x, 0.074, s * spacing],
        [x, 0.147, s * 1.213],
        [x, 0.304, s * 1.076],
        [x, 0.462, s * 0.847],
        [x, 0.512, s * 0.684],
        [x, 0.534, s * 0.431],
      ]
      curve.push(...(s < 0 ? side : side.reverse()))
      block([x, 0.524, 0.724 * s], [0.229, 0.122, 0.161], collar, 0.027)
      rod([x - 0.132, 0.491, 0.763 * s], [x + 0.132, 0.491, 0.763 * s], 0.021, steel)
      rod([x - 0.09, 0.066, spacing * s], [x + 0.09, 0.066, spacing * s], 0.067, collar)
      for (const d of [-0.076, 0.076]) {
        rod([x + d, 0.066, spacing * s], [x + d + 0.014, 0.066, spacing * s], 0.071, steel)
        rod([x + d, 0.064, s * 1.301], [x + d, 0.064, s * 1.336], 0.013, steel, 0.013, 6)
      }
    }
    tube(curve, 0.048, tubePaint)
  }
  for (const s of [-1, 1]) {
    const z = s * spacing
    tube(
      [
        [1.17, 0.304, z],
        [1.239, 0.261, z],
        [1.496, 0.131, z],
        [1.801, 0.074, z],
        [2.065, 0.066, z],
        [3.557, 0.066, z],
        [4.913, 0.066, z],
        [5.034, 0.077, z],
      ],
      0.05,
      tubePaint,
    )
    oval([1.17, 0.304, z], [0.045, 0.043, 0.05], collar)
    rod([5.021, 0.077, z], [5.058, 0.078, z], 0.05, collar, 0.047)
    for (const x of [1.961, 2.406, 2.856, 3.31, 3.764, 4.22, 4.688]) {
      block([x, 0.017, z], [0.431, 0.034, 0.088], tubePaint, 0.011)
      block([x, 0.006, z], [0.384, 0.012, 0.082], steel, 0.004)
    }
    tube(
      [
        [1.257, 0.27, z],
        [1.32, 0.314, z],
        [1.379, 0.302, z],
        [1.372, 0.203, z],
      ],
      0.012,
      steel,
    )
  }
  const group = new T.Group()
  group.name = 'Skids and arched cross tubes'
  assemble(group, parts, 1)
  root.add(group)
}

export function cockpit(root: T.Group) {
  const kit = flightDeck(root)
  windows(root, kit)
  return kit
}

export function buildHuey() {
  const root = new T.Group()
  root.name = 'Bell UH-1H Iroquois • Centaur 68-16237'
  root.position.set(-6.19, -1.81, 0)
  shell(root)
  skids(root)
  powerplant(root)
  tail(root)
  rotors(root)
  cargo(root, cockpit(root))
  doorMounts(root)
  return root
}
