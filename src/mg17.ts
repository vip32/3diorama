import { Group, MathUtils, TorusGeometry } from 'three'
import { paint, workshop, type P } from './geometry'

const { smoothstep, lerp } = MathUtils

// Millimetre-scale samples around the channels, with the original angular
// distribution restored at the cowl lip and behind the gun deck.
export function cowlAngle(x: number, v: number) {
  const close = v < 0.4 ? v / 4 : 0.1 + (v - 0.4) * 1.5
  return lerp(v, close, smoothstep(x, 0.65, 0.92) * (1 - smoothstep(x, 1.84, 2.38)))
}

// Each installation has its own pitch-line height and spacing. The sheet
// forms the groove, rolled edges and steep return just behind the sleeve.
// Keep the original developed paint coordinates right across the recess.
export function mg17(root: Group, side: number, front: number, muzzle: number, y: number, offset: number) {
  const { rod, mesh } = workshop(root)
  const axis = (x: number): P => [x, y, side * offset]
  const steel = paint('#343431', 0.47, 0.69)
  const dark = paint('#131516', 0.78, 0.22)
  const end = muzzle + 0.132
  const tube = mesh(new TorusGeometry(0.009, 0.003, 10, 24), steel, axis(muzzle))
  tube.rotation.y = Math.PI / 2
  tube.name = 'MG 17 muzzle'
  rod(axis(muzzle + 0.002), axis(end - 0.032), 0.011, steel, 0.013, 24).name = 'MG 17 barrel'
  rod(axis(muzzle + 0.001), axis(muzzle + 0.003), 0.0065, dark, 0.0065, 20)
  rod(axis(muzzle + 0.013), axis(muzzle + 0.021), 0.012, steel)
  rod(axis(end - 0.042), axis(end + 0.07), 0.022, dark, 0.026, 32).name = 'MG 17 sleeve'
  rod(axis(end - 0.046), axis(end - 0.038), 0.023, steel, 0.023, 32)
  return (x: number, height: number, z: number) => {
    if (x <= front || x > end + 0.035 || height <= 0) return height
    const t = smoothstep(x, front, muzzle)
    const r = Math.abs(Math.abs(z) - offset) / (0.02 + 0.034 * Math.sqrt(t))
    const lip = 0.003 * Math.exp(-(((r - 1) / 0.123) ** 2))
    const depth = Math.max(0.008, height - y + 0.032)
    const bowl = depth * Math.sqrt(Math.max(0, 1 - r * r))
    return height + (lip - bowl) * smoothstep(x, front, front + 0.19) * (1 - smoothstep(x, end, end + 0.035))
  }
}
