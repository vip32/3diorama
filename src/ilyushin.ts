import { flightKit } from './flightKit'
import * as T from 'three'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { canopyFrames } from './canopy'
import { crewStation, instruments } from './instruments'
import { exhaustBank } from './radialInlinePiston'
import { armouredShell, stormWing, stabiliser, nacelle, ilSpinner, intake, lowerBlue } from './vvs'

const tau = Math.PI * 2
const sides = [1, -1]
const signed = (a: number, p: number) => Math.sign(a) * Math.abs(a) ** p

// Stations in metres aft of the spinner. Top, bottom, half-width and
// exponent describe a rounded rectangle at the armour and an oval aft.
const body = [
  [0.61, 0.349, -0.385, 0.37, 1],
  [0.668, 0.371, -0.45, 0.391, 0.91],
  [1.112, 0.417, -0.542, 0.462, 0.814],
  [1.759, 0.487, -0.62, 0.478, 0.735],
  [2.28, 0.537, -0.654, 0.498, 0.7],
  [2.821, 0.637, -0.698, 0.554, 0.687],
  [3.336, 0.778, -0.742, 0.574, 0.729],
  [3.52, 0.796, -0.744, 0.571, 0.71],
  [3.879, 0.492, -0.737, 0.555, 0.516],
  [4.689, 0.479, -0.67, 0.544, 0.51],
  [5.776, 0.48, -0.564, 0.517, 0.532],
  [6.061, 0.668, -0.513, 0.506, 0.803],
  [6.63, 0.661, -0.45, 0.489, 0.892],
  [7.573, 0.653, -0.329, 0.46, 0.974],
  [8.704, 0.646, -0.126, 0.419, 0.963],
  [9.136, 0.632, 0.058, 0.343, 0.9],
  [10.021, 0.603, 0.162, 0.213, 0.987],
  [10.763, 0.468, 0.214, 0.127, 1],
  [11.397, 0.374, 0.279, 0.062, 1],
  [11.555, 0.337, 0.293, 0.022, 1],
]
const fin = [
  [8.699, 0.581, 0.412, 0.101],
  [9.027, 0.722, 0.402, 0.138],
  [9.384, 1.304, 0.395, 0.151],
  [9.922, 2.025, 0.363, 0.149],
  [10.101, 2.13, 0.345, 0.148],
  [10.348, 2.222, 0.303, 0.14],
  [10.686, 2.122, 0.286, 0.117],
  [10.931, 1.759, 0.279, 0.094],
  [11.301, 0.677, 0.28, 0.053],
  [11.574, 0.332, 0.31, 0.006],
]
const duct = [
  [0.812, 0.503, 0.302, 0.228, 0.62],
  [1.016, 0.548, 0.311, 0.284, 0.606],
  [2.137, 0.681, 0.386, 0.362, 0.579],
  [2.785, 0.764, 0.501, 0.406, 0.588],
  [3.42, 0.797, 0.706, 0.33, 0.79],
]
const pod = [
  [2.208, -0.343, -0.346, 0.002],
  [2.229, -0.294, -0.419, 0.082],
  [2.292, -0.229, -0.525, 0.149],
  [2.427, -0.154, -0.616, 0.241],
  [2.708, -0.146, -0.735, 0.306],
  [3.301, -0.196, -0.775, 0.307],
  [3.856, -0.236, -0.743, 0.297],
  [4.523, -0.317, -0.593, 0.222],
  [5.143, -0.338, -0.402, 0.052],
  [5.221, -0.359, -0.369, 0.007],
]
// Straight outer panels with a lightly swept leading edge, not the later
// swept-back planform. Each station gives the two edges, datum and depth.
const wing = [
  [0, 2.248, 6.439, -0.305, 0.642],
  [0.454, 2.275, 6.277, -0.304, 0.631],
  [0.567, 2.283, 6.079, -0.299, 0.621],
  [0.883, 2.307, 5.935, -0.296, 0.594],
  [1.705, 2.394, 5.735, -0.292, 0.547],
  [2.092, 2.431, 5.627, -0.292, 0.525],
  [2.206, 2.444, 5.601, -0.288, 0.51],
  [3.842, 2.703, 5.333, -0.166, 0.404],
  [5.924, 3.012, 4.987, -0.011, 0.252],
  [6.557, 3.096, 4.79, 0.042, 0.198],
  [6.953, 3.196, 4.564, 0.074, 0.144],
  [7.204, 3.382, 4.256, 0.093, 0.092],
  [7.3, 3.702, 3.775, 0.101, 0.006],
]
const tail = [
  [0, 8.48, 11.413, 0.302, 0.219],
  [0.412, 8.862, 11.29, 0.306, 0.202],
  [2.129, 9.791, 10.96, 0.307, 0.137],
  [2.362, 9.946, 10.824, 0.307, 0.102],
  [2.485, 10.338, 10.465, 0.307, 0.006],
]

const rails = [3.414, 3.913]
function railPosition(t: number) {
  const [le, , y, depth] = section(wing, t)
  return { le, y, depth, by: y - depth * 0.51 - 0.089 }
}

// Straight-wing two-seater. Each pair hangs from the two existing rails,
// with the fins clear of the lower flange at the back of the channel.
export function addIl2Rockets(root: T.Group) {
  const green = paint('#4b503b', 0.59, 0.34)
  const steel = paint('#635f54', 0.48, 0.64)
  const soot = paint('#262522')
  const rocket = new T.Group()
  rocket.name = 'RS-82'
  const { rod, mesh, block } = workshop(rocket)
  const profile = [
    [0, 0.005],
    [0.036, 0.023],
    [0.106, 0.041],
    [0.19, 0.041],
    [0.56, 0.041],
    [0.593, 0.03],
  ]
  mesh(
    grid(32, 24, (u, v) => {
      const x = u * 0.593
      const r = section(profile, x)[0]
      return [x, r * Math.sin(tau * v), r * Math.cos(tau * v), u, v]
    }),
    green,
  )
  rod([-0.009, 0, 0], [0.018, 0, 0], 0.005, steel, 0.014)
  rod([0.589, 0, 0], [0.612, 0, 0], 0.03, steel, 0.035)
  rod([0.612, 0, 0], [0.613, 0, 0], 0.026, soot)
  for (const x of [0.17, 0.41]) {
    rod([x - 0.009, 0, 0], [x + 0.009, 0, 0], 0.042, steel)
    block([x, 0.048, 0], [0.043, 0.021, 0.023], steel, 0.003)
  }
  for (let i = 0; i < 4; i++) {
    const fin = mesh(
      grid(2, 2, (u, v) => [0.443 + u * 0.152 + v * (0.058 - u * 0.047), 0.035 + v * 0.065, 0, u, v]),
      green,
    )
    fin.rotation.x = ((i + 0.5) * tau) / 4
  }
  for (const t of rails)
    for (const s of sides) {
      const { le, by } = railPosition(t)
      const store = rocket.clone()
      store.position.set(le + 0.869, by - 0.117, s * t)
      root.add(store)
    }
}

export function buildIl2() {
  const plane = new T.Group()
  plane.name = 'Ilyushin Il-2 · Kursk'
  plane.position.x = -4.82
  const { mesh, rod, tube, block, oval, fairing } = workshop(plane)
  const green = paint('#545936', 0.49, 0.18),
    charcoal = paint('#272a24', 0.52, 0.19),
    grey = paint('#535851', 0.44, 0.32)
  const steel = paint('#8a8b83', 0.36, 0.71),
    dark = paint('#141715', 0.51, 0.34),
    carbon = paint('#0c0e0d', 0.87, 0.02)
  const blue = paint(lowerBlue, 0.48, 0.16),
    rubber = paint('#23221e', 0.86, 0.02)
  const white = paint('#e2e0cc', 0.69, 0.035),
    red = paint('#ac2e1d'),
    metal = paint('#454745', 0.33, 0.79)
  const gearPaint = nacelle()
  const topTail = stabiliser(true),
    bottomTail = stabiliser(false)
  function loft(rows: number[][], side: number, m: T.Material, name: string, steps: number) {
    const start = rows[0][0],
      len = rows.at(-1)![0] - start
    const part = mesh(
      grid(
        steps,
        40,
        (u, v) => {
          const x = start + len * u,
            [hi, lo, w, k = 0.857] = section(rows, x),
            a = Math.PI * v
          const y = (hi + lo + (hi - lo) * signed(Math.cos(a), k)) * 0.5
          const z = side * w * Math.sin(a) ** k
          // The armour shell continues below the two cockpit wells.
          if (rows === body && x > 3.75 && x < 5.78 && v < 0.5 && Math.abs(z) < 0.3)
            return [x, 0.082, z, x / 11.6, (2.4 - y) / 3.4]
          if (rows === duct) return [x, y, z, (x - 0.812) / 2.608, side > 0 ? v : 1 - v]
          return rows === pod
            ? [x, y, z, (x - 2.16) / 3.11, (0.155 - y) / 1.2]
            : [x, y, z, x / 11.6, (2.4 - y) / 3.4]
        },
        side > 0,
      ),
      m,
    )
    part.name = name
    return part
  }
  for (const s of sides) {
    const m = armouredShell(s)
    loft(body, s, m, 'Armour shell and rear fuselage', 254)
    loft(fin, s, m, 'Fin and fabric rudder', 89)
    // Seat all three hinges on the taper of the fin, including the thin cap.
    const [top, bottom, width] = section(fin, 10.36)
    for (const y of [0.758, 1.317, 1.963]) {
      const t = (2 * y - top - bottom) / (top - bottom)
      const z = width * (1 - Math.abs(t) ** (2 / 0.857)) ** (0.857 / 2)
      block([10.36, y, z * s], [0.064, 0.047, 0.021], metal, 0.006).name = 'Rudder hinge'
    }
    // Undercarriage retracted into the projecting centre-section fairings.
    const z = 1.727 * s
    for (const side of sides) {
      loft(pod, side, gearPaint, 'Undercarriage fairing', 57).position.z = z
      tube(
        [
          [2.442, -0.59, z + 0.12 * side],
          [2.981, -0.733, z + 0.13 * side],
          [3.707, -0.729, z + 0.127 * side],
          [4.408, -0.615, z + 0.086 * side],
        ],
        0.009,
        grey,
      )
    }
    oval([3.664, -0.746, z], [0.394, 0.04, 0.143], carbon)
    const tyreCentre: P = [3.668, -0.473, z]
    // Both main-wheel sizes used a 260 mm wide tyre. Keep this early
    // aircraft's diameter and alter the section independently.
    const wheel = mesh(new T.TorusGeometry(0.309, 0.098, 20, 56), rubber, tyreCentre)
    wheel.name = 'Retracted wheel'
    wheel.scale.z = 0.13 / 0.098
    for (let j = -1; j < 2; j++)
      mesh(new T.TorusGeometry(0.401 - Math.abs(j) * 0.003, 0.006, 6, 56), carbon, [
        tyreCentre[0],
        tyreCentre[1],
        z + j * 0.033,
      ])
    // Hinges along the split fairing doors and small inspection covers.
    for (const x of [2.846, 3.216, 3.709, 4.13]) {
      const [hi, lo, w] = section(pod, x)
      block([x, (hi + lo) * 0.5 - 0.105, z + s * (w - 0.027)], [0.085, 0.024, 0.024], grey, 0.008)
    }
    // The fixed tailwheel fork emerges from a short fairing below the elevators.
    const pivot: P = [11.002, 0.184, 0.105 * s]
    const elbow: P = [11.06, 0.035, 0.111 * s]
    rod(pivot, elbow, 0.032, grey, 0.026)
    rod([10.818, 0.201, 0.064 * s], elbow, 0.021, metal, 0.016)
    rod(elbow, [11.166, -0.062, 0.104 * s], 0.025, grey, 0.022).name = 'Tailwheel fork'
    oval(elbow, [0.031, 0.032, 0.027], steel)
  }
  oval([10.771, 0.256, 0], [0.358, 0.104, 0.127], blue).name = 'Tailwheel fairing'
  rod([11.002, 0.184, -0.119], [11.002, 0.184, 0.119], 0.033, metal)
  const tailTyre = mesh(new T.TorusGeometry(0.149, 0.061, 16, 40), rubber, [11.166, -0.062, 0])
  tailTyre.name = 'Tailwheel tyre'
  tailTyre.scale.z = 0.075 / 0.061
  rod([11.166, -0.062, -0.081], [11.166, -0.062, 0.081], 0.097, green, 0.097, 32)
  rod([11.166, -0.062, -0.119], [11.166, -0.062, 0.119], 0.041, steel)

  const lampZ = 4.027
  const [lampX, , lampY] = section(wing, lampZ)
  const starboard = paint('#226e53', 0.18, 0.2)
  const lampCover = new T.MeshPhysicalMaterial({
    color: '#dae3e1',
    transparent: true,
    opacity: 0.23,
    roughness: 0.09,
    clearcoat: 1,
    depthWrite: false,
  })

  // The aileron sits behind a narrow, recessed hinge line. Sample both
  // skins at matching span stations so ribs and camouflage line up.
  function airfoil(rows: number[][], s: number, upper: number, skin: T.Material) {
    const main = rows === wing,
      span = rows.at(-1)![0]
    const point = (u: number, z: number): P => {
      const [le, te, y, h] = section(rows, z),
        x = le + u * (te - le)
      const thick =
        5 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4)
      const camber = (main ? 0.036 : 0.008) * Math.sin(u * Math.PI)
      const taper = 1 - T.MathUtils.smoothstep(z, span - 0.065, span)
      const hinge = main ? te - 0.454 : 10.407
      const groove = main && (z < 3.839 || z > 6.863) ? 0 : 0.009 * Math.exp(-(((x - hinge) / 0.019) ** 2))
      // Turn the root up into the armoured hull instead of an abrupt seam.
      const fillet =
        main && upper > 0
          ? 0.191 * (1 - T.MathUtils.smoothstep(z, 0.392, 0.88)) ** 2 * Math.sin(u * Math.PI) ** 0.65
          : 0
      return [
        x,
        y + fillet + (camber * h + (h * thick - groove) * upper) * taper - (main ? 0.047 * u : 0),
        s * z,
      ]
    }
    const chord = (u: number) => (1 - Math.cos(Math.PI * u)) * 0.5
    // The wooden-wing White Arrow has rounded corners to the port light.
    // Both halves of the cover meet the skin on the same perimeter.
    const lampSpan = (v: number) => lampZ - 0.144 * Math.cos(Math.PI * v)
    const cut = (v: number) => (9 / 68) * Math.sqrt(Math.sin(Math.PI * v))
    function panel(count: number, station: (v: number) => number, opening = false) {
      mesh(
        grid(
          main ? 68 : 40,
          count,
          (u, v) => {
            const z = station(v)
            // Return to the regular chord stations ahead of the spar.
            const shift = opening ? cut(v) * Math.max(0, 1 - u * 4) : 0
            const [x, y, t] = point(chord(u + shift), z)
            return [x, y, t, main ? (x - 2.02) / 4.4 : (x - 8.55) / 3, z / (main ? 7.3 : 2.55)]
          },
          s === upper,
        ),
        skin,
      ).name = main ? 'Straight wing' : 'Tailplane and elevator'
    }
    if (main && s > 0) {
      panel(72, (v) => lampSpan(0) * v)
      panel(20, lampSpan, true)
      panel(66, (v) => span - (span - lampSpan(1)) * (1 - v) ** 1.285)
      const cover = (u: number, v: number) => point(chord(u * cut(v)), lampSpan(v))
      mesh(
        grid(9, 20, (u, v) => [...cover(u, v), u, v], upper > 0),
        lampCover,
      ).name = 'Landing light cover'
      tube(
        Array.from({ length: 21 }, (_, i) => cover(1, i / 20)),
        0.005,
        metal,
      )
      mesh(
        grid(
          2,
          20,
          (u, v) => {
            const [x, y, z] = cover(1, v)
            const centre = section(wing, z)[2]
            return [u === 0 ? x : lampX + 0.178, u === 1 ? centre : y, z, u, v]
          },
          upper < 0,
        ),
        dark,
      )
    } else panel(main ? 142 : 46, (v) => span * (1 - (1 - v) ** 1.285))

    if (main) {
      // Separate upper and lower position lights inboard of the curved tip.
      const [x, y, z] = point(0.453, 6.969)
      oval([x, y, z], [0.087, 0.021, 0.064], metal)
      oval([x, y + upper * 0.019, z], [0.047, 0.027, 0.033], s > 0 ? red : starboard)
      // Short projecting tabs and their linkage on the inner ailerons.
      const tabPoint = (z: number, u: number): P => {
        const [le, te] = section(wing, z)
        if (u === 0) return point(1 - 0.042 / (te - le), z)
        const [x, y, t] = point(1, z)
        const offset = u * 0.096 - 0.042
        return [x + offset, y - 0.12 * offset + upper * 0.008 * (1 - u), t]
      }
      mesh(
        grid(
          2,
          8,
          (u, v) => {
            const [x, y, z] = tabPoint(3.895 + 0.567 * v, u)
            return [x, y, z, (x - 2.02) / 4.4, Math.abs(z) / 7.3]
          },
          s === upper,
        ),
        skin,
      ).name = 'Aileron tab'
      const tabZ = 4.177
      const [le, te] = section(wing, tabZ)
      const anchor = (d: number) => point(1 - d / (te - le), tabZ)
      const horn = tabPoint(tabZ, 0.5)
      horn[1] += upper * 0.063
      rod(anchor(0.055), horn, 0.012, grey, 0.007)
      rod(horn, anchor(0.558), 0.005, metal)
      if (upper < 0) {
        for (const t of [4.04, 5.26, 6.631]) {
          const [a, b] = section(wing, t)
          const skinAt = (d: number) => point(1 - d / (b - a), t)
          const pivot = skinAt(0.454)
          pivot[1] -= 0.056
          rod(skinAt(0.586), pivot, 0.017, grey, 0.013)
          rod(pivot, skinAt(0.262), 0.012, steel, 0.009)
          oval(pivot, [0.02, 0.019, 0.026], grey)
        }
      }
    }
    const from = main ? 3.846 : 0.319,
      to = main ? 6.86 : 2.44
    const hingePoint = (z: number): P => {
      const [le, te] = section(rows, z)
      return point(((main ? te - 0.454 : 10.407) - le) / (te - le), z)
    }
    tube(
      Array.from({ length: 36 }, (_, i) => hingePoint(from + ((to - from) * i) / 35)),
      0.009,
      dark,
    )
    for (const z of [from, to]) {
      const [le, te] = section(rows, z)
      const fraction = (hingePoint(z)[0] - le) / (te - le)
      tube(
        Array.from({ length: 10 }, (_, i) => point(fraction + ((1 - fraction) * i) / 9, z)),
        0.005,
        metal,
      )
    }
  }
  const leadingEdge = (z: number) => section(wing, z)[0]
  for (const s of sides) {
    const upperWing = stormWing(s, true, leadingEdge)
    for (const face of sides) {
      airfoil(wing, s, face, face > 0 ? upperWing : stormWing(s, false, leadingEdge))
      airfoil(tail, s, face, face > 0 ? topTail : bottomTail)
    }
    // Cannon fairings, shallow gun ports, pitot and empty underwing rails.
    const z = 2.756 * s
    fairing([2.684, -0.247, z], [0.336, 0.108, 0.096], upperWing, [2.02, 4.4, 7.3])
    rod([1.793, -0.249, z], [2.475, -0.249, z], 0.024, metal, 0.044, 28)
    rod([1.785, -0.249, z], [1.899, -0.249, z], 0.036, dark, 0.034, 24)
    rod([1.781, -0.249, z], [1.786, -0.249, z], 0.022, carbon)
    rod([2.429, -0.274, 2.304 * s], [2.61, -0.274, 2.304 * s], 0.034, metal)
    rod([2.427, -0.274, 2.304 * s], [2.432, -0.274, 2.304 * s], 0.021, carbon)
    for (const t of rails) {
      const { le, y, depth, by } = railPosition(t)
      for (const d of [0.382, 1.02]) rod([le + d, y - depth * 0.285, t * s], [le + d, by, t * s], 0.026, grey)
      block([le + 0.719, by, t * s], [1.208, 0.037, 0.081], grey, 0.005)
      block([le + 0.719, by - 0.033, t * s], [1.193, 0.041, 0.039], metal, 0.004)
      block([le + 0.719, by - 0.054, t * s], [1.19, 0.012, 0.082], dark, 0.002)
    }
  }
  rod([1.913, -0.163, -3.804], [2.796, -0.163, -3.804], 0.012, steel, 0.018)
  rod([2.26, -0.163, -3.804], [2.731, -0.163, -3.804], 0.025, grey)
  // FS-155, technical description book 2, fig. 82. Swivel the complete
  // assembly at its clamp ring, 11.5 degrees to port and 3.5 down.
  const lamp = new T.Group()
  lamp.name = 'FS-155 landing light'
  lamp.position.set(lampX + 0.091, lampY, lampZ)
  lamp.rotation.set(0, T.MathUtils.degToRad(11.5), T.MathUtils.degToRad(3.5), 'YXZ')
  plane.add(lamp)
  const fitting = workshop(lamp)
  const reflector = paint('#cbd2c8', 0.146, 0.78)
  fitting.mesh(
    grid(
      9,
      32,
      (u, v) => [0.059 * (1 - u * u), u * 0.076 * Math.cos(tau * v), u * 0.076 * Math.sin(tau * v), u, v],
      true,
    ),
    reflector,
  ).name = 'Landing light reflector'
  fitting.oval([0.028, 0, 0], [0.034, 0.018, 0.018], white)
  for (const x of [0, 0.008])
    fitting.mesh(new T.TorusGeometry(0.076, 0.0045, 8, 48), metal, [x, 0, 0]).rotation.y = Math.PI / 2
  for (const side of sides) {
    const z = side * 0.078
    fitting.block([0.005, 0, z], [0.021, 0.03, 0.012], grey, 0.003)
    fitting.rod([0.005, 0, z], [0.005, 0, z + side * 0.011], 0.007, steel, 0.006, 8)
    // Both arms seat in the fixed housing behind the tilted reflector.
    const pivot = new T.Vector3(0.005, 0, z).applyQuaternion(lamp.quaternion).add(lamp.position)
    rod(pivot.toArray(), [lampX + 0.179, lampY, lampZ + side * 0.058], 0.007, grey).name = 'Lamp bracket'
  }

  // Dorsal inlet feeds the recessed cooler. The rolled edge and dark
  // recessed face remain visible between the spinner and engine covers.
  const scoopPaint = intake()
  for (const s of sides) loft(duct, s, scoopPaint, 'Dorsal air scoop', 63)
  block([0.808, 0.419, 0], [0.016, 0.169, 0.421], dark, 0.034)
  block([0.795, 0.434, 0], [0.017, 0.11, 0.375], carbon, 0.035)
  for (let j = -8; j < 9; j++) rod([0.786, 0.392, j * 0.021], [0.786, 0.476, j * 0.021], 0.003, metal)
  for (const s of sides) {
    tube(
      [
        [0.793, 0.381, s * 0.216],
        [0.822, 0.441, s * 0.234],
        [0.872, 0.5, s * 0.172],
        [0.901, 0.515, 0],
      ],
      0.013,
      grey,
    )
    // Split steel facing over the cowl edges, fitted around the roots
    // of the six welded pipes (1943 technical description, book 2, §2).
    const cheek = (x: number, y: number, d: number): P => {
      const [high, low, w, k] = section(body, x)
      const c = signed((2 * y - high - low) / (high - low), 1 / k)
      return [x, y, s * (w * (1 - c * c) ** (k * 0.5) + d)]
    }
    const cutout = (x: number) => {
      const offset = x - 1.257 - 0.169 * T.MathUtils.clamp(Math.round((x - 1.257) / 0.169), 0, 5)
      return Math.sqrt(Math.max(0.004 ** 2, 0.057 ** 2 - offset ** 2))
    }
    for (const half of sides) {
      const edge = (u: number, v: number, d: number): P => {
        const x = 1.149 + 1.068 * u
        const reach = cutout(x)
        return cheek(x, 0.178 + half * (reach + v * (0.082 - reach)), d)
      }
      mesh(
        grid(108, 4, (u, v) => [...edge(u, v, 0.0045), u, v], s !== half),
        metal,
      ).name = 'Split steel exhaust facing'
      for (const v of [0, 1])
        mesh(
          grid(108, 1, (u, t) => [...edge(u, v, t * 0.0045), u, t]),
          metal,
        )
      for (let i = 0; i < 7; i++) {
        const x = 1.1725 + i * 0.169,
          y = 0.178 + half * 0.065
        rod(cheek(x, y, 0.003), cheek(x, y, 0.006), 0.005, steel, 0.004, 8)
      }
    }
    mesh(
      grid(48, 6, (u, v) => [...cheek(1.149 + u * 1.068, 0.178 + 0.146 * (v - 0.5), 0.0025), u, v], s < 0),
      carbon,
    )
    // The upper return follows the facing, including the tighter
    // curvature at its forward end, and folds back onto the skin.
    tube(
      [
        cheek(1.149, 0.258, -0.002),
        ...Array.from({ length: 13 }, (_, i) => cheek(1.151 + 0.0885 * i, 0.258, 0.005)),
        cheek(2.217, 0.258, -0.002),
      ],
      0.006,
      steel,
    ).name = 'Upper exhaust facing edge'
    for (let j = 0; j < 5; j++)
      block([1.249 + 0.237 * j, -0.076, s * (0.461 + 0.008 * j)], [0.069, 0.037, 0.019], metal, 0.005)
    for (let j = 0; j < 3; j++)
      block([2.53 + j * 0.056, 0.158, 0.53 * s], [0.029, 0.141, 0.032], dark).rotation.z = 0.21
  }
  exhaustBank(plane, 'AM-38F')
  // Starboard screened intake and ventral cooler with individual louvers.
  oval([2.011, -0.302, -0.537], [0.395, 0.152, 0.147], charcoal)
  block([1.897, -0.305, -0.652], [0.388, 0.17, 0.041], dark)
  for (let j = 0; j < 8; j++) block([1.746 + j * 0.043, -0.313, -0.679], [0.01, 0.153, 0.008], steel)
  for (let j = 0; j < 4; j++) block([1.905, -0.377 + j * 0.041, -0.681], [0.361, 0.01, 0.01], grey)
  block([3.376, -0.782, 0], [0.792, 0.223, 0.702], blue, 0.046)
  block([2.986, -0.793, 0], [0.046, 0.137, 0.61], carbon)
  for (let j = -13; j <= 13; j++) block([2.957, -0.801, j * 0.021], [0.019, 0.133, 0.008], metal, 0.002)
  block([3.823, -0.859, 0], [0.38, 0.025, 0.646], blue).rotation.z = 0.138
  for (const x of [2.786, 3.111, 3.228]) {
    const arc: P[] = []
    for (let j = -12; j <= 12; j++) {
      const z = j * 0.03,
        k = x - 0.281 * (z / 0.36) ** 2
      const [hi, lo, w, t] = section(duct, k)
      arc.push([
        k,
        (hi + lo + (hi - lo) * Math.max(0, 1 - Math.abs(z / w) ** (2 / t)) ** (t * 0.5)) / 2 + 0.004,
        z,
      ])
    }
    tube(arc, 0.0053, white)
  }
  rod([2.682, 0.736, 0], [2.682, 0.913, 0], 0.011, dark, 0.007)
  oval([2.682, 0.911, 0], [0.014, 0.012, 0.011], steel)
  // Two open wells in the cockpit deck. The gunner sits behind the
  // pilot's armoured partition, with the rear of the hood cut short.
  for (const s of sides) {
    block([4.776, 0.49, s * 0.34], [2.043, 0.044, 0.15], carbon)
    block([4.776, 0.29, s * 0.275], [2.043, 0.367, 0.02], carbon, 0.004)
  }
  block([4.822, 0.49, 0], [0.421, 0.044, 0.535], carbon)
  block([4.115, 0.155, 0], [1.06, 0.02, 0.55], carbon, 0.004)
  block([5.504, 0.098, 0], [1.032, 0.02, 0.55], carbon, 0.004)
  rod([4.027, 0.165, -0.036], [4.027, 0.511, -0.036], 0.018, grey)
  rod([4.087, 0.394, 0.291], [4.087, 0.562, 0.291], 0.012, metal)
  const kit = flightKit('vvs')
  for (const x of [4.272, 5.368]) {
    const rear = x > 5
    const crew = crewStation(plane, kit, rear)
    crew.position.set(x, rear ? 0.431 : 0.475, 0)
    if (rear) crew.rotation.y = Math.PI
  }
  rod([4.027, 0.511, -0.036], [4.074, 0.714, -0.036], 0.018, grey)
  rod([4.057, 0.608, -0.036], [4.074, 0.723, -0.036], 0.024, dark)
  rod([4.078, 0.721, -0.036], [4.079, 0.727, -0.036], 0.009, red)
  rod([4.087, 0.562, 0.291], [4.067, 0.681, 0.212], 0.012, metal)
  rod([4.067, 0.681, 0.18], [4.067, 0.681, 0.259], 0.019, dark)
  instruments(plane, kit, [3.94, 0.668, 0])
  block([4.668, 0.727, 0], [0.074, 0.44, 0.735], green)
  block([4.669, 0.983, 0], [0.068, 0.235, 0.518], grey)
  block([4.867, 0.65, 0], [0.328, 0.304, 0.484], charcoal)
  for (let i = -2; i <= 2; i++) rod([4.995, 0.714, i * 0.086], [5.052, 0.714, i * 0.086], 0.026, metal)
  for (const s of sides) {
    tube(
      [
        [4.541, 0.528, s * 0.352],
        [4.897, 0.918, s * 0.119],
        [5.13, 0.53, s * 0.349],
      ],
      0.014,
      grey,
    )
    tube(
      [
        [4.649, 0.723, s * 0.202],
        [4.83, 0.832, s * 0.21],
        [5.095, 0.622, s * 0.291],
      ],
      0.009,
      dark,
    )
  }
  const hood = [
    [3.493, 0.592, 0.789, 0.39],
    [3.83, 0.533, 1.135, 0.478],
    [3.969, 0.524, 1.156, 0.485],
    [4.612, 0.514, 1.152, 0.485],
    [4.72, 0.503, 1.115, 0.463],
    [5.168, 0.505, 1.107, 0.457],
    [5.723, 0.507, 1.099, 0.437],
  ]
  function pane(x: number, v: number): P {
    const [base, top, w] = section(hood, x),
      t = Math.min(v, 1 - v)
    const [h, width] = section(
      [
        [0, 0, 1],
        [0.24, 0.767, 0.944],
        [0.31, 0.966, 0.81],
        [0.362, 1, 0.551],
        [0.5, 1.012, 0],
      ],
      t,
    )
    return [x, base + (top - base) * h, w * width * (v > 0.5 ? -1 : 1)]
  }
  const glass = new T.MeshPhysicalMaterial({
    color: '#8dadae',
    transparent: true,
    opacity: 0.225,
    roughness: 0.083,
    metalness: 0.27,
    clearcoat: 1,
    depthWrite: false,
  })
  mesh(
    grid(92, 64, (u, v) => [...pane(3.493 + 2.23 * u, v), u, v]),
    glass,
  ).name = 'Perspex hood'
  mesh(
    grid(18, 64, (u, v) => {
      const [x, y, z] = pane(4.264 + 0.35 * u, v)
      return [x, 0.51 + (y - 0.51) * 1.012, z * 1.014, u, v]
    }),
    green,
  ).name = 'Armoured canopy'
  canopyFrames(plane, kit, pane, (bar) => {
    for (const x of [3.51, 3.825, 3.949, 4.264, 4.609, 4.714, 5.161, 5.229, 5.715]) {
      bar((u) => [x, u], x === 3.825 || x === 4.609 || x === 5.161 ? 0.024 : 0.016)
    }
    for (const s of sides) {
      for (const v of [0.012, 0.239, 0.358]) {
        const start = v === 0.239 ? 3.815 : 3.532
        bar((u) => [start + (5.723 - start) * u, s > 0 ? v : 1 - v], v === 0.012 ? 0.024 : 0.013)
      }
    }
  })
  for (const s of sides) {
    block([4.166, 0.52, 0.479 * s], [0.851, 0.035, 0.038], green, 0.007)
    rod([3.835, 0.54, 0.483 * s], [4.503, 0.539, 0.483 * s], 0.009, steel)
    block([4.036, 0.594, 0.491 * s], [0.117, 0.027, 0.02], steel, 0.009)
    block([4.329, 0.881, 0.464 * s], [0.109, 0.021, 0.029], dark)
    for (const x of [4.304, 4.569])
      for (let i = 0; i < 5; i++) {
        const [a, y, z] = pane(x, 0.043 + i * 0.04)
        oval([a, y, z * 1.018 * s], [0.005, 0.005, 0.005], steel)
      }
  }
  // Rear flexible mount, sight, and ammunition box.
  rod([5.569, 0.631, -0.213], [5.752, 0.704, -0.046], 0.013, dark)
  rod([5.569, 0.631, -0.256], [5.569, 0.631, -0.185], 0.018, metal)
  rod([5.564, 0.618, 0.031], [5.688, 0.726, 0.039], 0.017, metal)
  rod([5.712, 0.619, 0.319], [5.712, 0.619, -0.319], 0.023, metal)
  block([5.871, 0.719, 0], [0.449, 0.102, 0.107], metal)
  block([5.822, 0.695, 0.126], [0.216, 0.143, 0.122], green)
  rod([5.981, 0.739, 0], [6.633, 0.753, 0], 0.028, dark, 0.018, 24)
  rod([6.536, 0.751, 0], [6.631, 0.753, 0], 0.022, metal, 0.03)
  rod([6.63, 0.753, 0], [6.633, 0.753, 0], 0.019, carbon)
  for (const s of sides) rod([5.744, 0.711, 0.044 * s], [5.598, 0.566, 0.142 * s], 0.019, dark)
  rod([5.838, 0.76, -0.044], [5.844, 0.861, -0.093], 0.006, metal)
  mesh(new T.TorusGeometry(0.051, 0.003, 6, 36), metal, [5.844, 0.87, -0.093]).rotation.y = Math.PI / 2
  rod([5.159, 1.065, 0], [5.142, 1.554, 0], 0.035, green, 0.012)
  // The aerial ends on the fixed fin, below the forward-projecting weight
  // on the rudder. Keep the two separate even when viewed in profile.
  const wire = (x: number): P => [x, 1.553 + 0.121 * (x - 5.142), 0]
  rod(wire(5.142), wire(10.143), 0.0035, metal, 0.0035, 6)
  oval(wire(10.143), [0.029, 0.016, 0.016], metal)
  rod(wire(7.184), [7.255, 0.666, 0], 0.0028, dark, 0.0028, 6)
  oval([7.255, 0.663, 0], [0.033, 0.023, 0.023], metal)
  for (const x of [5.326, 10.035]) oval(wire(x), [0.043, 0.009, 0.009], white).rotation.z = Math.atan(0.121)
  rod([10.36, 2.19, 0], [10.36, 2.244, 0], 0.018, metal, 0.012)
  rod([10.36, 2.244, 0], [10.12, 2.244, 0], 0.012, white, 0.01)
  oval([10.105, 2.244, 0], [0.073, 0.029, 0.031], white).name = 'Rudder mass balance'
  rod([11.49, 0.315, 0], [11.572, 0.315, 0], 0.031, blue, 0.023)
  oval([11.573, 0.315, 0], [0.018, 0.016, 0.016], white)
  oval([11.572, 0.315, 0], [0.028, 0.022, 0.022], lampCover).name = 'Tail position light'

  const spinner = [
    [0, 0.002],
    [0.066, 0.062],
    [0.302, 0.237],
    [0.487, 0.327],
    [0.61, 0.353],
  ]
  mesh(
    grid(55, spinnerSides, (u, v) => {
      const x = 0.61 * u,
        r = section(spinner, x)[0]
      return [x, r * Math.sin(tau * v), r * Math.cos(tau * v), u, v]
    }),
    ilSpinner(),
  ).name = 'Spinner'
  rod([0.602, 0, 0], [0.636, 0, 0], 0.353, dark, 0.356, 84)
  const prop = new T.Group()
  prop.name = 'Propeller'
  plane.add(prop)
  const blade = [
    [0.293, 0.068, 0.054],
    [0.54, 0.09, 0.049],
    [0.87, 0.128, 0.03],
    [1.381, 0.115, 0.019],
    [1.69, 0.085, 0.011],
    [1.781, 0.052, 0.007],
    [1.8, 0.002, 0.001],
  ]
  const w = workshop(prop)
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3 + 0.485,
      sn = Math.sin(a),
      cs = Math.cos(a)
    const local = (r: number, z = 0): P => [0.463, r * cs - z * sn, r * sn + z * cs]
    w.rod(local(0.257), local(0.398), 0.09, metal, 0.081, 28)
    w.mesh(
      grid(
        47,
        24,
        (u, v) => {
          const r = 0.293 + 1.507 * u,
            [b, h] = section(blade, r)
          const q = b * Math.cos(tau * v),
            n = h * Math.sin(tau * v),
            angle = 0.772 - 0.315 * r
          const [x, y, z] = local(
            r,
            0.017 * Math.sin(u * Math.PI) + q * Math.cos(angle) - n * Math.sin(angle),
          )
          return [x + q * Math.sin(angle) + n * Math.cos(angle), y, z, u, v]
        },
        true,
      ),
      dark,
    ).name = 'Propeller blade'
  }
  return plane
}
