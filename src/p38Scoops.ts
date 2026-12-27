import type * as T from 'three'
import { grid, section, workshop, type P } from './geometry'
import { end, nacelle, sheetHeight, sideV, skin } from './p38BoomShape'

// The shroud and bearing ducts both start with a D-shaped opening. The
// rolled edge turns back into a dark tunnel. Its flat wall follows the
// existing cowl and hides the paint underneath the intake.
type Mount = (x: number, across: number, lift: number) => P

function scoop(
  group: T.Group,
  mount: Mount,
  start: number,
  length: number,
  radius: number,
  enamel: T.Material,
  shade: T.Material,
  reverse: boolean,
) {
  const { mesh } = workshop(group)
  const lip = 0.003
  const rim = (v: number, r: number, x: number): P => {
    const a = Math.PI * (v - 0.5)
    return mount(x, r * Math.sin(a), r * Math.cos(a))
  }
  const painted = ([x, y, z]: P): [number, number, number, number, number] => [
    x,
    y,
    z,
    x / end,
    sideV(x, y) / sheetHeight,
  ]
  // Broad shoulders at the lip, progressively flatter sections as the
  // pressed fairing disappears into the skin.
  mesh(
    grid(
      28,
      24,
      (u, v) => {
        const a = Math.PI * (v - 0.5)
        const span = radius * Math.sqrt(1 - u ** 3) * (1 - 0.16 * u)
        const lift = radius * (1 - u) ** 1.6 * Math.cos(a) ** (1 + 2 * u)
        return painted(mount(start + length * u, span * Math.sin(a), lift))
      },
      reverse,
    ),
    enamel,
  )
  mesh(
    grid(
      8,
      24,
      (u, v) => {
        const a = Math.PI * (1 - u)
        return painted(rim(v, radius - lip + lip * Math.cos(a), start - lip * Math.sin(a)))
      },
      reverse,
    ),
    enamel,
  )
  const inner = radius - lip * 2
  const depth = 1.5 * radius
  mesh(
    grid(4, 24, (u, v) => [...rim(v, inner * (1 - 0.38 * u), start + depth * u), u, v], !reverse),
    shade,
  )
  mesh(
    grid(
      6,
      2,
      (u, v) => [...mount(start + depth * u, inner * (1 - 0.38 * u) * (2 * v - 1), 0.002), u, v],
      reverse,
    ),
    shade,
  )
  mesh(
    grid(
      2,
      24,
      (u, v) => {
        const a = Math.PI * (v - 0.5)
        return [...mount(start + depth, inner * 0.62 * Math.sin(a), inner * 0.62 * Math.cos(a) * u), u, v]
      },
      reverse,
    ),
    shade,
  )
}

// Lockheed 224340, exhaust shroud cooling. The duct sits across the
// curved cheek, with the opening normal to the propeller shaft.
export function shroudScoop(group: T.Group, s: number, surface: T.Material, shade: T.Material) {
  scoop(
    group,
    (x, across, lift) => {
      const y = 0.106 + across + 0.29 * lift
      return [x, y, s * (skin(x, y) + 1.045 * lift)]
    },
    2.074,
    0.575,
    0.066,
    surface,
    shade,
    s < 0,
  )
}

// Short ram tubes for the spark plugs sit lower on the faster taper
// immediately behind the spinner. Their aft ends enter the cowling.
export function blastTube(group: T.Group, s: number, edge: T.Material, shade: T.Material) {
  const { mesh, rod } = workshop(group)
  const mouth = 1.893
  const bore = (x: number, r: number, v: number): P => [
    x,
    -0.133 + r * Math.sin(2 * Math.PI * v),
    s * (0.44 + 0.07 * (x - mouth) + r * Math.cos(2 * Math.PI * v)),
  ]
  mesh(
    grid(7, 20, (u, v) => [...bore(mouth + 0.124 * u, 0.021 + 0.002 * u, v), u, v], s < 0),
    edge,
  )
  mesh(
    grid(
      6,
      20,
      (u, v) => {
        const a = Math.PI * (1 - u)
        return [...bore(mouth - 0.0025 * Math.sin(a), 0.0185 + 0.0025 * Math.cos(a), v), u, v]
      },
      s < 0,
    ),
    edge,
  )
  mesh(
    grid(1, 20, (u, v) => [...bore(mouth + 0.024 * u, 0.016, v), u, v], s > 0),
    shade,
  )
  rod(bore(mouth + 0.026, 0, 0), bore(mouth + 0.024, 0, 0), 0.016, shade, 0.016, 20)
}

// Two smaller ram scoops flank the exposed exhaust collector above
// each wing, feeding the turbo-supercharger bearing baffles.
export function bearingScoops(group: T.Group, drab: T.Material, shade: T.Material) {
  for (const z of [-0.154, 0.154]) {
    scoop(
      group,
      (x, across, lift) => {
        const [top, , half, k, waist, taper] = section(nacelle, x)
        const side = z + across
        const height = waist + (top - waist) * (1 - (Math.abs(side) / (half * taper)) ** (2 / k)) ** (k / 2)
        return [x, height + lift, side]
      },
      3.89,
      0.622,
      0.053,
      drab,
      shade,
      true,
    )
  }
}
