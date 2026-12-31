import { Euler, Quaternion, MathUtils, type Vector3 } from 'three'
import {
  crewLimits,
  crewRange,
  defaultCrewPose,
  helicopterCrew,
  limitsFor,
  type CrewPreset,
  type CrewStation,
  type CrewPose,
} from './crew'

const { clamp, radToDeg } = MathUtils

function limit(value: number, max: number) {
  return max === 0 ? 0 : clamp(value, -max, max)
}

// Aim down local -X. Share the turn between the eyes, neck and waist,
// keeping the visual axis on the target until all three reach their stops.
export function gaze(direction: Vector3, waist: number) {
  const yaw = radToDeg(Math.atan2(direction.z, -direction.x))
  const pitch = radToDeg(Math.atan2(direction.y, Math.hypot(direction.x, direction.z)))
  const twist = limit(Math.sign(yaw) * Math.max(0, Math.abs(yaw) - 42) * 0.4, waist)
  const neck = limit(yaw - twist - limit(yaw * 0.32, 12), crewLimits.yaw)
  const tilt = limit(pitch - limit(pitch * 0.32, 8), crewLimits.pitch)
  return {
    yaw: neck,
    pitch: tilt,
    twist,
    eyeYaw: limit(yaw - twist - neck, crewLimits.eyeYaw),
    eyePitch: limit(pitch - tilt, crewLimits.eyePitch),
  }
}

// Keep edits as data only. Leaving the aircraft releases all geometry,
// even when its portrait is selected again later in the session.
export function crewSession(id = 'uh1h') {
  let preset: CrewPreset = 'Transit'
  const overrides = new Map<CrewStation, CrewPose>()
  function pose(station: CrewStation) {
    return { ...(overrides.get(station) ?? defaultCrewPose(station, preset, id)) }
  }
  function edit(station: CrewStation, patch: Partial<CrewPose>) {
    const next = { ...pose(station), ...patch }
    for (const key of Object.keys(crewLimits) as (keyof typeof crewLimits)[]) {
      const { min, max } = crewRange(station, key, id)
      next[key] = clamp(next[key], min, max)
    }
    if (helicopterCrew(id)) next.mask = 'removed'
    overrides.set(station, next)
  }
  function select(name: CrewPreset) {
    preset = name
    for (const [station, { age, fatigue, perspiration, grime }] of overrides) {
      overrides.set(station, { ...defaultCrewPose(station, name, id), age, fatigue, perspiration, grime })
    }
  }
  function reset(station?: CrewStation) {
    if (station) overrides.delete(station)
    else {
      preset = 'Transit'
      overrides.clear()
    }
  }
  function lookAt(station: CrewStation, direction: Vector3) {
    if (direction.lengthSq() < 1e-10) return
    const { lean, sideLean } = pose(station)
    // Remove the chest's roll and forward bend before sharing the turn.
    const local = direction
      .clone()
      .applyQuaternion(
        new Quaternion()
          .setFromEuler(new Euler(MathUtils.degToRad(sideLean), 0, MathUtils.degToRad(lean), 'XZY'))
          .invert(),
      )
    const limits = limitsFor(station, id)
    const result = gaze(local, limits.twist)
    // Keep using the eyes after the canopy stops the head.
    for (const axis of ['pitch', 'yaw'] as const) {
      const eye = axis === 'pitch' ? 'eyePitch' : 'eyeYaw'
      const angle = limit(result[axis], limits[axis])
      result[eye] += result[axis] - angle
      result[axis] = angle
    }
    edit(station, result)
  }
  return { pose, edit, select, reset, lookAt, preset: () => preset }
}
