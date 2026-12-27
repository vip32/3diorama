import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { cabinPaint, floorPaint, skinHeight, skinLength, tankPaint } from './ch47aPaint'
import {
  chine,
  floor,
  kit,
  lerp,
  ports,
  rail,
  ramp,
  roof,
  seam,
  wall,
  width,
  type Finish,
} from './ch47aShape'

const { PI, sin, cos, pow, max, abs } = Math
const end = 15.545
const keel = (x: number) => chine + 1.96 * pow(max(0, (x - ramp) / (end - ramp)), 1.294)
const foot = (x: number) => width(x) - lerp(0.158, 0.036, T.MathUtils.smoothstep(x, 13.13, 15.545))
const ringY = 2.07
export function cabin(root: T.Group, k: Finish) {
  const { drab, dark, cabin, seal, steel, silver } = k
  const { mesh, tube, rod, box, finish } = kit(root, 'Cargo compartment and escape hatches')
  const outer = floorPaint(false),
    inner = floorPaint(true)
  const windows = new T.Group()
  const clear = workshop(windows)
  const mat = k.glass.clone()
  mat.name = 'Jettisonable cabin windows'
  mat.opacity = 0.278
  const inside = paint('#54584c', 0.84, 0.12)
  const lamp = paint('#d7cba7', 0.3, 0.28)
  const tank = tankPaint()
  for (const s of [-1, 1]) {
    const skin = cabinPaint(s)
    const panel = (a: number, b: number, c: number, d: number) => {
      mesh(
        grid(
          Math.max(3, Math.ceil((b - a) * 6)),
          3,
          (u, v) => {
            const x = lerp(a, b, u),
              y = lerp(c, d, v)
            return [...wall(x, y, s), (x - seam) / skinLength, 1 - (y - chine) / skinHeight]
          },
          s < 0,
        ),
        skin,
      )
    }
    // Real openings: both upper halves at the forward crew stations are
    // removed. On the right the lower half of the airstair is still shut.
    panel(seam, 2.61, floor, rail)
    panel(2.61, 3.49, floor, 1.84)
    panel(2.61, 3.49, 2.726, rail)
    for (const x of [2.61, 3.49]) {
      const z = width(x) - 0.006
      box([x, 2.283, s * (z - 0.085)], [0.032, 0.906, 0.182], dark)
      rod([x, 1.835, z * s], [x, 2.728, z * s], 0.015, seal, 0.015, 8)
      for (const y of [1.894, 2.584]) box([x, y, s * z], [0.048, 0.051, 0.041], steel)
    }
    for (const y of [1.84, 2.726]) {
      box([3.05, y, s * 1.243], [0.891, 0.028, 0.208], dark).rotation.y = -s * 0.036
      rod([2.612, y, s * 1.31], [3.489, y, s * 1.345], 0.015, steel, 0.016, 8)
    }
    if (s < 0) {
      for (const y of [1.105, 1.291, 1.695]) box([3.05, y, s * 1.283], [0.77, 0.028, 0.107], cabin)
      for (const x of [2.648, 3.434])
        rod([x - 0.056, 1.063, -width(x)], [x + 0.056, 1.063, -width(x)], 0.017, steel)
    }
    const a = 3.49,
      b = 11.915
    panel(a, b, floor, ringY - 0.332)
    panel(a, b, ringY + 0.332, rail)
    let last = a
    for (const x of ports) {
      panel(last, x - 0.332, ringY - 0.332, ringY + 0.332)
      last = x + 0.332
      // Concentric rings from the rubber bedding to a square boundary.
      // Shared world UVs carry skins and lines right through the reveals.
      mesh(
        grid(
          56,
          2,
          (u, v) => {
            const a = u * 2 * PI,
              c = cos(a),
              d = sin(a)
            const r = lerp(0.232, 0.332 / max(abs(c), abs(d)), v)
            const tx = x + r * c,
              y = ringY + r * d
            return [...wall(tx, y, s), (tx - seam) / skinLength, 1 - (y - chine) / skinHeight]
          },
          s > 0,
        ),
        skin,
      )
      const z = s * width(x)
      for (const [offset, r, mat] of [
        [-0.079, 0.069, cabin],
        [0, 0.021, seal],
        [0.009, 0.008, drab],
      ] as const) {
        const rim = new T.TorusGeometry(offset < 0 ? 0.298 : offset ? 0.251 : 0.231, r, 7, 48)
        mesh(rim, mat, [x, ringY, z + s * offset])
      }
      clear.mesh(new T.CircleGeometry(0.233, 48), mat, [x, ringY, z - 0.004 * s]).rotation.y = s < 0 ? PI : 0
      box([x - 0.155, ringY - 0.17, z + s * 0.014], [0.091, 0.021, 0.022], steel).rotation.z = 0.73
    }
    panel(last, b, ringY - 0.332, ringY + 0.332)
    // Swept aft quarter panels, a rounded upper longeron, and the long
    // drive-shaft tunnel run continuously above the wheel wells.
    mesh(
      grid(
        42,
        8,
        (u, v) => {
          const x = lerp(b, end, u),
            y = lerp(max(floor, keel(x) + 0.091), rail, v)
          return [...wall(x, y, s), (x - seam) / skinLength, 1 - (y - chine) / skinHeight]
        },
        s < 0,
      ),
      skin,
    )
    mesh(
      grid(
        75,
        26,
        (u, v) => {
          const x = lerp(seam, end, u)
          return [...roof(x, v, s), (x - seam) / skinLength, 1 - (rail - chine + v * 1.69) / skinHeight]
        },
        s < 0,
      ),
      skin,
    )
    mesh(
      grid(
        72,
        10,
        (u, v) => {
          const x = lerp(seam, end, u),
            y = keel(x),
            ang = (v * PI) / 2
          const h = lerp(y, max(floor, y + 0.091), 1 - cos(ang))
          return [
            x,
            h,
            s * lerp(foot(x), width(x), sin(ang)),
            (x - seam) / skinLength,
            1 - (h - chine) / skinHeight,
          ]
        },
        s < 0,
      ),
      skin,
    )
    // Finite cut-out for the single centre-hook hatch in both decks.
    for (const [start, stop, z0] of [
      [seam, 6.925, 0],
      [6.925, 7.535, 0.305],
      [7.535, ramp, 0],
      [ramp, 14.107, 0],
      [14.107, 15.354, 0.82],
    ]) {
      for (const [offset, mat] of [
        [0, outer],
        [floor - chine, inner],
      ] as const) {
        mesh(
          grid(
            Math.max(5, Math.round((stop - start) * 6)),
            2,
            (u, v) => {
              const x = lerp(start, stop, u)
              const z = lerp(z0, offset ? Math.min(1.194, width(x) - 0.065) : foot(x), v) * s
              const blend = T.MathUtils.smoothstep(x, 14.107, 15.545)
              return [x, keel(x) + offset * (1 - blend), z, (x - seam) / 13.45, 0.5 + z / 2.56]
            },
            s * (offset ? 1 : -1) > 0,
          ),
          mat,
        )
      }
    }
    // Side door wells, ramp hinges, utility hydraulic cylinder and rod.
    for (const x of [12.068, 12.359, 13.027, 13.557, 14.014]) {
      const h = keel(x)
      if (x <= 12.359) rod([x - 0.088, h, s * 0.991], [x + 0.088, h, s * 0.991], 0.041, dark, 0.041, 12)
      box([x, h + 0.376, s * 1.111], [0.065, 0.076, 0.133], steel)
    }
    const a0: P = [12.173, 2.502, s * 1.024],
      a1: P = [12.87, 2.16, s * 1.03],
      a2: P = [13.685, keel(13.685) + 0.398, s * 1.053]
    rod(a0, a1, 0.072, dark, 0.072, 14)
    rod(a1, a2, 0.033, silver, 0.033, 14)
    for (const [x, y, z] of [a0, a1, a2]) rod([x, y, z - 0.084], [x, y, z + 0.089], 0.052, steel, 0.052, 10)
    // The aft loading ramp is almost up. Its sliding upper closure is
    // retracted into the ramp, leaving the observer's slot under the APU.
    mesh(
      grid(2, 2, (u, v) => [14.107, keel(14.107) + 0.37 * v, u * s * foot(14.107), u, v], s > 0),
      dark,
    )
    mesh(
      grid(
        13,
        2,
        (u, v) => {
          const x = lerp(14.107, 15.354, u)
          return [x, keel(x) + 0.37 * v * (1 - T.MathUtils.smoothstep(x, 14.107, 15.545)), 0.82 * s, u, v]
        },
        s > 0,
      ),
      inside,
    )
    mesh(
      grid(
        6,
        14,
        (u, v) => {
          const x = lerp(15.354, end, u)
          return [x, keel(x), s * foot(x) * v, (x - seam) / 13.45, 0.5 + s * v * 0.29]
        },
        s > 0,
      ),
      outer,
    )
    // Close the rear former across its flat crown. Parameterising by
    // height keeps the whole centre strip at finite area.
    mesh(
      grid(
        8,
        24,
        (u, v) => {
          const y = lerp(keel(end), 3.265, v)
          const t = max(0, (y - rail) / 0.497)
          const w = width(end) - 0.454 * (1 - Math.sqrt(max(0, 1 - t * t)))
          return [end, y, s * w * u, 0.919 - 0.079 * s * w * u, 1 - (y - chine) / skinHeight]
        },
        s > 0,
      ),
      skin,
    )
    tube(
      [
        [14.094, keel(14.094), 0.829 * s],
        [14.437, keel(14.437), 0.829 * s],
        [15.011, keel(15.011), 0.829 * s],
        [15.358, keel(15.358), 0.829 * s],
      ],
      0.026,
      dark,
    )
    for (const x of [14.242, 14.55, 14.852, 15.123]) {
      box([x, keel(x) + 0.075, s * 0.799], [0.051, 0.105, 0.045], steel).rotation.z = 0.554
    }
    for (const z of [0.114, 0.364, 0.594]) {
      box([14.119, keel(14.107) + 0.193, s * z], [0.048, 0.302, 0.038], dark)
      for (const q of [0.083, 0.313])
        rod([14.128, keel(14.107) + q, s * z], [14.161, keel(14.107) + q, s * z], 0.014, steel, 0.014, 7)
    }
    // Main tanks have semicircular outer walls and blunt forward caps.
    // The taper aft clears the caster wheels. No B-model belly strakes.
    mesh(
      grid(
        92,
        36,
        (u, v) => {
          const x = lerp(3.552, 13.648, u),
            a = PI * v
          const [w, h, l, z] = section(
            [
              [3.552, 0.01, 1.248, 1.001, 1.287],
              [3.63, 0.233, 1.426, 0.808, 1.309],
              [3.872, 0.481, 1.496, 0.68, 1.339],
              [4.244, 0.547, 1.501, 0.68, 1.345],
              [11.493, 0.547, 1.501, 0.68, 1.345],
              [12.046, 0.532, 1.499, 0.695, 1.33],
              [12.654, 0.42, 1.487, 0.825, 1.318],
              [13.097, 0.293, 1.471, 1.039, 1.302],
              [13.425, 0.14, 1.42, 1.222, 1.224],
              [13.648, 0.004, 1.381, 1.352, 1.19],
            ],
            x,
          )
          const vertical = Math.sign(cos(a)) * pow(abs(cos(a)), 0.763)
          return [
            x,
            (h + l + (h - l) * vertical) / 2,
            s * (z + w * pow(Math.max(0, sin(a)), 0.746)),
            (x - 3.52) / 10.24,
            v,
          ]
        },
        s > 0,
      ),
      tank,
    )
    mesh(
      grid(
        54,
        2,
        (u, v) => {
          const x = lerp(3.64, 13.445, u)
          return [x, keel(x) + 0.005, s * (foot(x) + v * 0.175), (x - 3.52) / 10.24, 0.987 - 0.041 * v]
        },
        s < 0,
      ),
      tank,
    )
    // Interior longerons, overhead conduits, clip-on web seats and belts.
    // Keep a clear centre lane for the flight engineer.
    for (let i = 0; i < 17; i++) {
      const x = 3.85 + 0.508 * i
      box([x, 1.91, s * 1.222], [0.049, 1.681, 0.183], cabin)
      box([x, 2.873, s * 1.089], [0.05, 0.402, 0.138], cabin).rotation.x = -s * 0.465
      box([x, 3.064, s * 0.523], [0.05, 0.065, 1.055], cabin)
    }
    for (const y of [1.121, 1.732, 2.525, 2.735]) box([7.915, y, s * 1.262], [8.49, 0.045, 0.099], inside)
    for (const z of [0.749, 0.817, 0.89])
      rod([2.255, 2.981, s * z], [13.464, 2.981, s * z], 0.022, z === 0.749 ? seal : steel, 0.022, 8)
    for (const x of [3.64, 5.673, 7.706, 9.739, 11.772, 13.805]) {
      box([x, 2.989, s * 0.581], [0.31, 0.062, 0.157], dark)
      box([x, 2.959, s * 0.581], [0.268, 0.038, 0.127], lamp)
    }
    for (const x of [4.57, 6.092, 7.614, 9.136, 10.658]) {
      box([x, 1.495, s * 0.906], [1.475, 0.048, 0.482], inside)
      box([x, 1.712, s * 1.102], [1.475, 0.443, 0.037], inside).rotation.x = s * 0.108
      for (const dx of [-0.658, 0.658]) {
        rod([x + dx, 1.474, s * 0.689], [x + dx, 1.055, s * 0.982], 0.018, steel, 0.018, 8)
        rod([x + dx, 1.481, s * 0.676], [x + dx, 1.491, s * 1.183], 0.017, steel, 0.017, 8)
      }
      for (let i = 0; i < 8; i++) {
        const xpos = x - 0.654 + 0.187 * i
        box([xpos, 1.737, s * 1.076], [0.047, 0.456, 0.013], dark).rotation.x = s * 0.108
        box([xpos, 1.516, s * 0.913], [0.047, 0.018, 0.465], dark)
      }
      for (const dz of [1.14, 0.67])
        rod([x - 0.751, 1.479, dz * s], [x + 0.751, 1.479, dz * s], 0.021, steel, 0.021, 9)
    }
    box([7.23, 0.863, s * 0.324], [0.611, 0.375, 0.039], dark)
    box([7.23 + 0.324 * s, 0.863, 0], [0.039, 0.375, 0.693], dark)
    // Twin exposed electrical receptacles in the port forward fairing.
    if (s > 0)
      for (const y of [1.128, 1.265]) {
        rod([3.697, y, 1.537], [3.697, y, 1.683], 0.059, dark, 0.06, 20)
        rod([3.697, y, 1.676], [3.697, y, 1.697], 0.045, steel, 0.044, 16)
      }
  }
  // The rear fairing includes the access and fastening strip around
  // the upper door. Leave its centre clear for the tail position light.
  for (const s of [-1, 1]) {
    for (const z of [0.138, 0.308, 0.479, 0.637]) {
      rod([15.539, 2.741, s * z], [15.557, 2.741, s * z], 0.014, steel, 0.013, 7)
    }
    box([15.544, 2.9, s * 0.503], [0.023, 0.073, 0.154], dark)
    box([15.556, 2.9, s * 0.507], [0.023, 0.04, 0.088], steel)
    tube(
      [
        [14.378, 2.697, s * 0.722],
        [14.349, 2.791, s * 0.566],
        [14.031, 2.892, s * 0.537],
        [13.398, 2.911, s * 0.589],
      ],
      0.018,
      steel,
    )
  }
  box([8.19, 3.052, 0], [11.906, 0.04, 1.893], inside)
  box([14.758, 2.889, 0], [1.162, 0.289, 1.518], dark)
  box([15.168, 2.692, 0], [0.413, 0.141, 1.571], inside)
  box([14.061, keel(14.107) + 0.206, 0], [0.156, 0.289, 1.941], inside)
  rod([14.106, keel(14.107) + 0.372, -1.088], [14.106, keel(14.107) + 0.372, 1.088], 0.028, steel)
  finish()
  const glass = new T.Group()
  glass.name = 'Eight jettisonable cabin windows'
  assemble(glass, windows, 1)
  root.add(glass)
}
