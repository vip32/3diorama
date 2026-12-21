import { section, type P } from './geometry'

const { PI, abs, sin, cos, sign } = Math
const signed = (a: number, k: number) => sign(a) * abs(a) ** k

// Superelliptic fuselage from rows of x, crown, keel, half breadth and section
// exponent, open above a sill line between two stations for the glazing.
// Optional columns move the widest waterline off the mid height, taper the
// upper half towards a narrower spine and give the lower half its own
// exponent. Paint ordinates follow the developed girth, so markings keep
// their proportions where the section curves over the spine and keel.
// `top` is the height above the thrust line at the top of the paint sheet.
export function loft(body: number[][], sill: number[][], opening: number[], top = 1) {
  function shape(x: number) {
    const [crown, keel, half, k, waist = (crown + keel) / 2, taper = 1, low = k] = section(body, x)
    return { crown, keel, half, k, waist, taper, low }
  }
  // Angle from the crown at which one side of the section reaches a height.
  function angleAt(x: number, y: number) {
    const { crown, keel, k, waist, low } = shape(x)
    const c =
      y >= waist
        ? Math.min(1, (y - waist) / (crown - waist)) ** (1 / k)
        : -(Math.min(1, (waist - y) / (waist - keel)) ** (1 / low))
    return Math.acos(c)
  }
  function point(x: number, theta: number): [number, number] {
    const { crown, keel, half, k, waist, taper, low } = shape(x)
    const c = cos(theta),
      s = sin(theta)
    if (c < 0) return [waist + (waist - keel) * signed(c, low), half * signed(s, low)]
    const up = signed(c, k)
    return [waist + (crown - waist) * up, half * signed(s, k) * (1 - (1 - taper) * up)]
  }
  function girth(x: number, theta: number) {
    const { waist } = shape(x)
    let [py, pz] = point(x, PI / 2)
    let d = 0
    for (let i = 1; i <= 24; i++) {
      const [y, z] = point(x, PI / 2 + ((theta - PI / 2) * i) / 24)
      d += Math.hypot(y - py, z - pz)
      py = y
      pz = z
    }
    return waist + (theta < PI / 2 ? d : -d)
  }
  const bodyV = (x: number, theta: number) => top - girth(x, theta)
  return {
    bodyV,
    crownV: (x: number) => bodyV(x, 0),
    keelV: (x: number) => bodyV(x, PI),
    sideV: (x: number, y: number) => bodyV(x, angleAt(x, y)),
    // One side of the hull from the crown (v = 0) to the keel. Over the
    // cockpit the skin begins at the sill. Returns the paint ordinate.
    hull(x: number, v: number, s: number): [P, number] {
      const open = x > opening[0] && x < opening[1]
      const start = open ? angleAt(x, section(sill, x)[0]) : 0
      const theta = start + v * (PI - start)
      const [y, z] = point(x, theta)
      return [[x, y, s * z], bodyV(x, theta)]
    },
    // Half breadth of the fuselage surface at a height.
    skin: (x: number, y: number) => abs(point(x, angleAt(x, y))[1]),
  }
}
