import * as T from 'three'
import type { Model } from './models'

// Approximate camera height (metres) from the commissioned plate briefs,
// and plausible formation speed (m/s). These are scene assumptions, not
// measurements of a historical sortie. A single panorama turns with the sun.
export const flights = {
  steppe: { height: 130, speed: 94 },
  river: { height: 1100, speed: 104 },
  channel: { height: 3350, speed: 119 },
  jungle: { height: 550, speed: 218 },
  delta: { height: 700, speed: 246 },
  barbarossa: { height: 800, speed: 118 },
  kanal: { height: 900, speed: 130 },
  oslofjord: { height: 1350, speed: 109 },
  rhine: { height: 5000, speed: 122 },
  weser: { height: 1500, speed: 111 },
  dongnai: { height: 1100, speed: 190 },
  tonkin: { height: 850, speed: 105 },
  karst: { height: 3200, speed: 218 },
  tayninh: { height: 150, speed: 46 },
  vamco: { height: 350, speed: 54 },
  coral: { height: 180, speed: 26 },
  yankee: { height: 2100, speed: 225 },
  dunkirk: { height: 430, speed: 112 },
} satisfies Record<Model['terrain'], { height: number; speed: number }>

export function velocity(speed: number, dive: number) {
  const pitch = T.MathUtils.degToRad(dive)
  return new T.Vector3(-Math.cos(pitch), -Math.sin(pitch), 0).multiplyScalar(speed)
}
