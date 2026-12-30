import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { cockpit } from './f5aDetails'
import { bodyUV, freedomBody, freedomFin, freedomWing } from './f5aPaint'
import { duct, fin, foil, hull, length, opening, tail, wing } from './f5aShape'
import { externalStores } from './f5aStores'

const { PI, sin, cos, sqrt } = Math
const sides = [1, -1]
const tau = 2 * PI

// A flat splitter side at the mouth, blending to a circular tailpipe.
// Rake only the lip and the first few decimetres of the duct.
function inlet(x: number, v: number, s: number, scale = 1): P {
  const [inner, outer, top, bottom, k] = section(duct, x)
  const a = v * tau
  const z = inner + (outer - inner) * (k * 0.5 + (sin(a) < 0 ? k * 0.5 : 1 - k * 0.5) * sin(a))
  const centre = (inner + outer) * 0.5
  const sweep = (z - inner) * 0.72 * Math.max(0, 1 - (x - 6.08) / 0.57)
  return [
    x + sweep,
    (top + bottom + (top - bottom) * cos(a) * scale) * 0.5,
    s * (centre + (z - centre) * scale),
  ]
}
function intakes(root: T.Group, s: number, mat: T.Material) {
  const { mesh, block, rod } = workshop(root)
  const alloy = paint('#968e7c', 0.38, 0.67),
    throat = paint('#45433a', 0.67, 0.17),
    black = paint('#101211', 0.81)
  mesh(
    grid(
      145,
      76,
      (u, v) => {
        const [x, y, z] = inlet(6.08 + 7.86 * u, v, s)
        return [x, y, z, ...bodyUV(x, y, z)]
      },
      s > 0,
    ),
    mat,
  ).name = 'Area-ruled J85 nacelle'
  // The rolled front edge turns back on itself inside the intake.
  for (const [a, b, r, t, m] of [
    [0, -0.007, 1, 0.965, alloy],
    [-0.007, 0.014, 0.965, 0.919, alloy],
    [0.014, 0.21, 0.919, 0.89, throat],
    [0.21, 0.39, 0.89, 0.77, black],
    [0.39, 0.39, 0.77, 0, black],
  ] as const)
    mesh(
      grid(
        3,
        76,
        (u, v) => {
          const [x, y, z] = inlet(6.08, v, s, r + u * (t - r))
          return [x + a + (b - a) * u, y, z, u, v]
        },
        s < 0,
      ),
      m,
    )
  const splitter = paint('#42472b')
  mesh(
    grid(
      15,
      18,
      (u, v) => {
        const x = 5.998 + 0.079 * (v - 0.5) ** 2 * 4 + 0.58 * u
        const y = -0.257 + 0.481 * v + 0.052 * u * (2 * v - 1)
        const z = s * (0.555 + 0.009 * Math.sin(u * PI))
        return [x, y, z, ...bodyUV(x, y, z)]
      },
      s < 0,
    ),
    mat,
  ).name = 'Splitter plate'
  rod([6.019, -0.245, s * 0.557], [6.019, 0.205, s * 0.557], 0.009, splitter)
  for (const y of [-0.212, 0.177]) block([6.264, y, s * 0.544], [0.318, 0.012, 0.16], throat, 0.003)
  // Vents above the intake shoulder.
  for (let i = 0; i < 5; i++) {
    const x = 6.874 + i * 0.046
    const [, y, z] = inlet(x, 0.075, s)
    block([x, y, s * Math.abs(z)], [0.019, 0.012, 0.132], throat, 0.005).rotation.x = 0.32 * s
  }
}

function jets(root: T.Group) {
  const { mesh, rod, oval } = workshop(root)
  const steel = paint('#7c807d', 0.38, 0.74),
    carbon = paint('#181b1c', 0.76, 0.39),
    black = paint('#090807', 0.88),
    bronze = paint('#5f524a', 0.45, 0.67)
  const colours = ['#64615b', '#6c6860', '#6c6d68', '#5c5a57', '#726a61'].map((c) => paint(c, 0.4, 0.72))
  for (const s of sides) {
    const z = s * 0.308
    const point = (x: number, r: number, a: number): P => [x, r * cos(a), z + r * sin(a)]
    for (const [x1, x2, r1, r2, m] of [
      [13.903, 13.964, 0.299, 0.294, steel],
      [13.964, 14.026, 0.294, 0.284, bronze],
      [14.026, 14.05, 0.285, 0.283, steel],
      [14.04, 14.297, 0.279, 0.233, carbon],
      [14.3, 14.285, 0.235, 0.215, bronze],
      [14.285, 13.953, 0.215, 0.252, carbon],
    ] as const)
      mesh(
        grid(4, 80, (u, v) => [...point(x1 + (x2 - x1) * u, r1 + (r2 - r1) * u, tau * v), u, v], true),
        m,
      )
    rod([13.93, 0, z], [13.964, 0, z], 0.257, black, 0.255, 64)
    for (let i = 0; i < 20; i++) {
      const a = (i * tau) / 20
      mesh(
        grid(
          7,
          4,
          (u, v) => {
            const x = 14.038 + 0.27 * u
            return [...point(x, 0.286 - 0.05 * u + 0.003 * sin(PI * v), a + 0.305 * v), u, v]
          },
          true,
        ),
        colours[(i * 3 + Math.floor(i / 3)) % 5],
      ).name = 'J85 nozzle petal'
      rod(point(14.057, 0.284, a), point(14.273, 0.244, a), 0.006, bronze, 0.0028, 7)
      rod(point(14.023, 0.238, a), point(14.272, 0.214, a), 0.006, carbon, 0.002, 6)
      rod(point(13.969, 0.069, a), point(13.969, 0.222, a + 0.18), 0.006, carbon, 0.009, 6)
    }
    oval([13.966, 0, z], [0.068, 0.092, 0.092], carbon)
  }
}
// The NASA plan shows paired raised fairings beside the fin. The dark
// mouths and small side vents can also be seen on VNAF airframe 10515.
function aftFittings(root: T.Group, skins: T.Material[]) {
  const fittings = new T.Group()
  fittings.name = 'F-5A aft fuselage fittings'
  root.add(fittings)
  const { mesh, rod, block, oval } = workshop(fittings)
  const dark = paint('#181b19', 0.79)
  const alloy = paint('#777569', 0.43, 0.6)
  for (const [i, s] of sides.entries()) {
    // Surface coordinates follow the elliptical upper nacelle. Sink the
    // shoulders slightly into the skin and feather the back into the crown.
    const scoop = (u: number, v: number, scale = 1): P => {
      const angle = PI * v
      const x = 10.985 + 0.566 * u + 0.016 * cos(angle) ** 2
      const [inner, outer, top, bottom, k] = section(duct, x)
      const r = (1 - 0.4 * u) * scale
      const z = 0.316 - 0.081 * cos(angle) * r
      const t = (2 * (z - inner)) / ((outer - inner) * k) - 1
      const y = top - 0.5 * (top - bottom) * (1 - sqrt(1 - t * t))
      return [x, y - 0.007 + 0.064 * (1 - u) ** 1.55 * sin(angle) * scale, s * z]
    }
    mesh(
      grid(
        20,
        18,
        (u, v) => {
          const p = scoop(u, v)
          return [...p, ...bodyUV(...p)]
        },
        s > 0,
      ),
      skins[i],
    ).name = 'Dorsal nacelle scoop'
    mesh(
      grid(2, 18, (u, v) => [...scoop(0, v, 0.84 + 0.16 * u), u, v], s > 0),
      alloy,
    )
    mesh(
      grid(4, 18, (u, v) => [...scoop(0.048 * (1 - u), v, 0.84 * u), u, v], s > 0),
      dark,
    )
  }
  // Clear tail light in the trailing edge at the upper rudder break.
  const [, te] = section(fin, 1.56)
  rod([te - 0.053, 1.56, 0], [te + 0.009, 1.56, 0], 0.029, alloy, 0.02)
  oval([te + 0.011, 1.56, 0], [0.025, 0.017, 0.017], paint('#e4e6d6', 0.17, 0.26))
  // Slim drag chute housing above and between the J85s. The upper
  // surface extends aft of the rudder, with a separate closing plate.
  const housing = paint('#42492f', 0.51)
  block([13.436, 0.313, 0], [1.028, 0.199, 0.186], housing, 0.047).name = 'Brake parachute housing'
  block([13.946, 0.317, 0], [0.021, 0.185, 0.176], dark, 0.01)
  block([13.96, 0.317, 0], [0.016, 0.171, 0.16], alloy, 0.007)
  for (const s of sides) rod([13.967, 0.248, 0.052 * s], [13.967, 0.27, 0.052 * s], 0.009, dark)
}
function surfaces(root: T.Group) {
  const { mesh } = workshop(root)
  for (const s of sides) {
    for (const rows of [wing, tail]) {
      const stab = rows === tail
      const a = rows[0][0],
        b = rows.at(-1)![0]
      const uv = (x: number, z: number): [number, number] =>
        stab ? [(x - 11.6) / 1.8, z / 2.16] : [(x - 6.35) / 4.15, z / 3.85]
      const upper = freedomWing(s, true, stab)
      for (const f of sides) {
        mesh(
          grid(
            stab ? 38 : 64,
            stab ? 28 : 64,
            (u, v) => {
              const z = a + v * (b - a)
              const [x, y] = foil(rows, z, u, f)
              return [x, y, s * z, ...uv(x, z)]
            },
            s * f > 0,
          ),
          f > 0 ? upper : freedomWing(s, false, stab),
        ).name = stab ? 'All-moving tailplane' : 'Clipped tapered wing'
      }
      mesh(
        grid(
          stab ? 38 : 64,
          1,
          (u, v) => {
            const [x, y] = foil(rows, b, u, v * 2 - 1)
            return [x, y, b * s, ...uv(x, b)]
          },
          s < 0,
        ),
        upper,
      )
    }
    const mat = freedomFin(s)
    mesh(
      grid(
        57,
        60,
        (u, v) => {
          const y = 0.296 + 2.289 * v
          const [x, z] = foil(fin, y, u, s)
          return [x, y, z, (x - 10.4) / 3.35, (2.65 - y) / 2.65]
        },
        s < 0,
      ),
      mat,
    ).name = 'Fin and rudder'
    if (s > 0)
      mesh(
        grid(46, 2, (u, v) => {
          const [x, z] = foil(fin, 2.585, u, 1 - 2 * v)
          return [x, 2.585, z, (x - 10.4) / 3.35, 0.065 / 2.65]
        }),
        mat,
      )
  }
}

// A shallow channel in the crown on each side. Project the residue on
// the undisturbed skin so the streak does not double back at the rim.
export function bodyPanel(a: number, b: number, s: number, nose: boolean) {
  return grid(
    Math.ceil((b - a) * (nose ? 44 : 23)),
    nose ? 108 : 56,
    (u, v) => {
      const arc = nose ? (v < 0.6 ? 0.5 * v : 0.3 + (v - 0.6) * 1.75) : v
      const [[x, y, z]] = hull(a + (b - a) * u, arc, s)
      const uv = bodyUV(x, y, z)
      if (!nose || y < 0) return [x, y, z, ...uv]
      const { smoothstep } = T.MathUtils
      const dx = smoothstep(x, 2.284, 2.517) * (1 - smoothstep(x, 2.76, 2.949))
      const dz = (Math.abs(z) - 0.232) / 0.07
      const depth = 0.082 * dx * Math.max(0, 1 - dz * dz) ** 1.5
      return [x, y - depth, z, ...uv]
    },
    s > 0,
  )
}

export function gunPort(root: T.Group, s: number, steel: T.Material, black: T.Material) {
  const { mesh } = workshop(root)
  const z = s * 0.232
  // Follow the original barrel centreline. The sleeve turns back at
  // the lip into a dark tube whose closing face is well inside the nose.
  for (const [a, b, r1, r2, finish, reverse] of [
    [0, 0.512, 0.031, 0.037, steel, true],
    [0, -0.003, 0.031, 0.029, steel, false],
    [-0.003, -0.003, 0.029, 0.021, steel, false],
    [-0.003, 0.004, 0.021, 0.019, steel, false],
    [0.004, 0.173, 0.019, 0.019, black, false],
    [0.173, 0.173, 0.019, 0, black, false],
  ] as const) {
    mesh(
      grid(
        1,
        32,
        (u, v) => {
          const d = a + (b - a) * u
          const radius = r1 + u * (r2 - r1)
          return [
            2.433 + d,
            0.143 + (0.019 * d) / 0.512 + radius * cos(v * tau),
            z + radius * sin(v * tau),
            u,
            v,
          ]
        },
        reverse,
      ),
      finish,
    ).name = finish === steel ? 'M39 sleeve' : 'M39 recessed bore'
  }
}

export function buildFreedomFighter() {
  const root = new T.Group()
  root.name = 'Northrop F-5A Freedom Fighter • 69131 • 522nd FS'
  root.position.x = -length / 2
  const { mesh, oval, rod, block } = workshop(root)
  const skins: T.Material[] = sides.map(freedomBody)
  const redLens = paint('#a4211c', 0.19, 0.21)
  const clearLens = paint('#e4e6d6', 0.17, 0.26)
  // Mount the fin fittings on the curved skin at the painted panel stations.
  const finSide = (x: number, y: number) => {
    const [le, te] = section(fin, y)
    return foil(fin, y, Math.acos(1 - (2 * (x - le)) / (te - le)) / PI, 1)[1]
  }
  const steel = paint('#929593', 0.35, 0.78),
    gunmetal = paint('#393c3c', 0.42, 0.61),
    black = paint('#111310', 0.84)
  const sage = paint('#525b37'),
    grey = paint('#c5c6b7')
  for (const [i, s] of sides.entries()) {
    // Align both sill ends to the hood exactly.
    const stations = [0.61, ...opening, 13.94]
    for (let j = 0; j < 3; j++) {
      const a = stations[j],
        b = stations[j + 1]
      mesh(bodyPanel(a, b, s, j === 0), skins[i]).name = 'Freedom Fighter fuselage'
    }
    mesh(
      grid(
        6,
        56,
        (u, v) => {
          const [[x, y, z]] = hull(13.94, v, s)
          return [x, y, z * u, u, v]
        },
        s < 0,
      ),
      gunmetal,
    )
    intakes(root, s, skins[i])
    gunPort(root, s, steel, black)
    const light = paint(s > 0 ? '#ab3020' : '#287c57', 0.19, 0.25)
    light.emissive.copy(light.color).multiplyScalar(0.42)
    oval([7.841, -0.153, 3.815 * s], [0.062, 0.027, 0.021], light)
    // The 69131 port profile and the 10515 starboard photo both show
    // a red fin lens. Only the lights on the tip tanks change colour.
    const zRed = s * finSide(12.223, 1.923)
    block([12.223, 1.923, zRed], [0.183, 0.081, 0.024], gunmetal, 0.011)
    block([12.223, 1.923, zRed + s * 0.012], [0.16, 0.063, 0.028], redLens, 0.013).name = 'Red fin lens'
    const zClear = s * finSide(12.67, 2.112)
    oval([12.67, 2.112, zClear], [0.049, 0.034, 0.016], steel)
    oval([12.677, 2.112, zClear + s * 0.012], [0.031, 0.027, 0.02], clearLens).name = 'Clear fin lens'
  }
  block([12.666, 2.585, 0], [0.788, 0.025, 0.082], gunmetal, 0.011).name = 'Fin cap'
  rod([0, -0.215, 0], [0.193, -0.215, 0], 0.0045, steel, 0.008)
  rod([0.192, -0.215, 0], [0.631, -0.215, 0], 0.009, gunmetal, 0.018)
  rod([0.594, -0.215, 0], [0.62, -0.215, 0], 0.019, steel)
  oval([7.274, 1.007, 0], [0.089, 0.024, 0.044], sage)
  block([7.279, 1.061, 0], [0.044, 0.106, 0.017], grey, 0.008).rotation.z = -0.106
  block([2.671, -0.501, 0], [0.094, 0.18, 0.018], grey, 0.008).rotation.z = 0.14
  oval([2.66, -0.422, 0], [0.13, 0.026, 0.057], grey)
  oval([7.83, -0.452, 0], [0.07, 0.028, 0.046], paint('#981d16', 0.21))
  surfaces(root)
  aftFittings(root, skins)
  const exhausts = new T.Group()
  jets(exhausts)
  assemble(root, exhausts, 1)
  externalStores(root)
  cockpit(root, skins)
  return root
}
