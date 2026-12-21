import * as T from 'three'
import { canopyFrames } from './canopy'
import { flightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { crewStation, instruments } from './instruments'
import { sheet } from './paint'
import { seam } from './mig21Paint'
import { runback } from './weathering'

const tau = Math.PI * 2
const sides = [-1, 1]
const signed = (a: number, exponent: number) => Math.sign(a) * Math.abs(a) ** exponent

// MiG-21PF hull in metres from the tip of the intake cone, measured from the
// factory three-view and checked against the wartime side photograph. Each
// section is a rounded body plus a dorsal hump. Through the cockpit the body
// crown is solved so the hump starts exactly on the canopy sill, and the
// hump itself is the glazing. Aft of the hood it becomes the spine fairing.
// x, body crown, keel, half breadth, corner exponent, hump top, hump half
// width, hump exponent.
export const fuselage = [
  [1.03, 0.445, -0.445, 0.445, 1, 0.445, 0.12, 1],
  [1.3, 0.47, -0.46, 0.449, 1, 0.47, 0.12, 1],
  [1.8, 0.53, -0.51, 0.487, 1, 0.53, 0.125, 1],
  [2.3, 0.58, -0.535, 0.512, 0.96, 0.58, 0.13, 0.6],
  [2.8, 0.635, -0.55, 0.524, 0.92, 0.635, 0.138, 0.3],
  [2.93, 0.67, -0.553, 0.527, 0.9, 0.668, 0.14, 0.25],
  [3, 0.678, -0.555, 0.529, 0.9, 0.71, 0.165, 0.25],
  [3.19, 0.698, -0.558, 0.534, 0.88, 0.81, 0.22, 0.25],
  [3.38, 0.735, -0.561, 0.539, 0.86, 0.91, 0.296, 0.26],
  [3.57, 0.778, -0.565, 0.544, 0.85, 1.01, 0.354, 0.3],
  [3.75, 0.818, -0.57, 0.548, 0.85, 1.06, 0.385, 0.36],
  [3.94, 0.847, -0.57, 0.551, 0.85, 1.08, 0.402, 0.38],
  [4.13, 0.866, -0.57, 0.554, 0.85, 1.09, 0.41, 0.38],
  [4.3, 0.867, -0.57, 0.556, 0.85, 1.1, 0.405, 0.38],
  [4.45, 0.856, -0.57, 0.563, 0.85, 1.1, 0.395, 0.38],
  [4.6, 0.849, -0.57, 0.572, 0.86, 1.1, 0.385, 0.38],
  [4.75, 0.8, -0.57, 0.578, 0.9, 1.1, 0.42, 0.6],
  [5, 0.73, -0.57, 0.592, 0.95, 1.1, 0.47, 0.95],
  [5.5, 0.665, -0.57, 0.615, 1, 1.1, 0.5, 1.3],
  [6, 0.645, -0.57, 0.626, 1, 1.09, 0.48, 1.4],
  [6.37, 0.645, -0.57, 0.63, 1, 1.07, 0.47, 1.4],
  [6.75, 0.648, -0.57, 0.63, 1, 1.03, 0.455, 1.4],
  [7.12, 0.652, -0.57, 0.63, 1, 0.98, 0.445, 1.4],
  [7.6, 0.656, -0.57, 0.63, 1, 0.94, 0.44, 1.4],
  [9.4, 0.66, -0.57, 0.63, 1, 0.94, 0.44, 1.4],
  [9.8, 0.655, -0.565, 0.615, 1, 0.96, 0.36, 1.4],
  [10.2, 0.64, -0.56, 0.585, 1, 0.92, 0.29, 1.4],
  [10.8, 0.61, -0.55, 0.556, 1, 0.82, 0.21, 1.4],
  [11.5, 0.585, -0.535, 0.54, 1, 0.68, 0.15, 1.4],
  [12.17, 0.55, -0.52, 0.526, 1, 0.585, 0.12, 1.4],
  [12.54, 0.49, -0.51, 0.5, 1, 0.51, 0.1, 1.4],
  [12.8, 0.46, -0.48, 0.475, 1, 0.47, 0.1, 1.4],
  [13.02, 0.44, -0.43, 0.45, 1, 0.44, 0.1, 1.4],
]
export const sill = [2.93, 4.6]

// Height of the upper skin, including the hump, at a distance from the centreline.
export function surface(x: number, z: number) {
  const [crown, keel, width, k, top, hump, p] = section(fuselage, x)
  const r = Math.min(1, Math.abs(z / width))
  const body = (crown + keel) / 2 + ((crown - keel) / 2) * (1 - r ** (2 / k)) ** (k / 2)
  const q = Math.min(1, Math.abs(z / hump))
  return body + Math.max(0, top - crown) * (1 - q * q) ** p
}

// One side of the hull from the centreline (v = 0) to the keel (v = 1).
// Through the cockpit the skin starts at the sill under the glazing.
export function hull(x: number, v: number, s: number, open = false): P {
  const [crown, keel, width, k, , hump] = section(fuselage, x)
  const cap = open ? 0 : 0.3
  if (v < cap) {
    const z = hump * Math.sin(((v / cap) * Math.PI) / 2)
    return [x, surface(x, z), s * z]
  }
  const start = Math.asin(Math.min(1, (hump / width) ** (1 / k)))
  const a = start + ((v - cap) / (1 - cap)) * (Math.PI - start)
  return [
    x,
    (crown + keel) / 2 + ((crown - keel) / 2) * signed(Math.cos(a), k),
    s * width * signed(Math.sin(a), k),
  ]
}

// Glazing from starboard (v = 0) over the top to port (v = 1).
export function pane(x: number, v: number): P {
  const hump = section(fuselage, x)[5]
  const z = hump * Math.sin((v - 0.5) * Math.PI)
  return [x, surface(x, z), z]
}

// Forward-hinged one-piece hood with the armoured windscreen, sill tub,
// coaming and the single pilot on his ejection seat.
export function cockpit(parent: T.Group) {
  const { mesh, tube, rod, block } = workshop(parent)
  const dark = paint('#232928', 0.62),
    rubber = paint('#1a1918', 0.8, 0.04)
  const silver = paint('#a4a6a0', 0.3, 0.75),
    red = paint('#9c2a22', 0.5, 0.2)
  const interior = paint('#44504c', 0.7, 0.18)
  const glass = new T.MeshPhysicalMaterial({
    color: 0x9fb0ae,
    roughness: 0.08,
    transparent: true,
    opacity: 0.2,
  })
  const [front, back] = sill
  const hood = mesh(
    grid(96, 44, (u, v) => [...pane(front + (back - front) * u, v), u, v], true),
    glass,
  )
  hood.name = 'Perspex hood'
  const kit = flightKit('vpaf')
  canopyFrames(parent, kit, pane, (bar) => {
    bar((u) => [front + 0.012, u], 0.022, '#3a3f3d')
    bar((u) => [3.58 + 0.03 * Math.sin(Math.PI * u), u], 0.034)
    bar((u) => [4.575 - 0.025 * Math.sin(Math.PI * u), u], 0.042)
    for (const s of sides) {
      bar((u) => [front + (back - front) * u, (s + 1) / 2], 0.036)
      // Frames of the flat armoured pane between the curved quarter lights.
      bar((u) => [front + 0.012 + 0.57 * u, 0.5 + s * (0.25 + 0.06 * u)], 0.016, '#3a3f3d')
    }
  })
  // Outer sill rails and the hinge fairings at the front of the hood.
  for (const s of sides) {
    const rail = Array.from({ length: 34 }, (_, i) => pane(3.58 + (1.02 * i) / 33, (s + 1) / 2))
    tube(
      rail.map(([x, y, z]) => [x, y - 0.018, z + s * 0.03] as P),
      0.008,
      silver,
    )
    const [x, y, z] = pane(3.6, (s + 1) / 2)
    rod([x - 0.06, y - 0.01, z + s * 0.02], [x + 0.08, y + 0.01, z + s * 0.02], 0.018, silver)
  }
  // Dark tub walls inside the sill, the floor and the rear bulkhead.
  for (const s of sides) {
    mesh(
      grid(40, 6, (u, v) => {
        const x = front + 0.04 + (back - front - 0.06) * u
        const [, y, z] = pane(x, (s + 1) / 2)
        return [x, y - 0.01 - v * (y - 0.3), z - s * 0.012, u, v]
      }),
      interior,
    )
  }
  mesh(
    grid(30, 6, (u, v) => {
      const x = 3.3 + (back - 3.3) * u
      const [, , z] = pane(x, 0)
      return [x, 0.3, (2 * v - 1) * (Math.abs(z) - 0.012), u, v]
    }),
    dark,
  )
  mesh(
    grid(1, 40, (u, v) => {
      const [, y, z] = pane(back - 0.03, v)
      return [back - 0.03, 0.3 + u * (y - 0.31), z * (1 - 0.03 * u), u, v]
    }),
    dark,
  )
  // Coaming deck under the windscreen rising to the instrument shroud.
  mesh(
    grid(30, 18, (u, v) => {
      const x = front + 0.02 + (3.66 - front - 0.02) * u
      const [, , edge] = pane(x, 0)
      const z = (2 * v - 1) * (Math.abs(edge) - 0.014)
      const rise = 0.66 + 0.105 * Math.sin((u * Math.PI) / 2)
      return [x, Math.min(rise, surface(x, z) - 0.014), z, u, v]
    }),
    dark,
  )
  const seat = new T.Group()
  seat.name = 'Cockpit'
  seat.position.set(4.25, 0.8, 0)
  parent.add(seat)
  const w = workshop(seat)
  const crew = crewStation(seat, kit)
  crew.position.y = -0.45
  // Centre stick and the throttle quadrant on the port console.
  for (const [x, h, z] of [
    [-0.287, 0.173, -0.02],
    [-0.27, 0.17, 0.205],
  ]) {
    const centre = h + crew.position.y
    w.rod([x - 0.032, centre - 0.131, z], [x, centre, z], 0.014, dark)
    w.rod([x, centre - 0.041, z], [x, centre + 0.052, z], 0.017, rubber)
    w.rod([x, centre + 0.052, z], [x, centre + 0.057, z], 0.008, red)
  }
  instruments(seat, kit, [-0.354, -0.216, 0])
  block([back - 0.06, 0.62, 0], [0.05, 0.4, 0.3], dark)
}

// Small stencils in Russian, red-banded fuzes and joints of the alloy body.
function missilePaint() {
  const p = sheet(2.84, 0.4, 360, 1301)
  p.rect('#c3c5c0', 0, 0, 2.84, 0.4)
  p.metal.fillStyle = '#8250b0'
  p.metal.fillRect(0, 0, 2.84, 0.4)
  for (const x of [0.2, 0.62, 1.34, 2.05, 2.62]) seam(p, x, 0, x, 0.4, 0.005)
  p.rect('#a12d23', 0.55, 0, 0.03, 0.4)
  p.text('Р-3С', 1.1, 0.1, 0.035, '#202321')
  p.text('БОЕВАЯ', 1.1, 0.3, 0.03, '#202321')
  return p.finish(0.3)
}
function tankPaint() {
  const p = sheet(4.47, 1.51, 230, 490)
  p.rect('#b9bcb8', 0, 0, 4.47, 1.51)
  p.metal.fillStyle = '#8254c0'
  p.metal.fillRect(0, 0, 4.47, 1.51)
  for (const x of [0.42, 1.18, 2.24, 3.3, 3.96]) {
    seam(p, x, 0, x, 1.51, 0.006)
    p.stain(x, 0.75, 0.06, 0.7, '#2a1f1430')
  }
  seam(p, 0, 0.755, 4.47, 0.755, 0.007)
  p.text('ПТБ-490', 2.3, 0.5, 0.07, '#a5302a')
  p.text('ТОПЛИВО', 1.6, 0.36, 0.04, '#22252399')
  runback(p, 1.4, 0.72, 1.3, 0.08)
  return p.finish(0.3)
}

// R-3S missiles on APU-13 rails, and the PTB-490 tank on the centreline pylon.
export function externalStores(parent: T.Group) {
  const { mesh, rod, block } = workshop(parent)
  const casing = missilePaint(),
    tank = tankPaint()
  const rack = paint('#9da09b', 0.38, 0.7),
    dark = paint('#2a2e2c', 0.6, 0.2)
  const seeker = new T.MeshPhysicalMaterial({
    color: '#3d4a4c',
    roughness: 0.05,
    metalness: 0.3,
    clearcoat: 1,
  })
  const fin = paint('#b5b8b2', 0.42, 0.6)
  const body = [
    [0, 0.002],
    [0.018, 0.035],
    [0.06, 0.0635],
    [0.4, 0.0635],
    [2.76, 0.0635],
    [2.84, 0.05],
  ]
  for (const s of sides) {
    const z = s * 1.78
    // Swept pylon rooted inside the wing and the launch rail beneath it.
    mesh(
      grid(
        20,
        16,
        (u, v) => {
          const depth = 0.18 * (1 - 0.15 * u)
          const x = 7.55 + 1.85 * u + 0.18 * (1 - Math.cos(tau * v)) * (1 - u)
          return [
            x,
            -0.05 - depth * (0.5 - 0.5 * Math.cos(tau * v)),
            z + 0.04 * Math.sin(tau * v) * Math.sin(Math.PI * u) ** 0.4,
            u,
            v,
          ]
        },
        true,
      ),
      rack,
    )
    block([8.45, -0.255, z], [1.9, 0.06, 0.075], rack, 0.01)
    rod([7.5, -0.284, z], [9.4, -0.284, z], 0.01, dark)
    const missile = new T.Group()
    missile.name = 'R-3S missile'
    missile.position.set(6.82, -0.36, z)
    parent.add(missile)
    const m = workshop(missile)
    m.mesh(
      grid(
        46,
        24,
        (u, v) => {
          const x = u * 2.84,
            r = section(body, x)[0]
          return [x, r * Math.cos(tau * v), r * Math.sin(tau * v), u, v]
        },
        true,
      ),
      casing,
    )
    const dome = m.mesh(new T.SphereGeometry(0.06, 24, 12, 0, tau, 0, Math.PI / 2), seeker, [0.06, 0, 0])
    dome.rotation.z = Math.PI / 2
    m.rod([2.84, 0, 0], [2.87, 0, 0], 0.04, dark, 0.036)
    for (let i = 0; i < 4; i++) {
      const angle = Math.PI / 4 + (i * Math.PI) / 2
      // Canards forward and the cropped delta wings carrying rollerons aft.
      for (const [x0, root, tip, chord, span] of [
        [0.34, 0.16, 0.06, 0.08, 0.17],
        [2.28, 0.5, 0.13, 0.12, 0.265],
      ]) {
        const f = m.mesh(
          grid(2, 2, (u, v) => {
            const lead = x0 + v * (root - tip) * 0.9
            const length = root + v * (tip - root)
            return [lead + u * length, 0.06 + v * (span - 0.06), 0, u, v]
          }),
          fin,
        )
        f.rotation.x = angle
        if (chord > 0.1) {
          // Rolleron wheel set into the trailing corner of each wing tip.
          const wheel = m.mesh(new T.CylinderGeometry(0.04, 0.04, 0.012, 18), dark)
          wheel.position.set(
            x0 + (root - tip) * 0.9 + tip * 0.55,
            span * Math.cos(angle),
            span * Math.sin(angle),
          )
          wheel.rotation.x = angle + Math.PI / 2
        }
      }
    }
  }
  // Centreline pylon, its keel 0.67 m below the datum.
  mesh(
    grid(
      20,
      16,
      (u, v) => {
        const x = 6.25 + 1.6 * u + 0.15 * (1 - Math.cos(tau * v)) * (1 - u)
        return [
          x,
          -0.5 - 0.17 * (0.5 - 0.5 * Math.cos(tau * v)),
          0.045 * Math.sin(tau * v) * Math.sin(Math.PI * u) ** 0.4,
          u,
          v,
        ]
      },
      true,
    ),
    rack,
  )
  const profile = [
    [0, 0.012],
    [0.2, 0.105],
    [0.8, 0.212],
    [1.6, 0.24],
    [2.8, 0.24],
    [3.7, 0.19],
    [4.3, 0.08],
    [4.47, 0.02],
  ]
  // The lug strap at the widest section meets the pylon keel.
  const store = new T.Group()
  store.name = 'PTB-490'
  store.position.set(7.2, -0.905, 0)
  parent.add(store)
  const d = workshop(store)
  d.mesh(
    grid(
      64,
      40,
      (u, v) => {
        const x = u * 4.47,
          r = section(profile, x)[0]
        return [x - 2.2, r * Math.cos(tau * v), r * Math.sin(tau * v), u, 1 - Math.abs(2 * v - 1)]
      },
      true,
    ),
    tank,
  )
  for (const angle of [Math.PI, Math.PI / 3, -Math.PI / 3]) {
    const f = d.mesh(
      grid(2, 2, (u, v) => [1.55 + u * (0.42 - 0.2 * v) + 0.22 * v, 0.17 + v * 0.2, 0, u, v]),
      fin,
    )
    f.rotation.x = angle
  }
  d.rod([-0.6, 0.24, 0], [0.6, 0.24, 0], 0.012, dark)
}
