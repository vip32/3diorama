import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import {
  aft,
  aftWidth,
  blend,
  cabinWidth,
  header,
  join,
  lintel,
  mix,
  opening,
  pan,
  slideLength,
  sliderPoint,
} from './uh1hShape'

// Invert the elevation on the same 80 x 100 grid used by the aft shell.
// Its V coordinate carries the shell lacquer onto removable panels. Sample
// each section once for both sides, including the two slider positions.
const columnX = (i: number) => mix(join, 6.572, i / 80)
const contours: P[][] = []
function contour(i: number) {
  return (contours[i] ??= Array.from({ length: 101 }, (_, j) => aft(columnX(i), 1, j / 100)))
}
function quarter(x: number, y: number) {
  const u = ((x - join) * 80) / (6.572 - join)
  const i = Math.min(79, Math.floor(u))
  function column(n: number) {
    const row = contour(n)
    let a = 0,
      b = 100
    while (b > a + 1) {
      const m = (a + b) >> 1
      if (row[m][1] > y) a = m
      else b = m
    }
    const f = (y - row[a][1]) / (row[b][1] - row[a][1])
    return { z: mix(row[a][2], row[b][2], f), v: (a + f) / 100 }
  }
  const from = column(i),
    to = column(i + 1)
  return { z: mix(from.z, to.z, u - i), v: mix(from.v, to.v, u - i) }
}

export const guides = [1.556, 1.127]
const slot = 0.015

// TM 55-1520-210-20, 4-51 to 4-55. The upper roller and lower shoe
// run inside the skin. Their short links fold along the trailing stile
// when closed and reach inboard as the body narrows behind the cabin.
export function rearGuides(parts: T.Group, s: number, closed: boolean, rubber: T.Material) {
  const { mesh, rod } = workshop(parts)
  const arm = paint('#50523f', 0.58, 0.39)
  arm.name = 'Cargo door rear roller and slider supports'
  const steel = paint('#797768', 0.42, 0.6)
  const shoe = paint('#292b28', 0.55, 0.34)
  shoe.name = 'Rear guide roller and sliding shoe'
  for (const y of guides) {
    const pivot = slideLength - 0.152
    const base = sliderPoint(s, closed, pivot, y, -0.049)
    const length = 0.207
    const offset = closed ? -0.0105 : 0.012
    // Find the axle position on the taper with the same link at both stops.
    let lo = base[0],
      hi = lo + length
    for (let k = 0; k < 18; k++) {
      const m = (lo + hi) / 2
      const z = quarter(Math.max(m, join), y).z + offset
      if (Math.hypot(m - base[0], z - s * base[2]) < length) lo = m
      else hi = m
    }
    const x = (lo + hi) / 2
    const outer = quarter(x, y).z
    const tip = (d: number): P => [x, y, s * (outer + d)]
    const yaw = Math.atan2(quarter(x - 0.01, y).z - quarter(x + 0.01, y).z, 0.02)
    const end = tip(offset)
    // A flexible seal closes the socket on the cabin side. When latched
    // it wraps the folded link where that link crosses the jamb plane.
    const centreZ = closed ? s * mix(base[2], end[2], (join - base[0]) / (x - base[0])) : 0
    const cap = (a: number, b: number, left?: number, right?: number) => {
      mesh(
        grid(
          1,
          1,
          (u, v) => {
            const h = y + mix(a, b, v)
            const z = aftWidth(h)
            return [join, h, s * mix(left ?? z - 0.026, right ?? z, u), u, v]
          },
          s < 0,
        ),
        rubber,
      )
    }
    if (closed) {
      cap(-0.011, -0.006)
      cap(0.006, 0.011)
      cap(-0.006, 0.006, undefined, centreZ - 0.0035)
      cap(-0.006, 0.006, centreZ + 0.0035)
    } else cap(-0.011, 0.011)
    // Bell fig 2-37. The upper roller turns on a vertical pin. Below
    // it a rectangular sliding shoe bears against the track.
    if (y === guides[0]) {
      const axle = (h: number): P => [x, y + h, s * (outer - 0.014)]
      rod(axle(-0.009), axle(0.009), 0.008, shoe, 0.008, 16)
    } else mesh(new T.BoxGeometry(0.03, 0.018, 0.01), shoe, tip(-0.014)).rotation.y = s * yaw
    if (!closed) rod(tip(-0.014), tip(0.016), 0.0045, steel, 0.0045, 10)
    const centre: P = [(base[0] + x) / 2, base[1], (base[2] + end[2]) / 2]
    mesh(new T.BoxGeometry(length, 0.012, 0.007), arm, centre).rotation.y = Math.atan2(
      base[2] - end[2],
      x - base[0],
    )
    rod(sliderPoint(s, closed, pivot, y, -0.027), base, 0.011, arm)
    for (const [a, b, c] of [base, end]) rod([a, b - 0.009, c], [a, b + 0.009, c], 0.006, steel, 0.006, 8)
  }
}

// Cut the two horizontal slots directly into the tapered shell. The same
// section coordinates carry the paint all the way to each rolled edge.
// Keep the original roof and belly rows at the cabin bulkhead.
function quarterShell(parts: T.Group, s: number, skin: T.Material) {
  const { mesh, rod } = workshop(parts)
  const recess = paint('#25261e', 0.71, 0.25)
  recess.name = 'Recessed aft door tracks'
  const lip = paint('#747363', 0.45, 0.54)
  const edge = paint('#55543f', 0.62, 0.31)
  const [upper, lower] = guides
  const bands = Array.from({ length: 81 }, (_, i) => {
    const x = columnX(i)
    const top = quarter(x, upper + slot).v
    const bottom = quarter(x, lower - slot).v
    return [
      [0, Math.min(0.31, top * 0.78), top],
      [quarter(x, upper - slot).v, quarter(x, lower + slot).v],
      [bottom, Math.max(0.69, bottom + (1 - bottom) * 0.14), 1],
    ]
  })
  for (const [band, n, split] of [
    [0, 46, 31],
    [1, 14, 14],
    [2, 41, 10],
  ]) {
    mesh(
      grid(
        80,
        n,
        (u, v) => {
          const i = Math.round(u * 80),
            x = columnX(i)
          const [a, b, c] = bands[i][band]
          const t = v * n <= split ? mix(a, b, (v * n) / split) : mix(b, c, (v * n - split) / (n - split))
          const j = Math.min(99, Math.floor(t * 100))
          const row = contour(i)
          const [, y, z] = blend(row[j], row[j + 1], t * 100 - j)
          return [x, y, s * z, (x - 0.885) / 5.77, t]
        },
        s > 0,
      ),
      skin,
    )
  }
  for (const y of guides) {
    const last = 74
    const at = (i: number, h: number, d: number): P => {
      const x = columnX(i)
      return [x, y + h, s * (quarter(x, y + h).z - d)]
    }
    const section: [number, number][] = [
      [slot, 0],
      [0.011, 0.004],
      [0.011, 0.026],
      [-0.011, 0.026],
      [-0.011, 0.004],
      [-slot, 0],
    ]
    for (const [j, material] of [edge, recess, recess, lip, edge].entries()) {
      mesh(
        grid(last, 1, (u, v) => [...at(Math.round(u * last), ...section[j + v]), u, v], s > 0),
        material,
      )
    }
    // A short bridge covers the link at the jamb. The support passes
    // beneath the skin here, then enters the open length of the channel.
    mesh(
      grid(
        1,
        2,
        (u, v) => {
          const h = slot * (1 - 2 * v),
            x = columnX(u)
          return [...at(u, h, 0), (x - 0.885) / 5.77, quarter(x, y + h).v]
        },
        s > 0,
      ),
      skin,
    )
    mesh(
      grid(1, 1, (u, v) => [...at(1, 0.011 * (1 - 2 * v), u * 0.004), u, v], s > 0),
      edge,
    )
    // Close the blind aft end and restore the skin behind it.
    mesh(
      grid(
        80 - last,
        2,
        (u, v) => {
          const col = last + Math.round(u * (80 - last)),
            h = slot * (1 - 2 * v)
          return [...at(col, h, 0), (columnX(col) - 0.885) / 5.77, quarter(columnX(col), y + h).v]
        },
        s > 0,
      ),
      skin,
    )
    mesh(
      grid(
        2,
        2,
        (u, v) => [...at(last, (u ? 0.011 : slot) * (1 - 2 * v), [0, 0.004, 0.026][u * 2]), u, v],
        s < 0,
      ),
      recess,
    )
    // The stop plates and screw heads sit within the mouths of the tracks.
    const end = y === upper ? 6.31 : 6.244
    const plate = (x: number, offset: number, d: number): P => [
      x,
      y + offset,
      s * (quarter(x, y + offset).z - d),
    ]
    mesh(
      grid(
        6,
        1,
        (u, v) => {
          const x = mix(end, end + 0.07, u)
          return [...plate(x, (v - 0.5) * 0.022, 0.008), u, v]
        },
        s < 0,
      ),
      edge,
    )
    for (const x of [end + 0.009, end + 0.061])
      rod(plate(x, 0, 0.027), plate(x, 0, 0.006), 0.004, lip, 0.004, 6)
  }
}

type Surface = (x: number, y: number, lift: number) => [number, number, number, number, number]

export function sideSkins(parts: T.Group, s: number, skin: T.Material) {
  quarterShell(parts, s, skin)
  const { mesh, rod } = workshop(parts)
  // The rain deflector folds over the top runner, disappearing into the
  // crown ahead of the auxiliary panel and aft of the travel stop.
  mesh(
    grid(
      66,
      11,
      (u, v) => {
        const x = mix(opening, join + 0.58, u)
        const fall = T.MathUtils.smoothstep(x, join, join + 0.58)
        const rise = T.MathUtils.smoothstep(x, opening, opening + 0.26)
        const t = (Math.max(0, v * 11 - 1) * Math.PI) / 20
        const y = lintel + 0.003 + (header - lintel + 0.029) * Math.sin(t)
        const { z, v: tex } = quarter(Math.max(x, join), y)
        const wall = x < join ? cabinWidth(x, Math.min(header, y)) : z
        const lip = v === 0 ? -0.006 : 0.026 * Math.cos(t) - 0.012
        return [x, y, s * (wall + mix(-0.006, lip, rise * (1 - fall))), (x - 0.885) / 5.77, tex]
      },
      s < 0,
    ),
    skin,
  )
  const shadow = paint('#282a21', 0.71, 0.17)
  const olive = paint('#595a45', 0.63, 0.3)
  const head = paint('#787968', 0.51, 0.42)
  const side: Surface = (x, y, d) => {
    const { z, v } = quarter(x, y)
    return [x, y, s * (z + d), (x - 0.885) / 5.77, v]
  }
  // The lower covers wrap from the wall into the belly. Work in section
  // coordinates and lift along the local normal, not straight outboard.
  const skirt: Surface = (x, t, d) => {
    const [, y, z] = pan(x, 1, t)
    const [, y1, z1] = pan(x, 1, t + 0.001)
    const a = Math.atan2(z1 - z, y1 - y)
    return [x, y - d * Math.sin(a), s * (z + d * Math.cos(a)), (x - 0.885) / 5.77, 1 - 0.31 * t]
  }
  function screw(at: Surface, x: number, y: number, lift = 0.004) {
    const [a, b, c] = at(x, y, lift - 0.002)
    const [u, v, w] = at(x, y, lift + 0.0025)
    rod([a, b, c], [u, v, w], 0.005, head, 0.0037, 6)
  }
  function cover(at: Surface, x: number, y: number, w: number, h: number, r = 0.014, lift = 0.004) {
    const nx = Math.ceil(w / 0.04),
      ny = Math.max(8, Math.ceil(h / 0.032))
    const sample = (u: number, v: number, edge = 0) => {
      const t = Math.max(0, r - Math.min(v, 1 - v) * h)
      const inset = r - Math.sqrt(r * r - t * t) - 0.004 * edge
      return at(x + mix(inset, w - inset, u), y + h * v + (2 * v - 1) * 0.004 * edge, lift - 0.005 * edge)
    }
    mesh(grid(nx, ny, sample, s < 0), skin)
    for (const edge of [0, 1]) {
      // The turned lip and the shadow down into the joint.
      mesh(
        grid(nx, 1, (u, v) => sample(u, edge, v), s < 0 === !!edge),
        shadow,
      )
      mesh(
        grid(ny, 1, (v, u) => sample(edge, v, u), s > 0 === !!edge),
        shadow,
      )
      const n = Math.ceil(w / 0.085)
      const margin = Math.max(0.015, r * 0.6)
      for (let i = 0; i <= n; i++)
        screw(at, x + mix(margin, w - margin, i / n), y + mix(0.014, h - 0.014, edge), lift)
      for (const t of [0.35, 0.65]) screw(at, x + mix(0.015, w - 0.015, edge), y + t * h, lift)
    }
  }

  // TM 55-1520-210-20, fig 4-2. Hinged access covers under the auxiliary
  // post and flanking the external stores and ammunition chute provisions.
  cover(skirt, 2.236, 0.772, 0.188, 0.157, 0.027)
  cover(skirt, 2.463, 0.758, 0.157, 0.17, 0.068)
  cover(skirt, 3.06, 0.711, 0.205, 0.192, 0.023)
  cover(skirt, 3.526, 0.743, 0.239, 0.172, 0.018)
  // The small eye below the forward position lamp hangs from a clevis.
  const [a, b, c] = pan(1.906, s, 0.531)
  for (const lateral of [-0.009, 0.009])
    mesh(new T.BoxGeometry(0.035, 0.034, 0.008), olive, [a, b - 0.009, c + lateral])
  rod([a, b - 0.019, c - 0.017], [a, b - 0.019, c + 0.017], 0.006, head, 0.006, 8)
  mesh(new T.TorusGeometry(0.024, 0.005, 6, 18), shadow, [a, b - 0.044, c])

  // A pair of removable equipment doors between the horizontal channels.
  // Short, downturned banks of louvres are visible through the glazing.
  function louvres(x: number, y: number) {
    mesh(
      grid(4, 3, (u, v) => side(x + 0.13 * u, y + 0.09 * v, 0.0055), s < 0),
      shadow,
    )
    for (let i = 0; i < 6; i++)
      mesh(
        grid(
          6,
          1,
          (u, v) => {
            const end = Math.sin(Math.PI * u) ** 0.3
            return side(
              x - 0.003 + 0.136 * u,
              y + 0.015 * (i + 1) - (1 - v) * 0.011,
              0.005 + 0.008 * (1 - v) * end,
            )
          },
          s < 0,
        ),
        olive,
      )
  }
  cover(side, 4.712, 1.153, 0.787, 0.378)
  cover(side, 5.526, 1.153, 0.801, 0.378)
  louvres(5.125, 1.338)
  louvres(5.914, 1.277)
  if (s > 0) {
    cover(side, 4.712, 0.814, 0.787, 0.286)
    louvres(5.122, 0.944)
    cover(side, 4.531, 1.686, 0.278, 0.138)
  } else {
    cover(side, 4.912, 0.787, 0.41, 0.287)
    cover(side, 4.843, 1.165, 0.163, 0.106, 0.012, 0.008)
    // Round inspection plate and screened vent on the right quarter.
    for (const [x, y, r] of [
      [4.734, 0.94, 0.097],
      [5.964, 1.033, 0.045],
    ]) {
      const disk = (u: number, v: number) =>
        side(x + Math.cos(2 * Math.PI * u) * v, y + Math.sin(2 * Math.PI * u) * v, 0.003)
      mesh(
        grid(32, 1, (u, v) => disk(u, mix(r, r - 0.005, v)), s < 0),
        shadow,
      )
      if (x < 5) {
        for (let i = 0; i < 8; i++) {
          const [a, b] = disk(i / 8, r - 0.013)
          screw(side, a, b, 0.001)
        }
      } else {
        mesh(
          grid(32, 2, (u, v) => disk(u, mix(r - 0.008, 0.001, v)), s < 0),
          shadow,
        )
      }
    }
    // Main gravity filler on the right flank only (TM 55-1520-210-10,
    // para 2-25 and fig 2-10). Seat the cap tangent to the skin.
    const cap = paint('#93362b', 0.51, 0.3)
    cap.name = 'Starboard gravity filler'
    const fuel = (d: number): P => [4.542 + 0.08 * d, 1.446, s * (quarter(4.542, 1.446).z + d)]
    rod(fuel(-0.006), fuel(0.0045), 0.07, shadow, 0.07, 32)
    rod(fuel(0.004), fuel(0.006), 0.065, head, 0.065, 32)
    rod(fuel(0.005), fuel(0.007), 0.051, shadow, 0.051, 32)
    rod(fuel(0.006), fuel(0.009), 0.042, cap, 0.042, 32)
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4
      const screwAt = (d: number): P => {
        const [x, y, z] = fuel(d)
        return [x + 0.058 * Math.cos(a), y + 0.058 * Math.sin(a), z - s * 0.08 * 0.058 * Math.cos(a)]
      }
      rod(screwAt(0.005), screwAt(0.008), 0.003, shadow, 0.003, 6)
    }
    const [x, y, z] = fuel(0.011)
    mesh(new T.BoxGeometry(0.012, 0.031, 0.005), head, [x, y, z])
    mesh(new T.BoxGeometry(0.043, 0.011, 0.005), head, [x, y + 0.014, z]).rotation.y = s * 0.08
  }
}
