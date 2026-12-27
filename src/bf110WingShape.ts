// Bf 110 C planform in metres, z measured outwards from the centreline.
// Eduard 8209, last drawing, and the frontal projection of the C.
// The tip has a squared-off end rib under a short rounded metal cover.
export const span = 8.125
export const tip = 8.015
export const slat = 4.398
export const aileron = 4.791
export const joint = 2.814
export const root = 0.554
export const trimStart = 6.927
export const trimEnd = 7.904
export const spar = 3.804
export const sheetX = 2.4
export const sheetWidth = 3.85
export const sheetHeight = 8.2
const fraction = (z: number) => z / span
const cap = (z: number) => Math.sqrt(Math.max(0, 1 - (Math.max(0, z - tip) / (span - tip)) ** 2))
export const chord = (z: number) => (3.504 - 2.275 * fraction(z)) * cap(z)
export const lead = (z: number) => 4.3225 - 0.2975 * fraction(z) - chord(z) / 2
export const trail = (z: number) => lead(z) + chord(z)
export const hinge = (z: number) => trail(z) - (0.672 - 0.036 * z)
export const slot = (z: number) => lead(z) + (0.443 - 0.023 * z)
export const fair = (t: number) => 0.5 * (1 - Math.cos(t * Math.PI))
export const envelope = (t: number) =>
  5 * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t ** 2 + 0.2843 * t ** 3 - 0.1036 * t ** 4)

// Approximate the 2R1 sections with a closed thickness envelope and
// cambered mean line. The flat centre section breaks into dihedral at
// the nacelles. Reference thickness falls from 18.5% to 11%.
export function height(x: number, z: number, face: number) {
  const d = chord(z)
  const t = d > 0.00001 ? Math.max(0, Math.min(1, (x - lead(z)) / d)) : 0.5
  const lift = -0.064 + 0.0265 * Math.min(z, 2.3) + 0.079 * Math.max(0, z - 2.3)
  const camber = 0.027 * (t < 0.4 ? 1 - ((t - 0.4) / 0.4) ** 2 : 1 - ((t - 0.4) / 0.6) ** 2)
  const thickness = (0.185 - 0.075 * fraction(z)) * envelope(t)
  const incidence = 0.0231 - 0.021 * fraction(z)
  return lift + d * (camber - incidence * t + face * thickness)
}

// The C has a short central tail fairing and horn-balanced controls.
export const tailSpan = 2.235
export const tailX = 10.36
export const tailWidth = 1.66
export const tailHinge = 11.39
export const tailLead = (z: number) => 10.437 + 0.086 * z
export const tailTrail = (z: number) => 11.944 - 0.037 * z - Math.max(0, z - 1.88) * 1.28
export const tailHeight = (x: number, z: number, face: number) => {
  const d = tailTrail(z) - tailLead(z)
  const t = Math.max(0, Math.min(1, (x - tailLead(z)) / d))
  return 0.69 + d * 0.102 * face * envelope(t)
}
