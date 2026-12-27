import * as T from 'three'
import { assemble } from './flightKit'
import { paint, section, workshop, type P } from './geometry'

// Boeing Vertol CH-47A Systems Familiarization Manual (1963), p.3, and
// TM 55-1520-209-10 figs 2-1, 2-2 and 6-10. Nose x=0, floor level, Y up.
// The side views scale separately: 422 px / 51 ft (p.3, 1600px scan)
// and 558 px / 366 in (fig 6-10, 1160px scan). Cross section uses the
// 90 x 78 in load envelope and the 149 in span over the fuel tanks.
export const bay = 2.56,
  ramp = bay + 366 * 0.0254,
  floor = 1.05,
  deck = 3.03
export const seam = 2.24,
  chine = 0.68,
  rail = 2.768,
  crown = 3.265
export const ports = [5.084, 7.116, 9.148, 11.18]
export const lerp = T.MathUtils.lerp
export const line = (n: number, f: (t: number) => P) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
export const mix = (a: P, b: P, t: number): P => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
]
export const width = (x: number) =>
  section(
    [
      [seam, 1.261],
      [2.61, 1.313],
      [3.49, 1.345],
      [12.25, 1.345],
      [13.88, 1.271],
      [14.72, 1.186],
      [15.545, 0.841],
    ],
    x,
  )[0]
export function wall(x: number, y: number, s: number): P {
  const w = width(x)
  const roll = Math.sqrt(Math.max(0, 1 - Math.max(0, (floor - y) / (floor - chine)) ** 2))
  return [x, y, s * (w - 0.158 * (1 - roll))]
}
export function roof(x: number, t: number, s: number): P {
  const q = (Math.min(1, t * 1.72) * Math.PI) / 2
  const w = width(x)
  const z = (w - 0.454 * (1 - Math.cos(q))) * (1 - Math.max(0, (t - 1 / 1.72) / (1 - 1 / 1.72)))
  return [x, rail + (crown - rail) * Math.sin(q), s * z]
}
export const olive = '#545742'
export function finishes() {
  const mat = (name: string, colour: string, r: number, m: number) =>
    Object.assign(paint(colour, r, m), { name })
  return {
    drab: mat('Lustreless olive drab', olive, 0.67, 0.18),
    dark: mat('Phosphate hinges', '#35372e', 0.59, 0.41),
    seal: mat('Neoprene gaskets', '#1e201e', 0.84, 0.045),
    silver: mat('Bare aluminium', '#a7a593', 0.42, 0.65),
    steel: mat('Oiled steel', '#706d61', 0.38, 0.67),
    cabin: mat('Interior sage', '#686d5c', 0.76, 0.14),
    glass: new T.MeshPhysicalMaterial({
      name: 'Perspex hood',
      color: '#a3b8bd',
      roughness: 0.087,
      metalness: 0.045,
      clearcoat: 1,
      transparent: true,
      opacity: 0.194,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  }
}
export type Finish = ReturnType<typeof finishes>

// A detail batch uses indexed primitives for small fittings. RoundedBoxGeometry
// is reserved for shapes that read in silhouette, not the hundreds of stiffeners.
export function kit(root: T.Group, name: string) {
  const parts = new T.Group()
  const w = workshop(parts)
  const square = new T.BoxGeometry()
  const box = (at: P, size: P, m: T.Material) => {
    const part = w.mesh(square, m, at)
    part.scale.set(...size)
    return part
  }
  function finish() {
    const group = new T.Group()
    group.name = name
    assemble(group, parts, 1)
    root.add(group)
  }
  return { ...w, box, finish }
}
