// Lockheed's dimensioned general arrangement gives stations in inches
// horizontally projected. z is absolute distance from the centreline.
const inch = 0.0254
export const span = 312 * inch
export const tipJoint = 289 * inch
export const aileron = 182 * inch
export const tabStart = 200 * inch
export const tabEnd = 230 * inch
export const boomJoint = 115 * inch
export const spar = 160 * inch
const rootChord = 117 * inch
const tipChord = 36 * inch
const incidence = Math.tan((2 * Math.PI) / 180)
const dihedral = Math.tan(((5 + 40 / 60) * Math.PI) / 180)
const datum = -5.078 * inch
const clamp = (x: number) => Math.min(1, Math.max(0, x))

// The straight spar crosses the wing at 35% chord. Beyond the end rib
// the oval tip cap closes slightly aft of the spar.
export function chord(z: number) {
  if (z <= tipJoint) return rootChord + ((tipChord - rootChord) * z) / tipJoint
  const t = (z - tipJoint) / (span - tipJoint)
  return tipChord * Math.sqrt(Math.max(0, 1 - t * t)) * (1 - 0.113 * t)
}
export function lead(z: number) {
  return spar - chord(z) * 0.35 + Math.max(0, (0.12 * (z - tipJoint)) / (span - tipJoint))
}
export const trail = (z: number) => lead(z) + chord(z)
export const flap = (z: number) => trail(z) - 23.5 * inch
export const hinge = (z: number) => lead(z) + chord(z) * 0.7
export const trim = (z: number) => trail(z) - inch * (4.188 - (0.375 * (z - tabStart)) / (tabEnd - tabStart))

// Closed trailing-edge NACA thickness envelope with 230 mean line on
// the centre section. Blend to a 4412 profile over the outer panels.
function envelope(t: number) {
  return 5 * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4)
}
function camber(t: number, blend: number) {
  const m = 0.2025
  const inner = (15.957 / 6) * (t < m ? t ** 3 - 3 * m * t * t + m * m * (3 - m) * t : m ** 3 * (1 - t))
  const outer = (0.04 * (0.16 - (t - 0.4) ** 2 * (t < 0.4 ? 1 : 0.16 / 0.36))) / 0.16
  return inner + (outer - inner) * blend
}
export function height(x: number, z: number, face: number) {
  const d = chord(z)
  const t = d > 0.00001 ? clamp((x - lead(z)) / d) : 0.5
  const blend = clamp((z - boomJoint) / (tipJoint - boomJoint))
  const line = datum + dihedral * z - (x - spar) * incidence
  return line + d * (camber(t, blend) + face * (0.16 - 0.04 * blend) * envelope(t))
}

// One continuous elevator spans the gap between the booms. The
// stationary semicircular caps project outboard of both rudders.
export const tailSpan = 130.5 * inch
export const tailLeading = 397.584 * inch
export const tailChord = 45 * inch
export const tailHinge = tailLeading + 25 * inch
export const tailTrim = tailLeading + (45 - 5.25) * inch
export const tailTab = 23.84 * inch
export const tailCap = tailSpan - tailChord / 2
export const tailMiddle = tailLeading + tailChord / 2
export function tailWidth(z: number) {
  const t = clamp((z - tailCap) / (tailChord / 2))
  return tailChord * Math.sqrt(Math.max(0, 1 - t * t))
}
export function tailHeight(t: number, z: number, face: number) {
  return 0.496 + face * 0.1 * tailWidth(z) * envelope(t)
}
