import * as T from 'three'

// All four loads share the bearing on the longitudinal hook. Install
// pivots only in the viewer, after building the alternate payloads.
export function suspendedLoads(aircraft: T.Object3D) {
  const lifts = aircraft.getObjectsByProperty('name', 'Cargo slings and shackles').map((part) => part.parent!)
  for (const lift of lifts) lift.pivot = new T.Vector3(0, 0.245, 0)
  return lifts
}

export function hangLoads(lifts: T.Object3D[], attitude: T.Quaternion, vertical: boolean) {
  if (!lifts.length) return
  const swing = new T.Quaternion()
  if (vertical) {
    // At steep dives an unrestricted swing would drive cargo into the belly.
    // The recovered Huey's tail extends 9.29 m aft, 5.66 m below the bearing.
    // Leave clearance under the hook plane even at full bank. In ZXY order
    // the available drop is reduced by the cosine of the bank angle.
    const pose = new T.Euler().setFromQuaternion(attitude, 'ZXY')
    pose.z = Math.min(pose.z, Math.atan(0.55 * Math.cos(pose.x)))
    swing.setFromEuler(pose).invert()
  }
  for (const lift of lifts) lift.quaternion.copy(swing)
}
