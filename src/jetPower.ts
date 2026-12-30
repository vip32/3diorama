import * as T from 'three'
import type { AircraftId } from './settings'

export type JetPower = 'cruise' | 'military' | 'afterburner'

// Main flameholder station (m), visible reheat length (m), and peak dry
// smoke extinction. The latter two and the hot gas tints are visual estimates.
export const jetProfiles = {
  f4: { holder: 12.116, length: 4.65, smoke: 0.53, tint: [1, 0.42, 0.27] },
  f5a: { holder: 13.09, length: 2.45, smoke: 0.045, tint: [1, 0.39, 0.16] },
  mig21: { holder: 11.65, length: 3.25, smoke: 0.009, tint: [1, 0.34, 0.12] },
  f8e: { holder: 14.22, length: 3.85, smoke: 0.094, tint: [1, 0.44, 0.22] },
  f105d: { holder: 17.932, length: 4.85, smoke: 0.074, tint: [1, 0.36, 0.095] },
}
export const isJet = (id: AircraftId): id is keyof typeof jetProfiles => id in jetProfiles

type Outlet = Record<JetPower, number> & { start: number; end: number; y: number; z: number }
type Motion = (power: JetPower) => void
const motions = new WeakMap<T.Object3D, Motion>()
const outlets = new WeakMap<T.Object3D, Outlet>()
const mounted = new WeakMap<T.Object3D, { power: JetPower; outlet: Outlet }>()

export function jetOutlet(root: T.Object3D) {
  return mounted.get(root)
}

export function jetMotion(part: T.Object3D, move: Motion) {
  motions.set(part, move)
}

// The exporter sees the resting shape. Bind only when setting up a viewer,
// after the bake has separated instances with different vertex lighting.
export function setJetPower(root: T.Object3D, power: JetPower) {
  if (mounted.get(root)?.power === power) return
  root.traverse((part) => {
    const outlet = outlets.get(part)
    if (outlet) mounted.set(root, { power, outlet })
    motions.get(part)?.(power)
  })
}

// Nozzle coordinates use the parent group's unshifted aircraft stations.
// All leaves, their seals and return lips must move together. Start every
// pose from the original buffers so returning to Cruise is lossless.
export function variableNozzle(group: T.Object3D, outlet: Outlet) {
  outlets.set(group, outlet)
  let pose: Motion | undefined
  jetMotion(group, (power) => {
    if (!pose && power === 'cruise') return
    pose ??= bindLeaves(group, outlet)
    pose(power)
  })
}

function bindLeaves(group: T.Object3D, outlet: Outlet): Motion {
  const { y, z, start, end, cruise } = outlet
  const leaves: Motion[] = []
  group.updateWorldMatrix(true, true)
  const parentInverse = group.parent ? group.parent.matrixWorld.clone().invert() : new T.Matrix4()
  group.traverse((part) => {
    if (!(part instanceof T.Mesh)) return
    const g = part.geometry as T.BufferGeometry
    const toStation = new T.Matrix4().multiplyMatrices(parentInverse, part.matrixWorld)
    const toLocal = toStation.clone().invert()
    const toNormal = new T.Matrix3().getNormalMatrix(toStation)
    const fromNormal = new T.Matrix3().getNormalMatrix(toLocal)
    const { position, normal } = g.attributes
    const p0 = position.clone(),
      n0 = normal.clone()
    const p = new T.Vector3(),
      n = new T.Vector3()
    leaves.push((power) => {
      const change = outlet[power] / cruise - 1
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(p0, i)
        n.fromBufferAttribute(n0, i)
        if (change) {
          p.applyMatrix4(toStation)
          n.applyMatrix3(toNormal)
          const u = (p.x - start) / (end - start)
          const scale = 1 + change * T.MathUtils.clamp(u, 0, 1)
          const slope = u >= -1e-5 && u <= 1 + 1e-5 ? change / (end - start) : 0
          // Inverse transpose of the local radial taper. Do not average
          // across sharp edges or erase the baked-in normals on the seals.
          n.x -= (slope * ((p.y - y) * n.y + (p.z - z) * n.z)) / scale
          n.y /= scale
          n.z /= scale
          n.applyMatrix3(fromNormal).normalize()
          p.y = y + (p.y - y) * scale
          p.z = z + (p.z - z) * scale
          p.applyMatrix4(toLocal)
        }
        position.setXYZ(i, p.x, p.y, p.z)
        normal.setXYZ(i, n.x, n.y, n.z)
      }
      position.needsUpdate = normal.needsUpdate = true
      g.computeBoundingSphere()
      g.computeBoundingBox()
    })
  })
  return (power) => leaves.forEach((apply) => apply(power))
}
