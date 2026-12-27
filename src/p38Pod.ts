import * as T from 'three'
import { grid, paint, section, workshop } from './geometry'
import { assemble } from './flightKit'
import { cockpit } from './p38Details'
import { podPaint } from './p38PodPaint'
import { gray } from './p38Paint'
import { bow, hinge, hull, podSections, quarterX, skin, windshieldX } from './p38Shape'

const tau = Math.PI * 2
const keel = (x: number) => section(podSections, x)[1]

// Sample the skin at a given lateral offset, so the fairing around each
// gun follows the rapidly changing curvature at the front of the pod.
function noseX(y: number, z: number) {
  let a = 0.063,
    b = 1.09
  for (let i = 0; i < 18; i++) {
    const x = (a + b) / 2
    const [top, bottom] = section(podSections, x)
    if (y < top && y > bottom && skin(x, y) > Math.abs(z)) b = x
    else a = x
  }
  return b
}

function nose(parent: T.Group) {
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const rim = paint('#51513e', 0.52, 0.34),
    steel = paint('#383934', 0.44, 0.58),
    dark = paint('#141514', 0.8, 0.08)
  const bright = paint('#969281', 0.38, 0.67)
  rim.name = 'Gun port fairings'
  steel.name = 'Gun jackets'
  dark.name = 'Gun recesses'
  bright.name = 'Blast tube rims'

  // The upper pair of .50s sit nearer the centre than the outer guns.
  // Stagger the four jackets and tuck the cannon in close to the nose.
  for (const [z, y, x, r] of [
    [0.217, 0.034, 0.305, 0.022],
    [0.093, 0.125, 0.116, 0.022],
    [-0.093, 0.125, 0, 0.022],
    [-0.217, 0.034, 0.31, 0.022],
    [0, -0.041, 0.182, 0.033],
  ]) {
    const base = noseX(y, z)
    const port = (a: number, b: number, m: T.Material) => {
      mesh(
        grid(32, 5, (u, v) => {
          const d = a + (b - a) * v
          const h = y + d * Math.cos(tau * u)
          const side = z + d * Math.sin(tau * u)
          return [noseX(h, side) - 0.003 - 0.003 * Math.sin(v * Math.PI), h, side, u, v]
        }),
        m,
      )
    }
    port(0.001, 0.043, dark)
    port(0.043, 0.061, rim)
    rod([base + 0.083, y, z], [x, y, z], r, steel, r, 24)
    rod([x + 0.01, y, z], [x, y, z], r + 0.002, bright, r + 0.002, 24)
    rod([x, y, z], [x - 0.002, y, z], r * 0.72, dark, r * 0.72, 24)
    if (z !== 0) {
      // A few staggered rows of jacket perforations, batched into one mesh.
      for (let j = 0; j < 6; j++) {
        const angle = (tau * j) / 6
        const dy = Math.cos(angle),
          dz = Math.sin(angle)
        for (let l = x + 0.034 + (j % 2) * 0.018; l < base - 0.038; l += 0.038)
          rod(
            [l, y + dy * 0.019, z + dz * 0.019],
            [l, y + dy * 0.0226, z + dz * 0.0226],
            0.0058,
            dark,
            0.0058,
            8,
          )
      }
    }
  }
  const lensX = noseX(-0.356, 0)
  rod([lensX + 0.025, -0.356, 0], [lensX - 0.008, -0.356, 0], 0.033, rim, 0.03)
  rod([lensX - 0.008, -0.356, 0], [lensX - 0.011, -0.356, 0], 0.025, dark)
  assemble(parent, parts, 1)
  workshop(parent).oval(
    [lensX - 0.011, -0.356, 0],
    [0.005, 0.017, 0.017],
    paint('#223439', 0.13, 0.37),
  ).name = 'Gun camera lens'
}

// The red, green and amber recognition lenses are recessed into one
// shallow panel on the underside of the aft central nacelle.
function underside(parent: T.Group) {
  const { mesh, rod, oval } = workshop(parent)
  const alloy = paint('#858889', 0.38, 0.56),
    rubber = paint('#252523', 0.69, 0.2)
  const lens = new T.MeshPhysicalMaterial({
    color: '#d9ecef',
    roughness: 0.08,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  })
  for (const [i, [name, color]] of [
    ['red', '#b8241c'],
    ['green', '#236e42'],
    ['amber', '#d4901e'],
  ].entries()) {
    const at = 4.79 + i * 0.294
    const ring = (r1: number, r2: number, depth: number, bulge: number) =>
      grid(
        32,
        4,
        (u, v) => {
          const r = r1 + (r2 - r1) * v
          const x = at + r * Math.cos(tau * u),
            z = r * Math.sin(tau * u)
          const [, bottom, w, , waist, , k] = section(podSections, x)
          const y = waist - (waist - bottom) * Math.pow(1 - Math.pow(Math.abs(z) / w, 2 / k), k / 2)
          return [x, y - depth - bulge * (1 - v * v), z, u, v]
        },
        true,
      )
    mesh(ring(0.05, 0.074, 0.002, 0.003), alloy)
    mesh(ring(0.045, 0.054, 0.004, 0), rubber)
    mesh(ring(0, 0.046, 0.005, 0), paint(color, 0.17, 0.14)).name = 'Recognition light ' + name
    mesh(ring(0, 0.047, 0.0054, 0.005), lens)
  }
  // Slim forward aerial with a swept, airfoil-section blade.
  const x = 1.103,
    y = keel(x)
  oval([x, y + 0.005, 0], [0.078, 0.024, 0.044], alloy)
  rod([x, y - 0.012, 0], [x - 0.025, y - 0.54, 0], 0.028, paint(gray, 0.59, 0.19), 0.008).scale.z = 0.36
  // Small vent fairings and camera access below the gun compartments.
  for (const s of [-1, 1]) {
    const x = 1.49,
      y = -0.572
    const z = s * skin(x, y)
    oval([x, y, z], [0.089, 0.041, 0.018], alloy)
    oval([x + 0.046, y - 0.002, z + 0.011 * s], [0.039, 0.021, 0.009], rubber)
  }
}

export function pod(root: T.Group) {
  const { mesh } = workshop(root)
  for (const s of [1, -1]) {
    mesh(
      grid(
        272,
        72,
        (u, v) => {
          // Retain the close nose stations outside the cockpit cutout.
          const i = Math.round(u * 272)
          let x = 0.063 + (5.96 - 0.063) * u ** 1.32
          if (i >= 140 && i <= 172) x = windshieldX((i - 140) / 32)
          else if (i > 172 && i < 196) x = bow + ((hinge - bow) * (i - 172)) / 24
          else if (i >= 196 && i <= 228) x = quarterX((i - 196) / 32)
          const [p, t] = hull(x, v, s)
          return [...p, x / 6, t / 2.5]
        },
        s > 0,
      ),
      podPaint(s),
    ).name = 'Central nacelle'
  }
  nose(root)
  cockpit(root)
  underside(root)
}
