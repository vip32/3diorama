import { balkenkreuz, hakenkreuz, rlm } from './luftwaffe'

type Sheet = Parameters<typeof balkenkreuz>[0]
// April 1940. Splinter camouflage faded slightly on the exposed upper skin.
export const rlm70 = '#343932'
export const rlm71 = '#4d5540'
export const rlm65 = '#aec4c6'
export const { black, white } = rlm

export function cross(p: Sheet, x: number, y: number, width: number, rotation = 0) {
  p.c.save()
  p.c.translate(x, y)
  p.c.rotate(rotation)
  balkenkreuz(p, 0, 0, width)
  p.c.restore()
}

export function tailMark(p: Sheet, x: number, y: number, width: number, rotation = 0, mirror = false) {
  p.c.save()
  p.c.translate(x, y)
  p.c.rotate(rotation)
  // Include both outlines and the 45-degree rotation in the overall width.
  hakenkreuz(p, 0, 0, width / (1.184 * Math.SQRT2), mirror)
  p.c.restore()
}
