import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { skin } from './p38Shape'
import { gray, od } from './p38Paint'
import {
  aileron,
  boomJoint,
  chord,
  flap,
  height,
  lead,
  span,
  spar,
  tailCap,
  tailChord,
  tailHeight,
  tailHinge,
  tailLeading,
  tailMiddle,
  tailSpan,
  tailWidth,
  tipJoint,
} from './p38WingShape'
import { flyingSurface, tailplane } from './p38WingPaint'

const { cos, sin, PI } = Math
const angle = 2 * PI
const segments = (a: number, b: number, count: number) =>
  Array.from({ length: count }, (_, i) => a + ((b - a) * i) / count)
const fair = (t: number) => (1 - cos(PI * t)) / 2

export const wingUnderside = (x: number, z: number) => height(x, z, -1)

// Use both the 35% beam and the 70% hinge line as vertex rows. Ease the
// sample spacing at the nose and tips, and roll the aft edge of each
// fixed panel downward into the joint with the control surface.
const chordwise = [
  ...segments(0, 1, 39).map((t) => 0.35 * fair(t)),
  ...segments(0.35, 0.7, 20),
  0.7,
  ...segments(0.7, 1, 25).slice(1),
  1,
]
const stations = [
  ...segments(0, 1.3, 36),
  ...segments(1.3, boomJoint, 20),
  ...segments(boomJoint, aileron, 35),
  ...segments(aileron, 5.81, 22),
  ...segments(5.81, 6.21, 20),
  ...segments(6.21, tipJoint, 24),
  ...segments(0, 1, 23).map((t) => tipJoint + (span - tipJoint) * sin((PI * t) / 2)),
  span,
]

// Build each inboard row right up to the pod's actual curved wall. The
// nose of the fillet runs forward of the leading edge and its upper
// surface blends into the cockpit wall well under the sill.
function rootFillet(t: number, at: number, face: number): P {
  const width = (1 - at / 1.3) ** 2
  const factor = (1 - Math.min(1, at / 0.55)) ** 3
  let z = at
  let x = 0,
    y = 0
  for (let k = 0; k < 5; k++) {
    x = lead(z) + t * chord(z)
    y = height(x, z, face)
    const swelling = sin(PI * t) ** 0.6
    x -= 0.153 * factor * Math.exp(-18 * t)
    y += face * 0.103 * factor * swelling
    if (k < 4) z = at + width * Math.max(0, skin(x, y) - 0.02)
  }
  return [x, y, z]
}

// Raised lip and shallow channels at the Fowler flap and aileron seams.
// The pre-boost J-10 has no dive-recovery flaps.
function panelPoint(t: number, z: number, face: number): P {
  if (z < 1.3) return rootFillet(t, z, face)
  const x = lead(z) + t * chord(z)
  let y = height(x, z, face)
  if (z >= aileron && z <= tipJoint && t === 0.7) y -= face * 0.008
  if (z > 2.99 && z < aileron && face < 0) y += 0.008 * Math.max(0, 1 - Math.abs(x - flap(z)) / 0.03)
  return [x, y, z]
}

type Point = [number, number, number, number, number]
const uv = (x: number, y: number, z: number, s: number): Point => [x, y, s * z, (x - 2.8) / 3.3, z / 8]

// Leave an actual hole for the lamp. The curved insert uses the exact
// boundary vertices of the grid it replaces, including at the four corners.
const lampX = 4.309,
  lampZ = 6.01,
  lampR = 0.107
const lampBand = stations.indexOf(5.81)
const sparRow = chordwise.indexOf(0.35)

function mainPlane(s: number, face: number) {
  const rows = stations.length - 1
  const geo = grid(
    chordwise.length - 1,
    rows,
    (u, v) => {
      const [x, y, z] = panelPoint(
        chordwise[Math.round(u * (chordwise.length - 1))],
        stations[Math.round(v * rows)],
        face,
      )
      return uv(x, y, z, s)
    },
    s * face > 0,
  )
  if (s > 0 && face < 0) {
    const indices = geo.index!.array
    const kept: number[] = []
    for (let i = 0; i < indices.length; i += 6) {
      const n = indices[i]
      const row = Math.floor(n / (rows + 1)) - sparRow
      const band = (n % (rows + 1)) - lampBand
      if (row < 0 || row >= 20 || band < 0 || band >= 20) kept.push(...indices.subarray(i, i + 6))
    }
    geo.setIndex(kept)
  }
  return geo
}

function landingLight(root: T.Group, lower: T.Material) {
  const { mesh, oval } = workshop(root)
  const rim = paint('#999b91', 0.35, 0.72)
  const bright = paint('#d5d8d1', 0.16, 0.82)
  const seal = paint('#222623', 0.79)
  const glass = new T.MeshPhysicalMaterial({
    color: '#bfd5da',
    opacity: 0.23,
    transparent: true,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1,
    depthWrite: false,
    side: T.DoubleSide,
  })
  // From the beam to the hinge and back again around the removed panel.
  mesh(
    grid(80, 5, (u, v) => {
      const q = u * 4
      const i = Math.round(20 * Math.max(0, Math.min(1, q, 3 - q)))
      const j = Math.round(20 * Math.max(0, Math.min(1, q - 1, 4 - q)))
      const [x0, y0, z0] = panelPoint(chordwise[sparRow + i], stations[lampBand + j], -1)
      const a = angle * u - (3 * PI) / 4
      const x = x0 + (lampX + lampR * cos(a) - x0) * v
      const z = z0 + (lampZ + lampR * sin(a) - z0) * v
      const y = wingUnderside(x, z) + (y0 - wingUnderside(x0, z0)) * (1 - v) ** 3
      return uv(x, y, z, 1)
    }),
    lower,
  ).name = 'Landing light surround'
  function ring(inner: number, outer: number, base: number, lip: number, material: T.Material) {
    return mesh(
      grid(
        80,
        7,
        (u, v) => {
          const r = inner + (outer - inner) * v
          const x = lampX + r * cos(angle * u),
            z = lampZ + r * sin(angle * u)
          return [x, wingUnderside(x, z) + base + (lip - base) * v * v, z, u, v]
        },
        true,
      ),
      material,
    )
  }
  ring(lampR - 0.017, lampR + 0.006, -0.002, 0, rim)
  ring(0.083, 0.092, 0.008, -0.002, seal)
  ring(0, 0.085, 0.07, 0.007, bright).name = 'Landing light reflector'
  oval([lampX, wingUnderside(lampX, lampZ) + 0.038, lampZ], [0.017, 0.021, 0.017], rim)
  ring(0, 0.087, -0.003, 0.001, glass).name = 'Landing light cover'
}

function fittings(root: T.Group) {
  const { oval, rod } = workshop(root)
  const dull = paint(gray, 0.52, 0.37)
  const dark = paint('#1d2324', 0.54, 0.36)
  const plated = paint('#b5b3aa', 0.34, 0.74)
  // Heated pressure head, port side, inboard of the retracted light.
  const x = 4.347,
    z = 5.52,
    h = wingUnderside(x, z)
  oval([x, h, z], [0.117, 0.018, 0.039], dull)
  rod([x, h, z], [x + 0.024, h - 0.264, z + 0.022], 0.042, dull, 0.022).scale.z = 0.41
  rod([x + 0.024, h - 0.264, z + 0.022], [x - 0.046, h - 0.264, z + 0.022], 0.018, dull, 0.016)
  rod([x - 0.04, h - 0.264, z + 0.022], [x - 0.182, h - 0.264, z + 0.022], 0.013, plated, 0.008).name =
    'Pitot head'
  rod([x - 0.182, h - 0.264, z + 0.022], [x - 0.184, h - 0.264, z + 0.022], 0.005, dark)

  // Separate upper and lower teardrop position lamps on each tip cap.
  for (const s of [-1, 1]) {
    const nav = paint(s > 0 ? '#ab1917' : '#136d57', 0.13, 0.21)
    nav.emissive.copy(nav.color).multiplyScalar(0.3)
    const x = 4.194,
      z = 7.615
    for (const face of [-1, 1]) {
      const y = height(x, z, face)
      const base = oval([x + 0.009, y, s * z], [0.066, 0.012, 0.033], dark)
      const cover = oval([x, y + face * 0.008, s * z], [0.046, 0.019, 0.026], nav)
      cover.name = 'Wingtip position light'
      for (const part of [base, cover]) {
        part.rotation.x = -s * Math.atan((height(x, z + 0.01, face) - height(x, z - 0.01, face)) / 0.02)
        part.rotation.z = Math.atan((height(x + 0.01, z, face) - height(x - 0.01, z, face)) / 0.02)
      }
    }
  }
}

// The pair moves with the elevator. Scale the plan views against its
// 45-inch combined chord with the stabilizer. The arm height is estimated
// from photographs. The trim pushrod runs inside the hinge gap.
function elevatorBalances(root: T.Group) {
  const parts = new T.Group()
  const { mesh, block, rod } = workshop(parts)
  const hardware = paint('#77796e', 0.49, 0.53)
  hardware.name = 'Elevator balance fasteners'
  const foot = tailHinge + 0.089
  const weight = tailHinge - 0.1524
  const axis = tailHeight(0, 0, 1)
  for (const face of [1, -1]) {
    const finish = paint(face > 0 ? od : gray, 0.56, 0.23)
    finish.name = face > 0 ? 'Upper elevator mass balance' : 'Lower elevator mass balance'
    const skin = (x: number) => tailHeight((x - tailLeading) / tailChord, 0, face)
    // The saddle follows the slope of the elevator, clear of the hinge.
    const base = skin(foot)
    const slope = (skin(foot + 0.08) - skin(foot - 0.08)) / 0.16
    block([foot, base, 0], [0.166, 0.012, 0.14], finish, 0.005).rotation.z = Math.atan(slope)
    for (const dx of [-0.064, 0.064]) {
      const x = foot + dx
      const y = base + slope * dx
      for (const z of [-0.052, 0.052]) {
        rod([x, y + face * 0.005, z], [x, y + face * 0.0075, z], 0.007, hardware, 0.005, 10)
      }
    }

    // Forward-raked, streamlined arm with a flared root and a narrow
    // trailing edge. Its outer end seats inside the weight.
    const height = axis + face * 0.33
    mesh(
      grid(
        14,
        20,
        (u, v) => {
          const c = cos(angle * v)
          const flare = (1 - u) ** 14
          const x = foot + (weight - foot) * u - (0.055 - 0.011 * u + 0.012 * flare) * c
          const y = base + (height - base) * u
          const z = (0.018 - 0.005 * u + 0.016 * flare) * sin(angle * v) * (1 + 0.29 * c)
          return [x, y, z, u, v]
        },
        face > 0,
      ),
      finish,
    )
    // Rounded nose, maximum girth ahead of the arm, tapering aft.
    mesh(
      grid(
        30,
        20,
        (u, v) => {
          const x = weight - 0.2032 * cos(PI * u)
          const r = 0.033 * sin(PI * u) * (1 + 0.3 * cos(PI * u))
          return [x, height + r * cos(angle * v), r * sin(angle * v), u, v]
        },
        true,
      ),
      finish,
    )
  }
  assemble(root, parts, 1)
}

function stabilizer(root: T.Group) {
  const { mesh } = workshop(root)
  const spanwise = [
    ...segments(0, tailCap, 66),
    ...segments(0, 1, 24).map((v) => tailCap + (tailSpan - tailCap) * sin((PI * v) / 2)),
    tailSpan,
  ]
  for (const face of [1, -1]) {
    const finish = tailplane(face > 0)
    for (const s of [-1, 1]) {
      mesh(
        grid(
          72,
          spanwise.length - 1,
          (u, v) => {
            const z = spanwise[Math.round(v * (spanwise.length - 1))]
            const t = fair(u)
            const x = tailMiddle + (t - 0.5) * tailWidth(z)
            let y = tailHeight(t, z, face)
            if (z < 2.34) y -= face * 0.006 * Math.max(0, 1 - Math.abs(x - tailHinge) / 0.022)
            return [x, y, s * z, (x - tailLeading) / tailChord, (tailSpan + s * z) / (2 * tailSpan)]
          },
          face * s > 0,
        ),
        finish,
      ).name = 'Horizontal stabilizer and elevator'
    }
  }
  elevatorBalances(root)
}

export function wings(root: T.Group) {
  const { mesh } = workshop(root)
  for (const s of [1, -1])
    for (const face of [1, -1]) {
      const finish = flyingSurface(s, face > 0)
      mesh(mainPlane(s, face), finish).name = 'Lightning wing'
      if (s > 0 && face < 0) landingLight(root, finish)
    }
  fittings(root)
  stabilizer(root)
}
