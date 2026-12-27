import * as T from 'three'
import { grid, section, type P } from './geometry'
import { kit, type Finish } from './ch47aShape'
import { sheet } from './paint'

const { PI, sin, cos, sqrt } = Math
const rad = PI / 180
// 59 ft 1.25 in diameter, TM 55-1520-209-10 fig 2-2. The A had
// narrower blades than the B. NASA TP 2014-218374 table A-13 gives
// a 23-inch chord, modified 0012 and -9 degrees linear twist.
const radius = (709.25 * 0.0254) / 2,
  chord = 23 * 0.0254

function bladeSheet() {
  const p = sheet(radius, 2 * chord, 274, 196607)
  p.rect('#474837', 0, 0, radius, chord)
  p.rect('#262727', 0, chord, radius, chord)
  p.rect('#292b28', 0, chord - 0.054, radius, 0.108)
  p.rect('#404035', 0.67, 0, 1.083, 2 * chord)
  p.rect('#5f6051', radius - 0.029, 0, 0.029, 2 * chord)
  p.metal.fillStyle = '#82a407'
  p.metal.fillRect(0, 0, radius, 2 * chord)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 21; i++) {
      const r = 1.763 + i * 0.338
      p.line('#15181870', r, chord + s * 0.17, r, chord + s * 0.582, 0.005)
      p.line('#ceccb93a', r + 0.005, chord + s * 0.17, r + 0.005, chord + s * 0.582, 0.003)
    }
    p.joint(1.71, chord + s * 0.082, 1.71, chord + s * 0.575, 0.005)
    p.joint(radius - 0.114, chord + s * 0.012, radius - 0.114, chord + s * 0.565)
    p.line('#17191784', 1.68, chord + s * 0.171, radius, chord + s * 0.171, 0.006)
    p.line('#c4c6b985', 1.688, chord + s * 0.054, radius, chord + s * 0.054, 0.003)
    for (let b = 0; b < 2; b++) {
      p.rect('#211e1a', 1.318 + 0.082 * b, chord + s * 0.213 - 0.036, 0.072, 0.072)
      for (let j = 0; j < 5; j++)
        p.line(
          '#bbb99d',
          1.332 + 0.082 * b,
          chord + s * 0.21 - 0.022 + 0.009 * j,
          1.375 + 0.082 * b,
          chord + s * 0.21 - 0.022 + 0.009 * j,
          0.003,
        )
    }
  }
  p.layer('paintWear', () => {
    for (let i = 0; i < 1980; i++) {
      const r = radius * sqrt(p.random()),
        y = chord + (p.random() - 0.5) * (0.012 + 0.008 * r)
      p.line(
        i % 3 ? '#bdaf8563' : '#d8d3c261',
        r,
        y,
        r + p.random() * 0.071,
        y + 0.001,
        0.001 + p.random() * 0.003,
      )
    }
  })
  const m = p.finish(0.42)
  m.name = 'Bonded blade skins and leading edge abrasion strips'
  m.clearcoat = 0.08
  return m
}

function rotorBlade(k: Finish, skin: T.Material, d: number) {
  const group = new T.Group()
  const { mesh, rod, box, finish } = kit(group, 'Articulated blade socket and lag damper')
  const { dark, steel, silver, seal } = k
  // The root runs into the feathering socket before stepping out to
  // full chord. +Z points along the blade, d*X leads the quarter chord.
  const plan = [
    [0.738, 0.089, -0.087],
    [1.053, 0.091, -0.093],
    [1.391, 0.12, -0.128],
    [1.682, 0.143, -0.131],
    [1.74, chord * 0.25, -chord * 0.75],
    [radius, chord * 0.25, -chord * 0.75],
  ]
  const point = (r: number, f: number, side: number): P => {
    const [a, b] = section(plan, r)
    const x = a + (b - a) * f
    const h =
      side * 0.6 * chord * (0.2969 * sqrt(f) - 0.126 * f - 0.3516 * f * f + 0.2843 * f ** 3 - 0.1036 * f ** 4)
    const p = (15.4 - (9 * r) / radius) * rad
    const up = 0.045 * (r - 0.351) + 0.046 * (r / radius) ** 3
    return [d * (x * cos(p) - h * sin(p)), up + x * sin(p) + h * cos(p), r]
  }
  mesh(
    grid(
      32,
      38,
      (u, v) => {
        const r = u < 0.5 ? 0.738 + 2 * u * 1.04 : 1.778 + (2 * u - 1) * (radius - 1.778)
        const f = 0.5 + 0.5 * cos(2 * PI * v),
          s = v < 0.5 ? 1 : -1
        return [...point(r, f, s), r / radius, 0.5 - s * 0.5 * f]
      },
      d < 0,
    ),
    skin,
  )
  mesh(
    grid(
      19,
      1,
      (u, v) => {
        const f = 0.5 - 0.5 * cos(PI * u)
        return [...point(radius, f, v * 2 - 1), 0.999, 0.5 + (v - 0.5) * f]
      },
      d > 0,
    ),
    skin,
  )
  // Boeing manual pp. 8–9. Horizontal flapping pin, spindle bearings,
  // vertical lead/lag pin, hydraulic damper and individual oil pots.
  const shaft = (a: number, b: number, r: number, m: T.Material, r1 = r) =>
    rod([0, 0, a], [0, 0, b], r, m, r1, 12)
  shaft(0.131, 0.338, 0.106, dark, 0.084)
  shaft(0.342, 0.546, 0.069, silver, 0.061)
  shaft(0.458, 0.713, 0.082, steel, 0.091)
  shaft(0.481, 0.524, 0.092, dark)
  shaft(0.549, 0.587, 0.089, seal)
  shaft(0.611, 0.663, 0.096, dark)
  for (const s of [-1, 1]) {
    box([s * 0.092, 0, 0.282], [0.046, 0.137, 0.229], steel)
    box([0, 0.057 * s, 0.747], [0.197, 0.038, 0.303], dark)
    rod([s * 0.099, 0, 0.359], [s * 0.136, 0, 0.359], 0.054, dark, 0.051, 12)
    rod([s * 0.135, 0, 0.359], [s * 0.152, 0, 0.359], 0.033, silver, 0.029, 6)
    rod([0, 0.091 * s, 0.724], [0, 0.109 * s, 0.724], 0.056, steel, 0.053, 10)
    rod([0, 0.109 * s, 0.724], [0, 0.126 * s, 0.724], 0.039, silver, 0.034, 6)
  }
  rod([0, -0.091, 0.724], [0, 0.09, 0.724], 0.047, steel)
  for (const z of [0.576, 0.725]) {
    rod([0, 0.071, z], [0, 0.145, z], 0.043, dark, 0.044, 12)
    rod([0, 0.134, z], [0, 0.157, z], 0.047, steel, 0.046, 10)
    rod([0, 0.157, z], [0, 0.162, z], 0.024, silver, 0.021, 8)
  }
  rod([0, -0.016, 0.556], [d * 0.231, -0.053, 0.505], 0.032, steel, 0.019, 9)
  rod([d * 0.231, -0.053, 0.505], [d * 0.119, -0.24, 0.222], 0.011, silver, 0.011, 9)
  rod([d * 0.22, -0.074, 0.484], [d * 0.17, -0.158, 0.346], 0.018, dark, 0.017, 9)
  rod([0, 0.012, 0.559], [-d * 0.197, 0.018, 0.466], 0.034, dark, 0.019, 10)
  rod([-d * 0.197, 0.018, 0.466], [-d * 0.138, 0.034, 0.801], 0.033, steel, 0.029, 10)
  rod([-d * 0.139, 0.034, 0.798], [-d * 0.102, 0.036, 0.989], 0.019, silver, 0.019, 10)
  rod([-d * 0.102, 0.036, 0.989], [0, 0.029, 0.999], 0.025, dark, 0.027)
  for (const z of [0.91, 1.06, 1.173]) rod([0, -0.046, z], [0, 0.104, z], 0.026, steel, 0.026, 8)
  finish()
  return group
}

const systems = [
  { name: 'Forward rotor', x: 1.7, y: 4.37, d: 1, tilt: 6.25 },
  { name: 'Aft rotor', x: 13.56, y: 5.78, d: -1, tilt: 3.75 },
]
export function rotors(root: T.Group, k: Finish) {
  const skin = bladeSheet()
  for (const { name, x, y, d, tilt } of systems) {
    const fixed = new T.Group()
    fixed.name = name
    fixed.position.set(x, y, 0)
    fixed.rotation.z = rad * tilt
    const stack = kit(fixed, 'Fixed mast and swashplate')
    const { dark, steel, silver, seal } = k
    const ring = (y: number, h: number, r: number, m: T.Material, r2 = r) =>
      stack.rod([0, y, 0], [0, y + h, 0], r, m, r2, 32)
    ring(-0.57, 0.289, 0.264, dark, 0.212)
    ring(-0.39, 0.281, 0.107, silver)
    ring(-0.329, 0.046, 0.289, steel)
    ring(-0.284, 0.017, 0.278, seal)
    ring(-0.267, 0.037, 0.284, dark)
    ring(-0.248, 0.092, 0.166, steel, 0.127)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      stack.rod(
        [0.353 * cos(a), -0.556, 0.353 * sin(a)],
        [0.25 * cos(a), -0.304, 0.25 * sin(a)],
        0.019,
        silver,
        0.015,
        8,
      )
      stack.rod(
        [0.239 * cos(a), -0.233, 0.239 * sin(a)],
        [0.239 * cos(a), -0.201, 0.239 * sin(a)],
        0.023,
        steel,
        0.02,
        6,
      )
    }
    stack.finish()
    const disk = new T.Group()
    disk.name = name + ' rotating assembly'
    disk.rotation.y = rad * (-90 + 21 * d)
    const hub = kit(disk, 'Rotor head and oil reservoir')
    hub.rod([0, -0.161, 0], [0, 0.074, 0], 0.139, steel, 0.187, 24)
    hub.rod([0, 0.068, 0], [0, 0.117, 0], 0.179, dark, 0.161, 24)
    hub.rod([0, 0.113, 0], [0, 0.165, 0], 0.129, steel, 0.107, 24)
    hub.rod([0, 0.162, 0], [0, 0.188, 0], 0.047, silver, 0.046, 10)
    hub.finish()
    const blade = rotorBlade(k, skin, d)
    for (let i = 0; i < 3; i++) {
      const b = i === 0 ? blade : blade.clone()
      b.name = name + ' blade'
      b.rotation.y = (i * 2 * PI) / 3
      disk.add(b)
    }
    fixed.add(disk)
    root.add(fixed)
  }
}
// Both transmissions are locked in phase. TM 55-1520-209-10, ch. 5,
// normal 230 rpm. Each shutter sample is relative to the original pose.
export function rotorExposure(root: T.Group) {
  const moving = new Set<T.Mesh>()
  const disks = systems.map(({ name, d }) => {
    const disk = root.getObjectByName(name + ' rotating assembly')!
    disk.traverse((part) => {
      if (part instanceof T.Mesh) moving.add(part)
    })
    return { disk, omega: (d * 230 * PI) / 30, phase: disk.rotation.y }
  })
  function pose(seconds: number) {
    for (const { disk, omega, phase } of disks) {
      disk.rotation.y = phase + omega * seconds
      if (!seconds) disk.updateMatrixWorld(true)
    }
  }
  return { moving, pose }
}
