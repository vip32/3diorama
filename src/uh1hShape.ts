import { section, type P } from './geometry'

// TM principal dimensions, fig 1-60. The archive scan stretches the
// side elevation vertically. Scale the skids, cabin and shaft separately
// from the longitudinal stations (57 px/m on a 1090 px side crop).
// TM 55-1520-210-10, figs 6-1 and 6-8. Nose tip is 7.6 inches ahead
// of the station datum. The 18-inch hinged post extends the 74-inch slide.
export const opening = (74 + 7.6) * 0.0254
export const join = (166 + 7.6) * 0.0254
export const doorPost = opening + 18 * 0.0254
export const threshold = 0.74
export const lintel = threshold + 49 * 0.0254
export const crewBack = 1.86
export const width = 1.097
export const sill = 0.723
export const header = 2.071
export const noseStation = 0.958
export const roofStation = 1.34
const { sin, cos, PI, pow } = Math
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const blend = (a: P, b: P, t: number): P => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
]

// In plan the forward shell is almost semicircular at the chin. Above
// the avionics door it flattens out into the two swept windshields.
// a goes from starboard -1 to port +1. t follows the section upwards.
const bow = [
  [0, 0.958, 0.502, 1.097, 0.723],
  [0.09, 0.39, 0.538, 0.949, 0.725],
  [0.21, 0.128, 0.704, 1.022, 0.76],
  [0.37, 0.016, 0.918, 1.076, 0.897],
  [0.48, 0, 1.067, 1.095, 1.06],
  [0.62, 0.067, 1.222, 1.097, 1.159],
  [0.82, 0.275, 1.395, 1.097, 1.201],
  [1, 0.511, 1.493, 1.097, 1.232],
]
export function front(a: number, t: number): P {
  const [x, y, w, edge] = section(bow, t)
  const q = (a * PI) / 2
  const z = sin(q)
  const h = mix(y, edge, 1 - pow(Math.max(0, cos(q)), 0.64 + 1.36 * Math.min(1, t / 0.2)))
  const side = Math.max(0, (Math.abs(z) - 0.82) / 0.18)
  return [noseStation - (noseStation - x) * cos(q), h, mix(w, doorWidth(h), side * side * (3 - 2 * side)) * z]
}
// Sample the adjoining cheek at the hinge leaves, where the outline is
// already turning inboard toward the chin window.
export function noseWidth(x: number, y: number) {
  let low = 0,
    high = 1,
    z = 0
  for (let i = 0; i < 16; i++) {
    const t = (low + high) / 2
    const a = (Math.acos(Math.min(1, (noseStation - x) / (noseStation - front(0, t)[0]))) * 2) / PI
    const pt = front(a, t)
    if (pt[1] > y) high = t
    else low = t
    z = pt[2]
  }
  return z
}
export function wind(t: number, a: number): P {
  const low = front(a, 1)
  const q = (a * PI) / 2
  const high: P = [roofStation - 0.257 * cos(q), 2.146 - 0.075 * sin(q) ** 2, 1.045 * sin(q)]
  const pt = blend(low, high, t)
  pt[0] -= 0.032 * sin(PI * t) * (1 - a * a)
  return pt
}
export function doorWidth(y: number) {
  const lower = Math.min(1, Math.max(0, (y - sill) / (1.232 - sill)))
  return width + 0.022 * sin(PI * lower) - 0.052 * Math.max(0, (y - 1.232) / (header - 1.232))
}
// Bell fig 2-2, sheet 2. At the widest section the door reaches BL 50.
// Half-breadth increments over the crew door at sill, waist and roof.
// The roof stays nearly straight as the sides bow out around the cabin.
const flare = [
  [crewBack, 0, 0, 0],
  [opening, 0.032, 0.04, 0.006],
  [doorPost, 0.085, 0.116, 0.016],
  [3.19, 0.094, 0.148, 0.021],
  [3.76, 0.072, 0.134, 0.017],
  [join, 0.01, 0.041, 0.003],
]
export function cabinWidth(x: number, y: number) {
  const [foot, waist, roof] = section(flare, x)
  const t = Math.min(1, Math.max(0, (y - sill) / (1.051 - sill)))
  const v = Math.min(1, Math.max(0, (y - 1.051) / (header - 1.051)))
  return doorWidth(y) + mix(mix(foot, waist, t * (2 - t)), roof, v * v * (3 - 2 * v))
}

// In the closed position the edges meet end to end on compressible seals.
// Carry the same bowed sheet and window channels aft as a rigid unit.
export const slideBottom = threshold + 0.002
export const slideTop = lintel - 0.002
const slideFront = doorPost + 0.002
export const slideLength = join - 0.004 - slideFront
export const parkedYaw = 0.18
export function sliderPoint(s: number, closed: boolean, dx: number, y: number, d = 0): P {
  const x = slideFront + dx
  const z = cabinWidth(x, y) + 0.004 + d
  if (closed) return [x, y, s * z]
  const yaw = parkedYaw,
    pivot = 1.141
  return [
    join - 0.074 + dx * cos(yaw) + (z - pivot) * sin(yaw),
    y,
    s * (pivot + 0.05 + (z - pivot) * cos(yaw) - dx * sin(yaw)),
  ]
}

// The floor pan and crown continue past the posts into the aft shell.
export function crown(x: number, s: number, t: number): P {
  const q = (t * PI) / 2
  return [
    x,
    header + (0.192 - 0.037 * Math.max(0, (2.3 - x) / (2.3 - roofStation))) * pow(Math.max(0, cos(q)), 0.62),
    s * cabinWidth(x, header) * sin(q),
  ]
}
export function pan(x: number, s: number, t: number): P {
  const q = (t * PI) / 2
  const depth = section(
    [
      [0.958, 0.221],
      [2, 0.286],
      [3.48, 0.323],
      [join, 0.311],
    ],
    x,
  )[0]
  // Turn in below the threshold, leaving the belly saddles and the
  // transverse gun support tube clear of the lower covering.
  const drop = depth * pow(Math.max(0, cos(q)), 0.64)
  const lip = (cabinWidth(x, sill) - width) * Math.max(0, 1 - drop / 0.16) ** 2
  return [x, sill - drop, s * (width + lip) * sin(q)]
}
export function aftWidth(y: number) {
  return cabinWidth(join, y) - 0.012 * sin((PI * (y - sill)) / (header - sill))
}

// Increasing t goes from the cabin roof centre to the belly centre.
export function aft(x: number, s: number, t: number): P {
  const [top, low, w, round] = section(
    [
      [join, 2.263, 0.412, width, 0],
      [4.68, 2.265, 0.439, 1.074, 0.04],
      [5.06, 2.253, 0.51, 1.012, 0.17],
      [5.52, 2.184, 0.615, 0.934, 0.36],
      [5.99, 2.049, 0.736, 0.777, 0.713],
      [6.36, 1.954, 0.855, 0.592, 0.918],
      [6.57, 1.892, 0.928, 0.515, 1],
      [6.605, 1.887, 0.93, 0.512, 1],
    ],
    x,
  )
  const h = (top + low) / 2,
    r = (top - low) / 2
  const q = t * PI
  const ellipse: P = [x, h + r * cos(q), s * w * sin(q)]
  const pt =
    t <= 0.31
      ? crown(join, s, t / 0.31)
      : t >= 0.69
        ? pan(join, s, (1 - t) / 0.31)
        : blend(crown(join, s, 1), pan(join, s, 1), (t - 0.31) / 0.38)
  // The aft jamb follows the door section. Fair its shallow rebate
  // into the taper before the first equipment cover.
  const inset = Math.min(1, (x - join) / 0.58)
  const z = t > 0.31 && t < 0.69 ? s * aftWidth(pt[1]) : pt[2]
  pt[2] = mix(z, pt[2], inset * (2 - inset))
  const y = low + ((pt[1] - 0.412) * (top - low)) / 1.851
  return blend([x, y, (pt[2] * w) / width], ellipse, round)
}
