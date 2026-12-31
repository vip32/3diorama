import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { assemble, type FlightKit } from './flightKit'
import { canopyFrames } from './canopy'
import { aft, belly, bow, deck, front, join, pane } from './ah1gShape'
import { drab, hullH, hullW, hullPaint } from './ah1gPaint'
import { cobraCrew } from './ah1gCrew'
import { cobraStores } from './ah1gStores'
import { powerplant } from './ah1gEngine'
import { tail, wings } from './ah1gSurfaces'
import { cobraRotors } from './ah1gRotors'
import { rotorExposure as bellExposure } from './uh1hRotors'

export const rotorExposure = (root: T.Group) => bellExposure(root, 1677)

const { PI, cos, sin } = Math
const mix = T.MathUtils.lerp

function shell(root: T.Group) {
  const skins = [hullPaint(-1), hullPaint(1)]
  const parts = new T.Group()
  const { mesh, tube, rod, block, oval } = workshop(parts)
  const dark = paint('#252821', 0.64, 0.216)
  const frame = paint(drab, 0.62, 0.22)
  const black = paint('#171816', 0.73, 0.11)
  const silver = paint('#9d9c8c', 0.41, 0.63)
  const grey = paint('#686859', 0.53, 0.39)
  for (const [j, s] of [-1, 1].entries()) {
    const skin = skins[j]
    // Unbroken lower shell below the real cockpit opening. Extend the
    // unwrapped bottom view under the keel for the rows of access plates.
    const cuts = [front, bow, aft, join]
    for (let i = 1; i < cuts.length; i++) {
      const left = cuts[i - 1],
        right = cuts[i]
      const n = Math.ceil((right - left) * 42)
      mesh(
        grid(
          n,
          40,
          (u, v) => {
            const x = mix(left, right, u)
            const [a, y, z] = belly(x, s, v)
            const roll = T.MathUtils.smoothstep(x, 1.76, 2.911) * (1 - T.MathUtils.smoothstep(x, 5.74, join))
            const under = 0.291 * roll * (1 - Math.min(1, Math.abs(z) / 0.435))
            return [a, y, z, x / hullW, (hullH - y + under) / hullH]
          },
          s < 0,
        ),
        skin,
      )
      if (i !== 2)
        mesh(
          grid(
            n,
            40,
            (u, v) => {
              const [x, y, z] = deck(mix(left, right, u), s, v)
              return [x, y, z, x / hullW, (hullH - y) / hullH]
            },
            s > 0,
          ),
          skin,
        )
    }
    // Access caps and the narrow forward step outboard of the nose bay.
    for (const [x, y, r] of [
      [3.735, 1.722, 0.096],
      [3.52, 1.827, 0.054],
    ]) {
      const on = (d: number): P => [x, y, s * (0.459 + d)]
      rod(on(-0.035), on(0.003), r, frame, r, 28)
      rod(on(0.003), on(0.008), r * 0.878, dark, r * 0.878, 28)
      rod(on(0.008), on(0.011), r * 0.643, grey, r * 0.643, 26)
      block(on(0.012), [r * 0.755, 0.014, 0.009], black, 0.003).rotation.z = 0.62
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        const at = (d: number): P => [x + 0.773 * r * cos(a), y + 0.773 * r * sin(a), s * (0.466 + d)]
        rod(at(0), at(0.003), 0.0037, silver, 0.0037, 6)
      }
    }
    for (const x of [1.874, 2.746]) {
      const [, y, z] = belly(x, s, 0.274)
      const foot = (d: number): P => [x + d, y, z]
      const path: P[] = [
        foot(-0.118),
        [x - 0.116, y - 0.034, z + s * 0.082],
        [x - 0.095, y - 0.044, z + s * 0.13],
        [x + 0.095, y - 0.044, z + s * 0.13],
        [x + 0.116, y - 0.034, z + s * 0.082],
        foot(0.118),
      ]
      tube(path, 0.011, dark)
      for (const a of [-0.118, 0.118]) {
        const end = foot(a)
        rod([end[0], end[1], end[2] - s * 0.062], [end[0], end[1], end[2] + s * 0.017], 0.022, frame)
      }
    }
  }
  // 040's rounded transparent lamp housing is evident between the
  // black anti-glare panel and the shark mouth in Nemeyer's head-on shot.
  const window = new T.MeshPhysicalMaterial({
    name: 'Nose lamp fairing',
    color: '#84928a',
    roughness: 0.067,
    metalness: 0.28,
    transparent: true,
    opacity: 0.55,
    clearcoat: 1,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const lamp = paint('#ded6bf', 0.22, 0.43)
  const mirror = paint('#74796e', 0.24, 0.79)
  const at = (a: number, t: number): P => [
    front * (1 - cos(t)),
    1.162 + 0.152 * cos(a) * sin(t),
    0.206 * sin(a) * sin(t),
  ]
  mesh(
    grid(20, 54, (u, v) => [...at(2 * PI * v, 0.5 * PI * u), u, v], true),
    window,
  )
  tube(
    Array.from({ length: 43 }, (_, i) => at((PI * i) / 21, PI / 2)),
    0.009,
    grey,
  )
  mesh(
    grid(
      1,
      52,
      (u, v) => [front + 0.001, 1.162 + 0.152 * u * cos(2 * PI * v), 0.206 * u * sin(2 * PI * v), u, v],
      true,
    ),
    black,
  )
  for (const s of [-1, 1]) {
    const center = (x: number): P => [x, 1.144, s * 0.079]
    rod(center(0.078), center(0.141), 0.071, silver, 0.059, 22)
    rod(center(0.076), center(0.081), 0.062, grey, 0.064, 22)
    oval(center(0.077), [0.013, 0.051, 0.051], mirror)
    rod(center(0.046), center(0.072), 0.012, silver, 0.016, 16)
    rod([0.041, 1.214, 0.025 * s], [0.141, 1.267, 0.111 * s], 0.004, silver)
  }
  rod([0.057, 1.243, 0], [0.174, 1.281, 0], 0.014, grey, 0.019, 16)
  rod([0.067, 1.246, 0], [-0.182, 1.246, 0], 0.009, silver, 0.006, 16)
  rod([-0.182, 1.246, 0], [-0.184, 1.246, 0], 0.004, black)
  for (const x of [0.202, 0.292]) {
    const [a, y] = deck(x, 1, 0)
    rod([a, y - 0.006, 0], [a - 0.003, y + 0.004, 0], 0.011, grey, 0.011, 14)
    rod([a - 0.003, y + 0.004, 0], [a - 0.004, y + 0.006, 0], 0.007, silver, 0.007, 6)
  }
  // Recesses under the gunner station and two belly blade mounts.
  for (const [x, y] of [
    [2.093, 0.482],
    [5.462, 0.429],
  ]) {
    block([x, y, 0.018], [0.155, 0.048, 0.077], frame)
    block([x + 0.029, y - 0.094, 0.018], [0.094, 0.157, 0.019], dark, 0.008).rotation.z = 0.24
  }
  rod([1.793, 0.568, 0], [1.793, 0.432, 0], 0.056, dark, 0.047)
  oval([1.793, 0.43, 0], [0.048, 0.025, 0.048], lamp)
  const group = new T.Group()
  group.name = 'Armoured nose, landing lights and belly'
  assemble(group, parts, 1)
  root.add(group)
  powerplant(root, skins)
}

function glazing(root: T.Group, kit: FlightKit) {
  const hood = new T.MeshPhysicalMaterial({
    name: 'Perspex hood',
    color: '#afc3c4',
    roughness: 0.088,
    metalness: 0.057,
    clearcoat: 1,
    transparent: true,
    opacity: 0.208,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const parts = new T.Group()
  const { mesh, rod, tube, block } = workshop(parts)
  const frame = paint('#46483c', 0.67, 0.24)
  const bright = paint('#9b9d92', 0.41, 0.63)
  const lock = paint('#282923', 0.56, 0.36)
  const divide = (2.12 - bow) / (aft - bow)
  mesh(
    grid(81, 76, (u, v) => [...pane(u, v), u, v], true),
    hood,
  )
  // The G has a continuous, bulged greenhouse. In contrast to the later
  // angular glazing its centre rails curve down to the nose unbroken.
  canopyFrames(root, kit, pane, (bar) => {
    for (const v of [0, 1]) bar((u) => [u, v], 0.027, '#2c302a')
    for (const v of [0.33, 0.67]) bar((u) => [u, v], 0.019, '#414335')
    for (const u of [0, divide, 1]) {
      for (const edge of [0, 0.67]) bar((v) => [u, edge + 0.33 * v], u === divide ? 0.028 : 0.024, '#383b32')
    }
    for (const u of [0, divide, 0.757, 1])
      bar((v) => [u, 0.33 + 0.34 * v], u === 0 ? 0.025 : 0.017, '#424437')
  })
  // Front port and rear starboard doors hinge along their roof rails.
  // Position latch bolts and handles on the local sloping sill.
  for (const s of [-1, 1]) {
    const start = s > 0 ? 0 : divide,
      end = s > 0 ? divide : 1
    const outer = s > 0 ? 1 : 0
    const hinge = s > 0 ? 0.67 : 0.33
    const pos = (u: number, v: number, dy = 0, dz = 0): P => {
      const [x, y, z] = pane(mix(start, end, u), v)
      return [x, y + dy, z + dz * s]
    }
    for (const u of [0.071, 0.444, 0.793]) {
      rod(pos(u, hinge, 0.013), pos(u + 0.116, hinge, 0.013), 0.014, frame)
      for (const k of [u, u + 0.105]) {
        rod(pos(k, hinge, 0.013), pos(k + 0.011, hinge, 0.013), 0.015, bright)
      }
    }
    const latch = (u: number, dy: number, dz: number) => pos(u, outer, dy, dz)
    rod(latch(0.653, 0, -0.038), latch(0.653, -0.012, 0.045), 0.024, frame)
    rod(latch(0.653, -0.012, 0.043), latch(0.653, -0.012, 0.057), 0.013, bright, 0.014, 6)
    tube([latch(0.653, -0.011, 0.05), latch(0.641, -0.038, 0.052), latch(0.626, -0.134, 0.05)], 0.011, lock)
    rod(latch(0.631, -0.102, 0.05), latch(0.625, -0.141, 0.05), 0.012, bright)
    block(latch(0.691, 0, -0.027), [0.073, 0.041, 0.045], frame).rotation.z = 0.184
    for (const u of [0.113, 0.893]) {
      rod(pos(u, outer, 0.001, -0.017), pos(u, outer, 0.001, -0.056), 0.016, bright, 0.015, 8)
      rod(pos(u, outer, 0.001, -0.053), pos(u, outer, 0.078, -0.059), 0.009, lock)
    }
  }
  assemble(root, parts, 1)
}

export function cockpit(root: T.Group) {
  const kit = cobraCrew(root)
  glazing(root, kit)
  return kit
}

function skids(root: T.Group) {
  const parts = new T.Group()
  const { rod, block, tube, oval } = workshop(parts)
  const tubePaint = paint('#363933', 0.64, 0.28)
  const strut = paint('#777766', 0.57, 0.32)
  const silver = paint('#918e82', 0.44, 0.58)
  const band = paint('#494b40', 0.61, 0.27)
  // 7 ft 4 in track. Each curved cross tube meets the cabin through
  // two reinforcing saddles and a pair of clamping bands at the shoe.
  for (const s of [-1, 1]) {
    const z = 1.1176 * s
    tube(
      [
        [1.956, 0.23, z],
        [2.034, 0.186, z],
        [2.176, 0.113, z],
        [2.353, 0.072, z],
        [2.642, 0.066, z],
        [4.606, 0.066, z],
        [4.858, 0.071, z],
        [4.986, 0.092, z],
      ],
      0.049,
      tubePaint,
    )
    oval([1.956, 0.23, z], [0.049, 0.049, 0.049], band)
    rod([4.982, 0.092, z], [5.004, 0.095, z], 0.05, band, 0.048)
    for (const x of [3.172, 4.71]) {
      const curve: P[] = [
        [x + 0.071, 0.531, s * 0.286],
        [x + 0.061, 0.538, s * 0.462],
        [x + 0.04, 0.509, s * 0.664],
        [x + 0.021, 0.443, s * 0.836],
        [x + 0.012, 0.326, s * 0.965],
        [x, 0.076, z],
      ]
      tube(curve, 0.053, strut)
      block([x + 0.066, 0.525, s * 0.398], [0.242, 0.168, 0.135], band, 0.022)
      for (const dx of [-0.081, 0.081]) {
        rod([x + 0.061 + dx, 0.51, s * 0.428], [x + 0.061 + dx, 0.51, s * 0.472], 0.014, silver, 0.014, 6)
      }
      rod([x - 0.132, 0.068, z], [x + 0.129, 0.068, z], 0.063, band)
      for (const d of [-0.093, 0.07]) {
        rod([x + d, 0.069, z], [x + d + 0.02, 0.069, z], 0.066, silver)
        rod([x + d + 0.01, 0.074, z + s * 0.059], [x + d + 0.01, 0.074, z + s * 0.078], 0.012, band, 0.012, 6)
      }
    }
    for (const x of [2.478, 2.879, 3.28, 3.681, 4.082, 4.483]) {
      block([x, 0.022, z], [0.384, 0.033, 0.084], band, 0.012)
      block([x, 0.007, z], [0.357, 0.014, 0.077], silver, 0.003)
    }
    tube(
      [
        [2.324, 0.079, z],
        [2.377, 0.146, z],
        [2.413, 0.152, z],
        [2.438, 0.087, z],
      ],
      0.011,
      band,
    )
  }
  const group = new T.Group()
  group.name = 'Fixed skids and cross tubes'
  assemble(group, parts, 1)
  root.add(group)
}

export function buildCobra() {
  const root = new T.Group()
  root.name = 'Bell AH-1G HueyCobra • Kentucky Woman 68-17040'
  root.position.set(-6.28, -1.84, 0)
  shell(root)
  skids(root)
  tail(root)
  wings(root)
  cobraRotors(root)
  cockpit(root)
  cobraStores(root)
  return root
}
