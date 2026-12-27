import * as T from 'three'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { sheet } from './paint'
import { booms } from './p38Booms'
import { od, yellow } from './p38Paint'
import { pod } from './p38Pod'
import { wings } from './p38Wings'
import { tanks } from './p38Tanks'

// Lockheed stations are in inches aft of the gondola nose. Propeller
// planes at station 61.875 on the two 96 in boom lines, 11 ft 6 in discs.
export const lightningProp = { x: 61.875 * 0.0254, radius: 69 * 0.0254, blades: 3, yellowTips: true }
export const shaftZ = 96 * 0.0254
const turn = Math.PI * 2
const { sin, cos } = Math
// The station drawing shows a long ogive and a small radius at the tip.
// The cap joint sits about two inches ahead of the blade-root openings.
const tip = 1.046,
  spinnerLength = 1.763 - tip,
  socket = 0.084
const cone = [
  [tip, 0],
  [1.047, 0.008],
  [1.051, 0.018],
  [1.064, 0.032],
  [1.097, 0.058],
  [1.16, 0.1],
  [1.244, 0.15],
  [1.347, 0.204],
  [1.457, 0.253],
  [1.572, 0.295],
  [1.689, 0.329],
  [1.763, 0.346],
]
// Radial station, half chord, half thickness, tangential offset.
// Black Curtiss Electric blades in handed sets, broad at mid-span.
const airfoil = [
  [0.29, 0.055, 0.054, 0],
  [0.345, 0.061, 0.05, 0],
  [0.415, 0.075, 0.045, 0.002],
  [0.56, 0.106, 0.034, 0.011],
  [0.781, 0.136, 0.026, 0.027],
  [1.025, 0.143, 0.021, 0.027],
  [1.23, 0.131, 0.016, 0.013],
  [1.46, 0.11, 0.013, -0.009],
  [1.63, 0.092, 0.01, -0.02],
  [1.717, 0.068, 0.007, -0.021],
  [1.746, 0.038, 0.004, -0.02],
  [lightningProp.radius, 0.002, 0.001, -0.017],
]

function bladeEnamel() {
  const span = lightningProp.radius - 0.29
  const p = sheet(span, 0.72, 830, 3871)
  p.rect('#1b1b1a', 0, 0, span, 0.72)
  p.rect(yellow, span - 0.1016, 0, 0.1016, 0.72)
  // Small maker's transfer and stencil, kept to the forward face.
  const c = p.c
  c.save()
  c.translate(0.31, 0.54)
  c.rotate(-Math.PI / 2)
  p.disk('#d0a252', 0, 0, 0.031)
  p.disk('#782e21', 0, 0, 0.026)
  p.disk('#242331', 0, 0, 0.018)
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      p.line('#dfba72', s * 0.017, -0.008 + 0.007 * i, s * (0.064 - 0.009 * i), -0.013 + 0.007 * i, 0.004)
  p.text('CURTISS', 0, 0.004, 0.012, '#fde7aa')
  p.text('ELECTRIC', 0, 0.044, 0.008, '#d7c784')
  for (let i = 0; i < 3; i++)
    p.line('#bcaa77', -0.018, 0.07 + i * 0.008, 0.018 - i * 0.004, 0.07 + i * 0.008, 0.003)
  c.restore()
  // Rain and grit polish the leading edges more towards the tips.
  for (let i = 0; i < 125; i++) {
    const u = p.random() ** 0.52
    p.wear(span * u, p.random() < 0.5 ? 0.002 : 0.714, 0.22 + 0.8 * u)
  }
  const m = p.finish(0.27)
  m.clearcoat = 0.08
  m.roughness = 1
  return m
}

function spinnerEnamel(s: number) {
  const p = sheet(spinnerLength, 2.1, 540, 435 + s)
  p.rect(od, 0, 0, spinnerLength, 2.1)
  const joint = lightningProp.x - socket - 2 * 0.0254 - tip
  p.line('#141610c4', joint, 0, joint, 2.1, 0.0035)
  p.line('#d5c9a675', joint + 0.003, 0, joint + 0.003, 2.1, 0.002)
  p.rivets(joint - 0.014, 0, joint - 0.014, 2.1, 2.1 / 12, 0.006)
  p.rivets(spinnerLength - 0.019, 0, spinnerLength - 0.019, 2.1, 2.1 / 18, 0.0045)
  for (let i = 0; i < 140; i++) {
    const y = p.random() * 2.1
    p.stain(p.random() * 0.71, y, 0.05, 0.18, '#211b1113')
    p.wear(0.69 * p.random() ** 2, y, 0.34)
  }
  return p.finish(0.36)
}

export function propellers(root: T.Group) {
  const enamel = bladeEnamel()
  const rubber = paint('#151617', 0.79, 0.16)
  const steel = paint('#5d6162', 0.38, 0.67)
  for (const s of [1, -1]) {
    const shaft = new T.Group()
    shaft.name = s === 1 ? 'Port Curtiss Electric' : 'Starboard Curtiss Electric'
    shaft.position.z = s * shaftZ
    // Keep the paired discs slightly out of phase.
    shaft.rotation.x = s === 1 ? 0 : 0.39
    root.add(shaft)
    const w = workshop(shaft)
    w.mesh(
      grid(
        44,
        spinnerSides,
        (u, v) => {
          // Concentrate the first rings on the rolled nose, keeping
          // the paint and the cap joint in linear station coordinates.
          const x = tip + u * u * spinnerLength
          const [r] = section(cone, x)
          return [x, r * cos(turn * v), r * sin(turn * v), u * u, v]
        },
        true,
      ),
      spinnerEnamel(s),
    ).name = 'Spinner'
    w.rod([1.76, 0, 0], [1.776, 0, 0], 0.345, rubber, 0.347, spinnerSides)
    const blades = new T.Group()
    blades.name = 'Propeller'
    blades.userData.counterRotating = s < 0
    shaft.add(blades)
    const { mesh, rod } = workshop(blades)
    for (let i = 0; i < 3; i++) {
      const angle = (turn * i) / 3 + 0.485
      const at = (x: number, r: number, d = 0): P => [
        x,
        r * cos(angle) - d * sin(angle),
        s * (r * sin(angle) + d * cos(angle)),
      ]
      const x = lightningProp.x
      rod(at(x, 0.25), at(x, 0.329), socket, rubber, 0.072, 28)
      rod(at(x, 0.329), at(x, 0.358), 0.068, steel, 0.067, 28)
      mesh(
        grid(
          48,
          28,
          (u, v) => {
            const r = 0.29 + u * (lightningProp.radius - 0.29)
            const [width, h, offset] = section(airfoil, r)
            const pitch = Math.atan(0.705 / r)
            const q = cos(turn * v),
              n = h * sin(turn * v) * (1 + 0.24 * q)
            // The leading edge advances towards -X. Both blades at twelve
            // o'clock move away from the pilot, mirrored about the centreline.
            return [
              ...at(
                x - width * q * sin(pitch) + n * cos(pitch),
                r,
                offset + width * q * cos(pitch) + n * sin(pitch),
              ),
              u,
              v,
            ]
          },
          s > 0,
        ),
        enamel,
      ).name = 'Propeller blade'
    }
  }
}

function aerials(root: T.Group) {
  const { rod, tube } = workshop(root)
  const wire = paint('#373b38', 0.52, 0.46)
  const ceramic = paint('#aa9880', 0.38, 0.13)
  const anchor: P = [4.45, 0.895, 0]
  for (const s of [1, -1]) {
    const end: P = [10.56, 1.793, s * shaftZ]
    const path = (t: number): P => [
      anchor[0] + t * (end[0] - anchor[0]),
      anchor[1] + t * (end[1] - anchor[1]) - 0.042 * t * (1 - t),
      t * end[2],
    ]
    tube([anchor, path(0.33), path(0.66), end], 0.0018, wire).name = 'Fin aerial'
    rod(path(0.959), path(0.974), 0.009, ceramic, 0.008)
    for (const t of [0.959, 0.966, 0.973, 0.99]) rod(path(t), path(t + 0.0016), 0.011, wire)
  }
}

export function buildP38() {
  const root = new T.Group()
  root.name = 'Lockheed P-38J-10-LO Lightning • Jeanne'
  root.position.x = -5.765
  pod(root)
  wings(root)
  booms(root)
  propellers(root)
  tanks(root)
  aerials(root)
  return root
}
