import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { sheet } from './paint'
import { chalk } from './f8ePaint'

const { PI, cos, sin } = Math
const tau = 2 * PI
const sides = [1, -1]

function casing() {
  const p = sheet(2.87, 0.4, 520, 923)
  p.rect('#e8e7dd', 0, 0, 2.87, 0.4)
  p.rect('#444a48', 0, 0, 0.454, 0.4)
  p.rect('#757775', 0.112, 0, 0.058, 0.4)
  p.rect('#c79d39', 0.526, 0, 0.044, 0.4)
  p.rect('#80492b', 0.961, 0, 0.048, 0.4)
  for (const x of [0.175, 0.332, 0.442, 0.48, 0.856, 1.368, 1.857, 2.284, 2.758]) {
    p.joint(x, 0, x, 0.4, 0.004)
    p.rivets(x + 0.011, 0, x + 0.011, 0.4, 0.044, 0.002)
  }
  for (const v of [0.108, 0.308]) {
    p.c.save()
    p.c.translate(0, v)
    if (v > 0.2) p.c.scale(1, -1)
    p.text('AIM-9D', 0.713, 0, 0.026, '#383830', 1, v > 0.2)
    p.text('US NAVY', 1.727, 0, 0.019, '#474643', 1, v > 0.2)
    p.c.restore()
    p.rect('#6a6b69', 1.124, v - 0.035, 0.12, 0.038)
    for (let j = 0; j < 3; j++) p.rect('#dbdbce', 1.135, v - 0.027 + 0.008 * j, 0.088, 0.003)
  }
  return p.finish(0.21)
}

// One visual assembly for all four stations. The pale aft fins have
// clipped corners and a small metal rolleron at each trailing edge.
function sidewinder() {
  const parts = new T.Group()
  const { mesh, rod, oval } = workshop(parts)
  const steel = paint('#71706a', 0.42, 0.65)
  const dark = paint('#323634', 0.51, 0.46)
  const white = paint(chalk, 0.46, 0.17)
  const body = [
    [0.018, 0.024],
    [0.072, 0.035],
    [0.165, 0.048],
    [0.261, 0.059],
    [0.38, 0.0635],
    [2.811, 0.0635],
    [2.87, 0.059],
  ]
  mesh(
    grid(
      92,
      24,
      (u, v) => {
        const x = 0.018 + 2.852 * u
        const r = section(body, x)[0]
        return [x, r * cos(v * tau), r * sin(v * tau), x / 2.87, v]
      },
      true,
    ),
    casing(),
  )
  oval([0.023, 0, 0], [0.023, 0.024, 0.024], paint('#172326', 0.09, 0.38))
  rod([2.84, 0, 0], [2.877, 0, 0], 0.062, steel, 0.06, 24)
  rod([2.875, 0, 0], [2.879, 0, 0], 0.049, dark, 0.049, 24)
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (PI / 2) * i
    const at = (x: number, r: number, d = 0): P => [x, r * cos(a) - d * sin(a), r * sin(a) + d * cos(a)]
    for (const [x, root, sweep, tip, span, mat] of [
      [0.206, 0.207, 0.142, 0.058, 0.206, dark],
      [2.292, 0.515, 0.342, 0.146, 0.315, white],
    ] as const) {
      for (const face of sides) {
        mesh(
          grid(
            8,
            6,
            (u, v) => {
              const r = 0.052 + v * (span - 0.052)
              return [
                ...at(
                  x + v * sweep + (root + (tip - root) * v) * u,
                  r,
                  face * 0.007 * sin(PI * u) * (1 - 0.83 * v),
                ),
                u,
                v,
              ]
            },
            face < 0,
          ),
          mat,
        )
      }
      rod(at(x, 0.058), at(x + root, 0.062), 0.01, mat, 0.012, 8)
    }
    const tab = mesh(new T.BoxGeometry(0.111, 0.055, 0.011), steel, at(2.736, 0.287))
    tab.rotation.x = a
    rod(at(2.77, 0.294, -0.01), at(2.77, 0.294, 0.01), 0.032, dark, 0.032, 20)
    rod(at(2.77, 0.294, -0.012), at(2.77, 0.294, 0.012), 0.013, steel)
  }
  const missile = new T.Group()
  missile.name = 'AIM-9D Sidewinder'
  assemble(missile, parts, 1)
  return missile
}

export function sidewinders(root: T.Group) {
  const store = sidewinder()
  const enamel = paint('#d7d6cc', 0.43, 0.22)
  const steel = paint('#8a8b85', 0.4, 0.59)
  const track = paint('#494948', 0.6, 0.37)
  track.name = 'LAU-7/A channel beds'
  steel.name = 'LAU-7/A guide lips and pivots'
  enamel.name = 'Y arm and tapered launcher housing'
  // NAVWEPS 01-45HHD-1, Fig. 8-12. Form the rounded end housings
  // separately from the shorter channel visible on the empty rails.
  const housing = [
    [5.548, 0],
    [5.574, 0.47],
    [5.682, 0.886],
    [5.84, 1],
    [7.409, 1],
    [7.568, 0.816],
    [7.68, 0.396],
    [7.707, 0],
  ]
  for (const s of sides) {
    const rack = new T.Group()
    rack.name = s > 0 ? 'Port Y rack' : 'Starboard Y rack'
    root.add(rack)
    const parts = new T.Group()
    const { block, rod, mesh } = workshop(parts)
    // Set the split mounting shoe into the fuselage. Each arm flares
    // into a long shallow rail behind the national insignia.
    block([6.602, -0.125, s * 0.746], [1.488, 0.153, 0.104], enamel, 0.042)
    for (const h of sides) {
      const y = -0.125 + h * 0.284
      const z = s * 1.065
      for (const face of sides) {
        mesh(
          grid(
            28,
            8,
            (u, v) => {
              const x = 5.921 + 0.057 * v + u * (1.365 - 0.16 * v)
              const depth = face * 0.064 * sin(PI * u) ** 0.31
              return [
                x,
                -0.125 + h * 0.284 * v + depth * (1 - v * 0.5),
                s * (0.752 + v * 0.182 - h * depth * 0.68),
                u,
                v,
              ]
            },
            face * s > 0,
          ),
          enamel,
        )
      }
      mesh(
        grid(
          60,
          24,
          (u, v) => {
            const x = 5.548 + (2.159 * (1 - cos(u * PI))) / 2
            const [r] = section(housing, x)
            const q = (t: number) => Math.sign(t) * Math.abs(t) ** 0.56
            return [x, y + 0.051 * r * q(cos(v * tau)), s * (0.913 + 0.052 * r * q(sin(v * tau))), u, v]
          },
          s > 0,
        ),
        enamel,
      )
      block([6.624, y, s * 0.96], [1.937, 0.071, 0.024], track, 0.009)
      for (const d of sides) {
        block([6.625, y + d * 0.032, s * 0.975], [1.895, 0.018, 0.04], steel, 0.004)
        block([6.625, y + d * 0.025, s * 0.996], [1.87, 0.026, 0.011], steel, 0.003)
      }
      for (const x of [5.784, 6.471, 7.288]) {
        block([x, y, s * 0.971], [0.063, 0.04, 0.014], steel, 0.004)
        rod([x, y, s * 0.977], [x, y, s * 0.98], 0.009, track, 0.009, 10)
      }
      for (const x of [5.892, 6.037, 6.637, 7.208, 7.367]) {
        rod([x, y - 0.053, s * 0.916], [x, y + 0.053, s * 0.916], 0.012, steel, 0.012, 8)
      }
      const station = new T.Group()
      station.name = h > 0 ? 'Upper AIM-9D Sidewinder' : 'Lower AIM-9D Sidewinder'
      station.position.set(h > 0 ? 4.824 : 4.892, y, z)
      station.add(store.clone())
      // The sliders leave with the missile. Only the metal lips remain.
      const mount = workshop(station)
      for (const x of [6.012, 6.908]) {
        const dx = x - station.position.x
        mount.block([dx, 0, -s * 0.082], [0.096, 0.04, 0.013], steel, 0.003)
        mount.block([dx, 0, -s * 0.069], [0.065, 0.02, 0.022], steel, 0.002)
      }
      rack.add(station)
    }
    assemble(rack, parts, 1)
  }
}
