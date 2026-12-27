import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { sheet } from './paint'
import { wingSurface } from './p51'
import { rackStation, wing } from './p51Details'

// Pressed steel 75 US gal tank. The reported 74 3/8 in overall length
// includes the clinched flange. Intermediate sections are estimates.
const length = 74.375 * 0.0254 - 0.018
const profile = [
  [0, 0],
  [0.008, 0.052],
  [0.023, 0.085],
  [0.059, 0.133],
  [0.119, 0.185],
  [0.214, 0.228],
  [0.344, 0.264],
  [0.482, 0.28],
  [0.66, 0.286],
  [0.856, 0.278],
  [1.046, 0.256],
  [1.267, 0.22],
  [1.521, 0.156],
  [1.73, 0.083],
  [1.85, 0.024],
  [length, 0],
]
const { sin, cos, PI } = Math
const tau = PI * 2
const radius = (x: number) => section(profile, x)[0]
const [le, te] = section(wing, rackStation)
const nose = le - 0.196
const axis = -0.902
const lowerSkin = (x: number) =>
  wingSurface(Math.acos(1 - (2 * (x - le)) / (te - le)) / PI, rackStation, -1)[1]

function tankSkin(s: number) {
  const p = sheet(length, 1.8, 504, 1944 + s)
  p.rect('#bfc3c0', 0, 0, length, 1.8)
  p.metal.fillStyle = '#8270a8'
  p.metal.fillRect(0, 0, length, 1.8)
  for (const y of [0.45, 1.35]) {
    p.line('#363227aa', 0, y, length, y, 0.01)
    for (let i = 0; i < 50; i++) p.wear(p.random() * length, y + p.random() * 0.018 - 0.009, 0.55)
  }
  for (const x of [0.606, 0.966]) for (const y of [0.104, 1.696]) p.stain(x, y, 0.109, 0.052, '#4337225c')
  // Both tanks have their filler and data plates on the port shoulder.
  p.stain(0.316, 0.191, 0.124, 0.12, '#5e47283b')
  for (const [x, y, w, h, color] of [
    [0.154, 0.36, 0.314, 0.072, '#902d20'],
    [0.359, 0.287, 0.105, 0.055, '#292a27'],
  ] as const) {
    p.rect(color, x, y, w, h)
    p.metal.fillStyle = '#828917'
    p.metal.fillRect(x, y, w, h)
  }
  p.text('CAP’Y 75 U.S. GAL.    62.5 IMP. GAL.', 0.311, 0.389, 0.017, '#edead6', 0.69)
  p.text('SUITABLE FOR AROMATIC FUEL', 0.311, 0.42, 0.019, '#edead6', 0.71)
  p.text('AUXILIARY FUEL TANK', 0.412, 0.304, 0.008, '#d6d4c8', 0.69)
  for (let i = 0; i < 4; i++) p.rect('#bdbbb2', 0.367, 0.311 + i * 0.008, 0.085 - i * 0.005, 0.002)
  return p.finish(0.32)
}

// The homeward escort photograph shows empty racks. The optional pair
// represents the outward flight, using the existing hooks and sway braces.
export function addP51Tanks(root: T.Group) {
  const pair = new T.Group()
  pair.name = '75 US gal drop tanks'
  root.add(pair)
  const alloy = paint('#adb4b5', 0.38, 0.68)
  const wood = paint('#735c43', 0.74, 0.05)
  const rubber = paint('#232421', 0.76, 0.04)
  const red = paint('#932e23', 0.48, 0.28)
  alloy.name = 'Clinch flange and tank fittings'
  wood.name = 'Hardwood sway pads'
  rubber.name = 'Fuel hose'
  red.name = 'Filler cap'
  for (const s of [1, -1]) {
    const tank = new T.Group()
    tank.name = (s > 0 ? 'Port' : 'Starboard') + ' 75 US gal tank'
    tank.position.set(nose, axis, s * rackStation)
    pair.add(tank)
    workshop(tank).mesh(
      grid(
        80,
        48,
        (u, v) => {
          const x = (length * (1 - cos(PI * u))) / 2
          const r = radius(x)
          return [x, r * cos(tau * v), r * sin(tau * v), x / length, v]
        },
        true,
      ),
      tankSkin(s),
    ).name = 'Pressed tank shell'
    const fittings = new T.Group()
    const { mesh, rod, block, tube } = workshop(fittings)
    for (const j of [-1, 1]) {
      mesh(
        grid(
          80,
          8,
          (u, v) => {
            const x = (length * (1 - cos(PI * u))) / 2
            const lip = 0.009 * cos(tau * v)
            return [x - lip * cos(PI * u), 0.003 * sin(tau * v), j * (radius(x) + lip * sin(PI * u)), u, v]
          },
          j < 0,
        ),
        alloy,
      )
    }

    // Fig. 257, AN 01-60JE-2. The pads fill the gap between each pair
    // of adjustable feet and the changing curvature of the tank.
    for (const dx of [0.41, 0.77]) {
      const x = le + dx - nose
      const foot = lowerSkin(le + dx) - 0.11 - axis
      const r = radius(x)
      block([x, (foot + r) / 2, 0], [0.064, foot - r + 0.016, 0.026], alloy, 0.005)
      for (const j of [-1, 1]) {
        const y = Math.sqrt(r ** 2 - 0.098 ** 2)
        block([x, (foot + y) / 2, j * 0.098], [0.085, foot - y + 0.012, 0.042], wood, 0.005).rotation.x =
          j * Math.asin(0.098 / r)
      }
    }
    const cap = new T.Group()
    cap.position.set(0.31, radius(0.31) * cos(0.66), radius(0.31) * sin(0.66))
    cap.rotation.set(0.66, 0, 0.22)
    const lid = workshop(cap)
    lid.rod([0, -0.014, 0], [0, 0, 0], 0.071, red, 0.071, 36)
    lid.rod([0, 0, 0], [0, 0.002, 0], 0.067, alloy, 0.067, 36)
    lid.rod([0, 0.002, 0], [0, 0.005, 0], 0.046, red, 0.046, 32)
    lid.block([0, 0.008, 0], [0.086, 0.008, 0.015], red, 0.003)
    for (const part of [...cap.children]) fittings.attach(part)

    // On the D-15 the feed enters the wing ahead of the shackle. The
    // narrower pressure line bends around the pad to a separate union.
    for (const [x, r] of [
      [0.457, 0.016],
      [0.358, 0.009],
    ]) {
      const h = radius(x)
      rod([x, h - 0.012, 0], [x, h + 0.009, 0], r + 0.014, alloy)
      rod([x, h + 0.009, 0], [x, h + 0.029, 0], r + 0.004, alloy)
    }
    const top = lowerSkin(nose + 0.35) - axis
    tube(
      [
        [0.457, radius(0.457) + 0.022, 0],
        [0.447, 0.32, 0],
        [0.356, 0.354, 0],
        [0.35, top + 0.012, 0],
      ],
      0.016,
      rubber,
    )
    rod([0.35, top - 0.03, 0], [0.35, top - 0.02, 0], 0.019, alloy)
    const pressure: P[] = [
      [0.358, radius(0.358) + 0.025, 0],
      [0.366, 0.314, -s * 0.04],
      [0.444, 0.328, -s * 0.11],
      [0.64, 0.329, -s * 0.153],
      [0.741, 0.345, -s * 0.158],
      [0.763, lowerSkin(nose + 0.763) - axis + 0.011, -s * 0.16],
    ]
    tube(pressure, 0.009, alloy)
    assemble(tank, fittings, 1)
  }
}
