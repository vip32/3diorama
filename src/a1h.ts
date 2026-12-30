import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { sheet } from './paint'
import { cockpit } from './a1hDetails'
import { bladePaint, chalk, fuselage, gull, rudder, stabilizer, wingSkin } from './a1hPaint'
import {
  body,
  fin,
  foil,
  guns,
  hull,
  length,
  skin,
  span,
  tail,
  wing,
  outerStations,
  tankStation,
} from './a1hShape'

const { PI, sin, cos, sqrt, abs, min, max } = Math
const tau = 2 * PI
const sides = [1, -1]
const spread = (u: number) => (1 - cos(u * PI)) * 0.5

const finWidth = (t: number, h: number) => h * sqrt(max(0, 4 * t * (1 - t))) * (1.23 - 0.63 * t)

// Symmetric section yawed three degrees to port at the leading edge.
// Fair the offset into the straight fuselage and long dorsal fillet.
function finCentre(x: number, y: number) {
  return (11.15 - x) * Math.tan(PI / 60) * T.MathUtils.smootherstep(y, 0.63, 1.65)
}

function airframe(root: T.Group) {
  const { mesh } = workshop(root)
  const elevators = sides.map((f) => stabilizer(f > 0))
  const fuselagePaint = sides.map(fuselage)
  for (const [index, s] of sides.entries()) {
    const enamel = fuselagePaint[index]
    // The windscreen starts at x=2.31 and slider runs out at 4.76. Keep both
    // boundaries on vertices, as well as the nearly vertical lip of the cowl.
    const stations = [
      0.237,
      0.255,
      0.287,
      0.32,
      0.45,
      0.62,
      1.32,
      1.455,
      1.467,
      1.55,
      1.64,
      1.739,
      1.8,
      1.92,
      2.079,
      2.23,
      ...Array.from({ length: 50 }, (_, i) => (231 + 5 * i) / 100),
      ...Array.from({ length: 142 }, (_, i) => 4.76 + 6.48 * (1 - (1 - (i + 1) / 142) ** 1.27)),
    ]
    mesh(
      grid(
        stations.length - 1,
        86,
        (u, v) => {
          const x = stations[Math.round(u * (stations.length - 1))]
          const [pos, t] = hull(x, v, s)
          return [...pos, x / 12, t / 3.38]
        },
        s > 0,
      ),
      enamel,
    ).name = 'Fuselage'
    // Dorsal fin extends down into the turtledeck, with an aft-projecting
    // rudder balance and a taper above the arresting hook.
    mesh(
      grid(
        52,
        119,
        (u, v) => {
          const y = -0.141 + 3.284 * spread(v)
          const [a, b, h] = section(fin, y)
          const t = spread(u)
          const x = a + (b - a) * t
          const z = finCentre(x, y) + s * finWidth(t, h)
          return [x, y, z, (x - 7.2) / 4.8, (3.22 - y) / 3.5]
        },
        s < 0,
      ),
      rudder(s),
    ).name = 'Fin and rudder'
    const faces = sides.map((f) => wingSkin(s, f > 0))
    for (const [i, face] of sides.entries()) {
      const upper = face > 0
      mesh(
        grid(
          78,
          124,
          (u, v) => {
            const z = span * sin((PI * v) / 2)
            const [x, y] = foil(wing, spread(u), z, face)
            return [x, y, s * z, (x - 2.36) / 3.84, z / 7.66]
          },
          face * s > 0,
        ),
        faces[i],
      ).name = 'Wing'
      mesh(
        grid(
          39,
          44,
          (u, v) => {
            const z = 3.063 * sin((PI * v) / 2)
            const [x, y] = foil(tail, spread(u), z, face)
            return [x, y, s * z, (x - 9.156) / 2.03, z / 3.118]
          },
          face * s > 0,
        ),
        elevators[i],
      ).name = 'Horizontal stabilizer'
      // Small dished fillets run from behind the leading edge onto the
      // turtledeck. Sample the neighbouring wing sheet along the full curve.
      mesh(
        grid(
          74,
          16,
          (u, v) => {
            const x = 2.75 + spread(u) * 3.11
            const yWing = foil(wing, min(1, (x - 2.62) / 3.21), 0.82, face)[1]
            const r = (upper ? 0.14 : 0.064) * min(1, (x - 2.75) * 4, (5.86 - x) * 2.7)
            const y = yWing + face * (r * (1 - sin((PI * v) / 2)) - 0.007)
            const z = skin(x, y) + r * (1 - cos((PI * v) / 2)) - 0.012
            return [x, y, s * z, (x - 2.36) / 3.84, z / 7.66]
          },
          face * s > 0,
        ),
        faces[i],
      ).name = 'Wing fillet'
    }
  }
}

function propeller(root: T.Group) {
  const { rod, mesh } = workshop(root)
  const dural = paint('#847d70', 0.37, 0.72),
    iron = paint('#4b4c49', 0.39, 0.59)
  // The AD's short exposed Hamilton Standard dome replaces the streamlined
  // spinner found on many of the other piston aircraft.
  mesh(
    grid(18, spinnerSides, (u, v) => {
      const r = 0.145 * sin((PI * u) / 2)
      return [0.09 * (1 - cos((PI * u) / 2)), r * sin(tau * v), r * cos(tau * v), u, v]
    }),
    dural,
  ).name = 'Spinner'
  rod([0.081, 0, 0], [0.252, 0, 0], 0.147, iron, 0.15, 36)
  rod([0.242, 0, 0], [0.468, 0, 0], 0.111, dural, 0.117, 38)
  for (const x of [0.013, 0.051, 0.269]) rod([x, 0, 0], [x + 0.009, 0, 0], x < 0.02 ? 0.11 : 0.13, iron)
  for (let i = 0; i < 8; i++) {
    const y = 0.115 * sin((i * PI) / 4),
      z = 0.115 * cos((i * PI) / 4)
    rod([0.049, y, z], [0.105, y, z], 0.011, dural, 0.01, 6)
  }
  const group = new T.Group()
  root.add(group)
  group.name = 'Propeller'
  const kit = workshop(group)
  const mat = bladePaint()
  const rows = [
    [0.14, 0.071, 0.064, 0.94],
    [0.306, 0.076, 0.059, 0.88],
    [0.452, 0.102, 0.049, 0.79],
    [0.678, 0.148, 0.037, 0.663],
    [1.113, 0.163, 0.026, 0.467],
    [1.823, 0.128, 0.018, 0.315],
    [2.002, 0.106, 0.011, 0.259],
    [2.043, 0.084, 0.009, 0.232],
    [2.057, 0, 0, 0.225],
  ]
  for (let i = 0; i < 4; i++) {
    const a = 0.857 + (i * PI) / 2
    const at = (x: number, r: number, q = 0): P => [x, r * cos(a) - q * sin(a), r * sin(a) + q * cos(a)]
    kit.rod(at(0.16, 0.103), at(0.16, 0.266), 0.103, iron, 0.085, 26)
    kit.rod(at(0.16, 0.188), at(0.16, 0.211), 0.107, dural, 0.107, 26)
    kit.mesh(
      grid(
        54,
        34,
        (u, v) => {
          const r = 0.14 + 1.917 * sin((u * PI) / 2)
          const [half, t, pitch] = section(rows, r)
          const w = half * cos(tau * v),
            d = t * sin(tau * v)
          return [
            ...at(0.16 + w * sin(pitch) + d * cos(pitch), r, w * cos(pitch) - d * sin(pitch)),
            0.5 + w / 0.334,
            r / 2.061,
          ]
        },
        true,
      ),
      mat,
    ).name = 'Aeroproducts blade'
  }
}

function powerplant(parts: T.Group) {
  const { rod, block, mesh } = workshop(parts)
  const black = paint('#1a1b1a', 0.91, 0.04),
    dark = paint('#353739', 0.55, 0.47)
  const fin = paint('#726e68', 0.56, 0.5),
    steel = paint('#a4a295', 0.37, 0.69)
  const barrel = paint('#73564b', 0.59, 0.48)
  const rim = paint('#5d6260', 0.363, 0.45),
    enamel = paint(gull),
    top = paint('#222322'),
    white = paint(chalk)
  // Open ring cowl, dark firewall, staggered banks of the 18-cylinder
  // Duplex Cyclone. Exposed pushrods, fins and ignition harness.
  mesh(
    grid(
      18,
      96,
      (u, v) => {
        const r = 0.536 - 0.058 * sin(PI * u)
        return [0.237 + 0.281 * u * u, r * sin(tau * v), r * cos(tau * v), u, v]
      },
      true,
    ),
    rim,
  )
  rod([0.514, 0, 0], [0.535, 0, 0], 0.542, black, 0.536, 84)
  rod([0.172, 0, 0], [0.283, 0, 0], 0.134, dark, 0.214, 60)
  const ignition = paint('#9b7551', 0.46, 0.54)
  mesh(new T.TorusGeometry(0.212, 0.01, 8, 64), ignition, [0.254, 0, 0]).rotation.y = PI / 2
  for (let bank = 0; bank < 2; bank++)
    for (let i = 0; i < 9; i++) {
      const a = (tau * (i + 0.5 * bank)) / 9
      const at = (radius: number, x: number, h = 0): P => [
        x + 0.096 + bank * 0.087,
        radius * sin(a) + h * cos(a),
        radius * cos(a) - h * sin(a),
      ]
      rod(at(0.179, 0.277), at(0.485, 0.277), 0.076, dark, 0.094, 16)
      for (let j = 0; j < 9; j++) {
        const r = 0.288 + j * 0.02
        rod(at(r, 0.277), at(r + 0.006, 0.277), 0.099, fin, 0.099, 12)
      }
      if (!bank)
        for (const s of sides) {
          rod(at(0.197, 0.152, s * 0.013), at(0.46, 0.166, s * 0.064), 0.011, steel, 0.016, 9)
          rod(at(0.434, 0.195, s * 0.055), at(0.5, 0.199, s * 0.068), 0.042, dark, 0.04, 10)
          rod(at(0.211, 0.159, s * 0.075), at(0.375, 0.174, s * 0.089), 0.006, ignition, 0.004, 7)
        }
    }
  for (const s of sides) {
    for (const [height, z] of [
      [0.157, 0.648],
      [-0.335, 0.589],
    ]) {
      for (let k = -1; k <= 1; k++) {
        const y = height + k * 0.047
        const lip = s * (z + 0.05 + 0.043 * (height < 0 ? k : -k) * 0.4)
        rod([1.51, y, s * z], [1.882, y, lip], 0.034, barrel, 0.036)
        rod([1.881, y, lip], [1.886, y, lip], 0.027, black)
      }
    }
    // Rearward-opening flaps overlap the forward ring.
    for (let i = 0; i < 12; i++) {
      const lo = (i * PI) / 12 + 0.003,
        end = ((i + 1) * PI) / 12 - 0.003
      if (i === 5 || i === 7 || i === 8) continue
      mesh(
        grid(
          8,
          7,
          (u, v) => {
            const a = lo + v * (end - lo)
            const r = 0.728 + 0.046 * u
            return [1.416 + 0.3 * u, r * cos(a), s * r * sin(a), u, v]
          },
          s > 0,
        ),
        i === 0 ? top : i > 8 ? white : enamel,
      )
    }
  }
  // Top carburettor intake and chin oil-cooler duct.
  for (const s of sides) {
    const upper = s > 0
    const width = upper ? 0.203 : 0.316
    const at = (u: number, v: number, r = 1): P => {
      const a = PI * 0.5 + v * tau
      const power = (x: number) => Math.sign(x) * abs(x) ** 0.467
      return [
        // The upper scoop ends under the windscreen, ahead of the instrument board.
        1.669 + u * (upper ? 0.596 : 1.41),
        s * (0.791 + 0.049 * u + (upper ? 0.136 : 0.203) * power(cos(a)) * r),
        width * power(sin(a)) * r,
      ]
    }
    mesh(
      grid(22, 52, (u, v) => [...at(u, v), u, v], s < 0),
      upper ? top : white,
    )
    mesh(
      grid(3, 52, (u, v) => [...at(0.037 * (1 - u), v, 0.81 + 0.19 * u), u, v], s < 0),
      rim,
    )
    mesh(
      grid(5, 52, (u, v) => [...at(0.037, v, u * 0.82), u, v], s < 0),
      black,
    )
    for (let i = -2; i <= 2; i++)
      rod(
        [1.691, 0.788 * s, i * 0.284 * width],
        [1.693, upper ? 0.894 : -0.932, i * 0.284 * width],
        0.005,
        dark,
      )
  }
  block([3.05, -0.901, 0], [0.086, 0.16, 0.53], white)
}

// The deck photo of 137543 shows the boom. The AD-6 side drawing
// resolves the two fittings. Keep the pressure boom horizontal
// and terminate the radio-compass wire on its own lug just below it.
function aerials(root: T.Group) {
  const fittings = new T.Group()
  const { rod, oval, block, mesh, tube } = workshop(fittings)
  const black = paint('#252623', 0.53, 0.29),
    steel = paint('#868782', 0.34, 0.73)
  const white = paint(chalk),
    grey = paint(gull),
    amber = paint('#dda049', 0.24, 0.14)
  const boomY = 2.91
  const [leading] = section(fin, boomY)
  const boom = (d: number): P => [leading - d, boomY, finCentre(leading, boomY)]
  // About 45 pixels from socket to tip at 59 px/m. The forward
  // section is bare metal and necks down twice before the rounded end.
  rod(boom(-0.051), boom(0.035), 0.029, steel, 0.019)
  rod(boom(0.025), boom(0.075), 0.019, black, 0.016)
  workshop(root).rod(boom(0.063), boom(0.543), 0.016, white, 0.013).name = 'Fin static-pressure boom'
  rod(boom(0.536), boom(0.556), 0.014, steel, 0.014)
  rod(boom(0.552), boom(0.669), 0.011, steel, 0.0095)
  rod(boom(0.666), boom(0.678), 0.01, black, 0.01)
  rod(boom(0.677), boom(0.755), 0.0085, steel, 0.006)
  oval(boom(0.755), [0.007, 0.006, 0.006], steel)

  // The aft eye follows the fin. Keep the forward feed on centre. The
  // wire clears the dorsal fairing and ends behind the swept blade.
  const lugY = boomY - 0.052
  const [lip] = section(fin, lugY)
  const [deck] = section(body, 5.673)
  const lugZ = finCentre(lip, lugY)
  const eye: P = [lip - 0.036, lugY, lugZ],
    foot: P = [5.673, deck, 0]
  const end: P = [foot[0] + 0.039, deck + 0.057, 0]
  block([lip + 0.002, lugY, lugZ], [0.072, 0.037, 0.019], steel, 0.009)
  mesh(new T.TorusGeometry(0.015, 0.005, 8, 18), steel, eye)
  rod(foot, [foot[0], deck + 0.019, 0], 0.037, steel, 0.029)
  tube([[foot[0], deck + 0.012, 0], [foot[0] + 0.009, deck + 0.036, 0], end], 0.014, black)
  const a = new T.Vector3(...eye)
  const along = new T.Vector3(...end).sub(a).normalize()
  const at = (d: number): P => a.clone().addScaledVector(along, d).toArray()
  const cable = paint('#383934', 0.45, 0.52)
  workshop(root).rod(at(0.012), end, 0.0029, cable, 0.0029, 10).name = 'Radio compass aerial wire'
  rod(at(0.009), at(0.061), 0.006, black)
  rod(at(0.06), at(0.159), 0.005, steel)
  rod(at(0.155), at(0.182), 0.006, black)
  rod(at(0.797), at(0.812), 0.004, black, 0.009)
  rod(at(0.812), at(0.925), 0.009, black)
  rod(at(0.925), at(0.94), 0.009, black, 0.004)
  rod(end, at(a.distanceTo(new T.Vector3(...end)) - 0.12), 0.009, black, 0.004)

  // The fin cap carries a beacon ahead of the rudder balance. Two
  // short static dischargers trail the rudder, facing aft.
  const capZ = finCentre(10.806, 3.143)
  rod([10.806, 3.073, capZ], [10.806, 3.17, capZ], 0.082, grey, 0.072, 28)
  rod([10.806, 3.164, capZ], [10.806, 3.184, capZ], 0.073, steel, 0.071, 28)
  oval([10.806, 3.184, capZ], [0.06, 0.062, 0.06], paint('#981816', 0.18, 0.18))
  for (const [y, reach] of [
    [2.796, 0.2],
    [2.312, 0.153],
  ]) {
    const [, x] = section(fin, y)
    const z = finCentre(x, y)
    rod([x - 0.024, y, z], [x + 0.026, y - 0.005, z], 0.009, steel, 0.006)
    rod([x + 0.022, y - 0.004, z], [x + reach, y - 0.055, z], 0.0042, black, 0.0026, 9)
  }
  for (const [y, lens] of [
    [2.477, amber],
    [2.311, white],
  ] as const) {
    const x = 11.021
    const [le, te, h] = section(fin, y)
    const z = finWidth((x - le) / (te - le), h)
    for (const s of sides) {
      oval([x, y, finCentre(x, y) + s * z], [0.059, 0.033, 0.011], steel)
      oval([x - 0.006, y, finCentre(x - 0.006, y) + s * (z + 0.006)], [0.045, 0.025, 0.014], lens)
    }
  }

  // Dark tapered VHF/UHF blade, small amber light and pale rounded
  // fairing in the order visible in the squadron's 1966 flight photos.
  const [roof] = section(body, 5.45)
  oval([5.451, roof, 0], [0.12, 0.02, 0.045], grey)
  mesh(
    grid(
      8,
      24,
      (u, v) => {
        const chord = 0.188 - 0.135 * u
        return [
          5.542 - 0.5 * chord * (1 + cos(tau * v)),
          roof + 0.315 * u,
          0.019 * (1 - 0.5 * u) * sin(tau * v),
          u,
          v,
        ]
      },
      true,
    ),
    black,
  )
  oval([5.515, roof + 0.315, 0], [0.027, 0.007, 0.01], black)
  rod([6.094, 0.997, 0], [6.094, 1.052, 0], 0.064, grey, 0.05)
  oval([6.094, 1.057, 0], [0.05, 0.08, 0.048], amber)
  block([6.455, 1.04, 0], [0.431, 0.178, 0.192], white, 0.069)
  oval([6.455, 1.099, 0], [0.197, 0.059, 0.095], white)
  assemble(root, fittings, 1)
}

function fittings(parts: T.Group) {
  const { mesh, block, rod, oval, tube } = workshop(parts)
  const steel = paint('#616261', 0.38, 0.67),
    dark = paint('#353430'),
    white = paint(chalk),
    alloy = paint(gull)
  const red = paint('#a91d1a', 0.19, 0.25),
    green = paint('#03815a', 0.21, 0.22)
  // The external fairing for each main wheel extends well below the wing.
  for (const s of sides) {
    const z = 1.96 * s
    const wheel = [
      [2.598, 0, 0, -0.526],
      [2.671, 0.16, 0.17, -0.559],
      [2.891, 0.227, 0.259, -0.592],
      [3.231, 0.261, 0.289, -0.597],
      [3.992, 0.245, 0.242, -0.623],
      [4.423, 0.176, 0.153, -0.644],
      [4.565, 0, 0, -0.65],
    ]
    mesh(
      grid(52, 42, (u, v) => {
        const x = 2.598 + spread(u) * 1.967
        const [w, h, y] = section(wheel, x),
          a = tau * v
        return [x, y + h * sin(a), z + w * cos(a), u, v]
      }),
      white,
    )
    const door = (x: number, a: number): P => {
      const [w, h, y] = section(wheel, x)
      return [x, y - h * cos(a), z + w * sin(a)]
    }
    const samples = Array.from({ length: 24 }, (_, i) => i / 23)
    tube(
      samples.map((t) => door(2.691 + 1.749 * t, 0)),
      0.0058,
      steel,
    )
    for (const x of [2.977, 4.12]) {
      tube(
        samples.map((t) => door(x, (t - 0.5) * 2.22)),
        0.005,
        dark,
      )
      for (const side of sides) {
        const [p, q, r] = door(x, 0.406 * side)
        rod([p - 0.049, q, r], [p + 0.049, q, r], 0.012, steel)
      }
    }
    for (const [i, d] of guns.entries()) {
      const x = section(wing, d)[0]
      const y = foil(wing, 0, d, 1)[1]
      const r = i === 0 ? 0.37 : 0.389
      oval([x + 0.065, y, d * s], [0.211, 0.079, 0.081], alloy)
      rod([x - r, y, d * s], [x, y, d * s], 0.029, steel, 0.037)
      rod([x - r - 0.029, y, d * s], [x - r + 0.016, y, d * s], 0.041, dark, 0.034)
      rod([x - r - 0.03, y, d * s], [x - r - 0.028, y, d * s], 0.021, paint('#161514'))
    }
    // Short hinge covers set in the folding joint.
    for (const x of [3.367, 4.954]) {
      const h = foil(wing, (x - 2.86) / 2.65, 3.588, 1)[1]
      block([x, h - 0.006, s * 3.588], [0.139, 0.058, 0.079], alloy)
      rod([x - 0.056, h + 0.022, s * 3.588], [x + 0.053, h + 0.022, s * 3.588], 0.016, steel)
    }
    // Follow the curved leading edge so that the light faces both forward
    // and outboard. A lens on the chord line alone is buried in the tip.
    const tip = 7.575
    const [xTip, yTip] = foil(wing, 0, tip, 1)
    oval([xTip + 0.009, yTip, s * (tip - 0.015)], [0.113, 0.053, 0.043], steel).rotation.y = -0.27 * s
    oval([xTip, yTip, s * tip], [0.098, 0.043, 0.037], s > 0 ? red : green).rotation.y = -0.27 * s
    for (const d of [4.251, 5.595, 6.927]) {
      const x = section(wing, d)[1],
        y = foil(wing, 0.935, d, -1)[1]
      rod([x - 0.439, y, s * d], [x - 0.116, y - 0.063, s * d], 0.014, steel, 0.008)
      rod([x - 0.116, y - 0.063, s * d], [x - 0.138, y + 0.02, s * d], 0.018, alloy)
    }
    for (const x of [3.934, 4.718, 5.13]) {
      const y = foil(wing, (x - 2.633) / 3.12, 1.08, -1)[1]
      rod([x - 0.086, y - 0.026, 1.085 * s], [x + 0.078, y - 0.026, 1.085 * s], 0.036, white)
    }
  }
  // Closed ventral brake. Wrap the panel and its hinge around the keel.
  const brake = (u: number, v: number): P => {
    const x = 5.38 + 1.26 * u
    const [[, y, z]] = hull(x, 1 - abs(v) * (0.157 + 0.026 * u), Math.sign(v))
    return [x, y - 0.009, z]
  }
  mesh(
    grid(18, 32, (u, v) => [...brake(u, 2 * v - 1), u, v]),
    white,
  )
  const edge = Array.from({ length: 19 }, (_, i) => i / 18)
  for (const s of sides)
    tube(
      edge.map((u) => brake(u, s)),
      0.006,
      steel,
    )
  for (const u of [0, 1])
    tube(
      edge.map((v) => brake(u, 2 * v - 1)),
      0.006,
      steel,
    )
  for (const v of [-0.73, 0, 0.73]) rod(brake(0, v - 0.12), brake(0, v + 0.12), 0.017, white)
  // Tail wheel fully retracted. The hook remains exposed along the
  // keel, with four-inch bands and a curved shoe below the rudder notch.
  const pivot: P = [9.602, -0.451, 0]
  const band = 0.1016
  const at = (i: number): P => [pivot[0] + i * band * cos(0.122), pivot[1] + i * band * sin(0.122), 0]
  oval(pivot, [0.094, 0.053, 0.071], white)
  rod([pivot[0], pivot[1], -0.075], [pivot[0], pivot[1], 0.075], 0.029, steel)
  for (let i = 0; i < 19; i++) rod(at(i), at(i + 1), 0.027, i % 2 ? white : dark)
  tube(
    [at(18.9), [11.57, -0.19, 0], [11.663, -0.157, 0], [11.701, -0.175, 0], [11.691, -0.213, 0]],
    0.031,
    dark,
  )
  rod([11.684, -0.209, 0], [11.626, -0.234, 0], 0.026, dark, 0.009)
  // Cutaway item 58, a short L-shaped pitot under the outer starboard
  // panel, clear of the last rack. Its foot follows the lower skin.
  const spanStation = 6.32
  const [x, y] = foil(wing, 0.195, spanStation, -1)
  const z = -spanStation
  oval([x, y, z], [0.091, 0.014, 0.052], white)
  for (const dx of [-0.059, 0.059]) rod([x + dx, y - 0.016, z], [x + dx, y, z], 0.007, steel, 0.007, 8)
  const foot: P = [x, y + 0.006, z]
  const elbow: P = [x - 0.034, y - 0.161, z]
  rod(foot, elbow, 0.031, white, 0.018)
  oval(elbow, [0.024, 0.021, 0.019], steel)
  rod(elbow, [x - 0.192, elbow[1], z], 0.018, steel, 0.013)
  rod([x - 0.184, elbow[1], z], [x - 0.339, elbow[1], z], 0.008, steel, 0.006)
  rod([x - 0.34, elbow[1], z], [x - 0.337, elbow[1], z], 0.004, dark)
}

// The long AD-6 centre rack rises aft from the oil-cooler outlet. Its
// braces and the exposed bottom rail remain visible with no tank fitted.
function centreRack(root: T.Group, white: T.Material, steel: T.Material, dark: T.Material) {
  const carrier = new T.Group()
  carrier.name = 'Empty centreline pylon'
  root.add(carrier)
  const parts = new T.Group()
  const { mesh, block, rod } = workshop(parts)
  const base = (x: number) => -1.181 + (x - 2.64) * 0.061
  const frame = (u: number, v: number, scale = 1): P => {
    const a = tau * v
    const x = 2.64 + u * 1.61 + 0.039 * (scale * cos(a) - 1)
    const y = section(body, x)[1] + 0.03
    return [
      x,
      base(x) + (y - base(x)) * (0.5 + 0.5 * scale * cos(a)),
      scale * 0.073 * Math.sign(sin(a)) * abs(sin(a)) ** 0.38,
    ]
  }
  mesh(
    grid(32, 24, (u, v) => [...frame(u, v), u, v], true),
    white,
  )
  for (const end of [0, 1])
    mesh(
      grid(3, 24, (u, v) => [...frame(end, v, u), u, v], end === 0),
      white,
    )
  block([3.369, base(3.369), 0], [1.607, 0.016, 0.115], white, 0.006).rotation.z = 0.061
  block([3.37, base(3.37) - 0.007, 0], [0.99, 0.008, 0.034], dark, 0.003).rotation.z = 0.061
  for (const x of [2.96, 3.72]) {
    const y = base(x)
    rod([x, y + 0.034, -0.096], [x, y + 0.034, 0.096], 0.023, steel)
    for (const s of sides) {
      rod([x, y + 0.032, 0.08 * s], [x, y - 0.041, 0.136 * s], 0.02, white, 0.013)
      rod([x, y - 0.051, 0.132 * s], [x, y - 0.029, 0.139 * s], 0.026, steel)
    }
  }
  for (const x of [2.82, 3.15, 3.55, 3.89, 4.04])
    rod([x, base(x) + 0.051, -0.075], [x, base(x) + 0.051, 0.075], 0.008, steel, 0.008, 8)
  assemble(carrier, parts, 1)
}

export function stores(root: T.Group) {
  const white = paint(chalk, 0.48, 0.21),
    steel = paint('#878276', 0.425, 0.58)
  const olive = paint('#57553a', 0.718, 0.12),
    dark = paint('#373630', 0.558, 0.39)
  const shell = sheet(2.4, 0.95, 366, 199)
  shell.rect('#5c593d', 0, 0, 2.4, 0.95)
  for (const x of [0.817, 1.613]) shell.joint(x, 0, x, 0.95)
  shell.rect('#dbab34', 0.242, 0, 0.048, 0.95)
  for (const reverse of [false, true]) {
    // At -Z both axes reverse. Rotate the two lines as one stencil.
    shell.c.save()
    shell.c.translate(1.168, reverse ? 0.7125 : 0.2375)
    if (reverse) shell.c.rotate(PI)
    shell.text('BOMB   GP', 0, -0.003, 0.042, '#d7ad50', 1.3)
    shell.text('500 LB', 0, 0.057, 0.032, '#d7ad50', 1.16)
    shell.c.restore()
  }
  const bomb = shell.finish(0.447)
  const tankSheet = sheet(3.811, 2.336, 313, 1966)
  tankSheet.rect(chalk, 0, 0, 3.811, 2.336)
  for (const x of [0.662, 1.937, 2.216, 3.235]) tankSheet.joint(x, 0, x, 2.336, 0.006)
  tankSheet.joint(0.16, 1.126, 3.653, 1.126, 0.003)
  tankSheet.disk('#726d63', 1.381, 0.694, 0.055)
  tankSheet.disk('#a03126', 1.381, 0.694, 0.045)
  tankSheet.text('FUEL', 1.381, 0.788, 0.032)
  const enamel = tankSheet.finish(0.42)

  centreRack(root, white, steel, dark)
  // A pair of white auxiliary tanks on the inner stations, then the
  // six smaller racks beyond the wing fold. Three bombs per side.
  for (const side of sides) {
    const station = side === 1 ? 'Port' : 'Starboard'
    for (let i = -1; i < outerStations.length; i++) {
      const tank = i === -1
      const loaded = tank || i % 2 === 0
      const z = side * (tank ? tankStation : outerStations[i])
      const [le, te] = section(wing, abs(z))
      // Only a shallow aft stagger across the six stations. The long
      // inner carrier projects forward of the leading edge.
      const x = tank ? le + 0.695 : 3.733 + i * 0.018
      const w = tank ? 1.313 : 0.574
      const ll = foil(wing, (x - le) / (te - le), abs(z), -1)[1]
      const h = ll - (tank ? 0.322 : 0.216)
      const rack = new T.Group()
      const { mesh, block, rod } = workshop(rack)
      const group = new T.Group()
      group.name =
        station + (tank ? ' auxiliary tank' : loaded ? ' bomb ' + (i / 2 + 1) : ' empty rack ' + (i + 1))
      root.add(group)
      const d = tank ? 0.153 : 0.079
      // Swept pylon top conforms to the wing, lower lugs above the store.
      mesh(
        grid(
          20,
          28,
          (u, v) => {
            const a = tau * v
            const f = (t: number) => Math.sign(t) * abs(t) ** 0.553
            const span = tank ? 0.561 + 0.067 * u : 0.595 - 0.073 * u
            const px = x + w * span * f(cos(a)) - (tank ? 0.429 * u - 0.082 : 0.034)
            const y = foil(wing, max(0, (px - le) / (te - le)), abs(z), -1)[1] + 0.026
            return [px, y + (h - y) * u, z + d * f(sin(a)) * 0.5, u, v]
          },
          true,
        ),
        white,
      )
      block([x - (tank ? 0.347 : 0.034), h + 0.012, z], [w * (tank ? 1.254 : 1.04), 0.033, d], white, 0.009)
      for (const t of [-1, 1]) {
        const xx = x - 0.035 + t * 0.291 * w
        rod([xx, h + 0.036, z - 0.048], [xx, h + 0.036, z + 0.048], 0.026, steel)
        for (const e of sides) {
          rod([xx, h + 0.036, z + 0.024 * e], [xx, h - 0.061, z + 0.086 * e], 0.021, steel, 0.015)
          rod([xx, h - 0.069, z + 0.082 * e], [xx, h - 0.049, z + 0.091 * e], 0.022, dark)
        }
      }
      assemble(group, rack, 1)
      if (loaded) {
        // Keep the entire store separate from the pylon and its sway braces.
        const store = new T.Group()
        store.name = tank ? 'Auxiliary fuel tank' : '500 lb GP bomb'
        group.add(store)
        const parts = new T.Group()
        const { mesh, rod } = workshop(parts)
        const y = h - (tank ? 0.384 : 0.174)
        const start = x - (tank ? 1.546 : 1.034)
        const rows = tank
          ? [
              [0, 0],
              [0.008, 0.034],
              [0.043, 0.088],
              [0.165, 0.162],
              [0.565, 0.258],
              [1.212, 0.347],
              [1.663, 0.364],
              [2.134, 0.344],
              [2.786, 0.259],
              [3.239, 0.172],
              [3.613, 0.099],
              [3.798, 0],
            ]
          : [
              [0, 0.026],
              [0.105, 0.075],
              [0.297, 0.114],
              [0.639, 0.135],
              [1.432, 0.136],
              [1.607, 0.121],
              [1.928, 0.062],
              [2.116, 0.048],
              [2.126, 0],
            ]
        mesh(
          grid(
            43,
            32,
            (u, v) => {
              const dist = spread(u) * rows.at(-1)![0],
                r = section(rows, dist)[0]
              return [
                start + dist,
                y + r * cos(tau * v),
                z + r * sin(tau * v),
                dist / (tank ? 3.811 : 2.4),
                v,
              ]
            },
            true,
          ),
          tank ? enamel : bomb,
        )
        if (!tank) {
          rod([start - 0.038, y, z], [start + 0.025, y, z], 0.019, steel, 0.026)
          for (let j = 0; j < 4; j++) {
            const a = ((j + 0.5) * PI) / 2
            const at = (u: number, v: number, t: number): P => [
              start + 1.624 + 0.281 * v + (0.541 - 0.281 * v) * u,
              y + (0.052 + 0.155 * v) * cos(a) + t * sin(a),
              z + (0.052 + 0.155 * v) * sin(a) - t * cos(a),
            ]
            for (const e of sides)
              mesh(
                grid(2, 2, (u, v) => [...at(u, v, 0.005 * e), u, v], e < 0),
                olive,
              )
            for (const u of [0, 1]) rod(at(u, 0, 0), at(u, 1, 0), 0.006, olive)
            rod(at(0, 1, 0), at(1, 1, 0), 0.006, olive)
          }
        }
        assemble(store, parts, 1)
      }
      if (!tank) {
        // Pivot the complete rack and its load at the wing attachment.
        const tilt = -side * Math.atan(0.054)
        group.rotation.x = tilt
        group.position.set(0, ll * (1 - cos(tilt)) + z * sin(tilt), z * (1 - cos(tilt)) - ll * sin(tilt))
      }
    }
  }
}

export function buildSkyraider() {
  const root = new T.Group()
  root.name = 'Douglas A-1H Skyraider • AK 409 • VA-176'
  root.position.x = -length / 2
  airframe(root)
  propeller(root)
  const parts = new T.Group()
  powerplant(parts)
  fittings(parts)
  assemble(root, parts, 1)
  aerials(root)
  stores(root)
  cockpit(root)
  return root
}
