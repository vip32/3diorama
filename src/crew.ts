import { aviatorAppearance, aviatorIdentity } from './crewIdentities'

export const crewStations = ['Door gunner', 'Crew chief', 'Pilot', 'Copilot'] as const
export const crewPresets = ['Transit', 'Approaching landing zone', 'Banking turn'] as const
export type HueyStation = (typeof crewStations)[number]
export type CrewStation =
  HueyStation | 'Gunner' | 'Flight engineer' | 'Radio operator' | 'Rear gunner' | 'Backseater'
const flightPresets = ['Transit', 'Scan the sky', 'Instrument check', 'Banking turn'] as const
export type CrewPreset = (typeof crewPresets)[number] | (typeof flightPresets)[number]

export const helicopterCrew = (id: string) => id === 'uh1h' || id === 'ah1g' || id === 'ch47a'
export const presetsFor = (id: string) => (helicopterCrew(id) ? crewPresets : flightPresets)
export const hardHelmet = (id: string) =>
  helicopterCrew(id) || ['f4', 'f8e', 'f5a', 'f105d', 'mig21', 'a1h'].includes(id)
export function stationsFor(id: string): readonly CrewStation[] {
  if (id === 'uh1h') return crewStations
  if (id === 'ah1g') return ['Pilot', 'Gunner']
  if (id === 'ch47a') return ['Pilot', 'Copilot', 'Door gunner', 'Crew chief', 'Flight engineer']
  if (id === 'bf110' || id === 'stuka') return ['Pilot', 'Radio operator']
  if (id === 'il2') return ['Pilot', 'Rear gunner']
  if (id === 'f4') return ['Pilot', 'Backseater']
  return ['Pilot']
}
export function crewIdentity(id: string, station: CrewStation) {
  return id === 'uh1h' ? crewStations.indexOf(station as HueyStation) : aviatorIdentity(id, station)
}

export interface CrewAppearance {
  age: number
  fatigue: number
  perspiration: number
  grime: number
}

// Appearance belongs to the individual, independently of
// which coordinated pose or equipment is selected.
export function defaultAppearance(identity: number): CrewAppearance {
  if (identity >= 4) return aviatorAppearance(identity)
  const [age, fatigue, perspiration, grime] = [
    [24, 0.18, 0.28, 0.2],
    [31, 0.28, 0.32, 0.27],
    [33, 0.23, 0.2, 0.09],
    [25, 0.12, 0.22, 0.11],
  ][identity]
  return { age, fatigue, perspiration, grime }
}

export interface CrewPose extends CrewAppearance {
  lean: number
  sideLean: number
  mask: 'fitted' | 'hanging' | 'removed'
  visible: boolean
  visorUp: boolean
  yaw: number
  pitch: number
  eyeYaw: number
  eyePitch: number
  twist: number
  expression: 'neutral' | 'focused' | 'squint'
  intensity: number
}

// Rotations are in degrees relative to the seat. Aft crew have room to
// turn at the waist. The two armoured flight seats constrain their shoulders.
export const crewLimits = {
  yaw: 60,
  pitch: 25,
  eyeYaw: 22,
  eyePitch: 14,
  twist: 8,
  lean: 15,
  sideLean: 6,
  intensity: 1,
  age: 55,
  fatigue: 1,
  perspiration: 1,
  grime: 1,
} as const
const stationPose: Record<HueyStation, { yaw: number; waist: number }> = {
  'Door gunner': { yaw: 16, waist: crewLimits.twist },
  'Crew chief': { yaw: -16, waist: crewLimits.twist },
  Pilot: { yaw: -11, waist: 0 },
  Copilot: { yaw: 22, waist: 0 },
}

// Movement envelopes are in degrees in each seat frame. A gunner's
// shoulders can turn further than a pilot restrained by the armoured seat.
export function limitsFor(station: CrewStation, id: string) {
  if (station === 'Flight engineer') return { twist: 0, lean: 2, sideLean: 3, yaw: 39, pitch: 18 }
  if (id === 'ah1g') return { twist: 0, lean: 6, sideLean: 3, yaw: 53, pitch: 20 }
  if (id === 'uh1h' || id === 'ch47a') {
    const twist = stationPose[station as HueyStation].waist
    return { twist, lean: twist ? 15 : 7, sideLean: twist ? 6 : 3, yaw: 60, pitch: 25 }
  }
  // The Ju 87 gun grips sit high beside the operator’s face. Leave
  // enough room for the hanging coupling even during a forward lean.
  if (station === 'Radio operator' && id === 'stuka')
    return { twist: 8, lean: 6, sideLean: 4, yaw: 46, pitch: 18 }
  if (station === 'Radio operator' || station === 'Rear gunner')
    return { twist: 8, lean: 7, sideLean: 4, yaw: 56, pitch: 18 }
  if (['bf109', 'fw190', 'spitfire', 'hurricane', 'mig21'].includes(id))
    return { twist: 3, lean: 4, sideLean: 2, yaw: 42, pitch: 16 }
  return { twist: 5, lean: 6, sideLean: 3, yaw: 50, pitch: 18 }
}
export function canTwist(station: CrewStation, id = 'uh1h') {
  return limitsFor(station, id).twist > 0
}

export function crewRange(station: CrewStation, key: keyof typeof crewLimits, id = 'uh1h') {
  const limits = limitsFor(station, id)
  const max = key in limits ? limits[key as keyof typeof limits] : crewLimits[key]
  const min = key === 'age' ? 18 : key === 'lean' || max === 1 || !max ? 0 : -max
  return { min, max }
}

const flightTurns: Record<string, number> = {
  bf110: 11,
  stuka: 11,
  il2: 17,
  bf109: 19,
  fw190: 19,
  spitfire: 23,
  hurricane: 23,
  mig21: 15,
  p51: 21,
  p38: 21,
}
export function defaultCrewPose(station: CrewStation, preset: CrewPreset, id = 'uh1h'): CrewPose {
  const helicopter = helicopterCrew(id)
  const rear = station !== 'Pilot'
  const yaw =
    station === 'Flight engineer'
      ? 0
      : id === 'ah1g'
        ? rear
          ? -19
          : 14
        : helicopter
          ? stationPose[station as HueyStation].yaw
          : rear
            ? id === 'f4'
              ? -17
              : -32
            : (flightTurns[id] ?? 19)
  const waist = limitsFor(station, id).twist
  const pose: CrewPose = {
    ...defaultAppearance(crewIdentity(id, station)),
    mask: helicopter ? 'removed' : 'fitted',
    lean: 0,
    sideLean: 0,
    visible: true,
    visorUp: false,
    yaw,
    pitch: -3,
    twist: 0,
    eyeYaw: 0,
    eyePitch: 0,
    expression: 'neutral',
    intensity: 0.7,
  }
  const side = Math.sign(yaw)
  if (station === 'Flight engineer') {
    pose.visorUp = preset !== 'Transit'
    pose.expression = 'focused'
    pose.yaw = preset === 'Banking turn' ? -16 : 8
    pose.pitch = preset === 'Approaching landing zone' ? 8 : 11
    pose.eyePitch = -7
    return pose
  }
  if (id === 'ah1g') {
    // The pilot watches the turn from the high seat. The gunner checks
    // the low side through the chin glazing, still holding the sight.
    pose.pitch = rear ? -9 : -3
    if (preset === 'Approaching landing zone') {
      pose.yaw = rear ? -7 : 6
      pose.lean = rear ? 5 : 2
      pose.pitch = rear ? -13 : -4
      pose.eyePitch = rear ? -7 : -3
      pose.visorUp = true
      pose.expression = 'focused'
    } else if (preset === 'Banking turn') {
      pose.yaw = rear ? -31 : -43
      pose.eyeYaw = -5
      pose.pitch = rear ? -12 : 7
      pose.sideLean = -2
      pose.expression = rear ? 'squint' : 'focused'
    }
    return pose
  }
  if (!helicopter) {
    const bounds = limitsFor(station, id)
    pose.pitch = rear ? (id === 'f4' ? -10 : 3) : hardHelmet(id) ? -5 : -2
    if (preset === 'Scan the sky' || preset === 'Banking turn') {
      const bank = preset === 'Banking turn'
      const turn = bank ? -side : side
      pose.yaw = turn * (bounds.yaw - 7)
      pose.twist = turn * waist
      pose.sideLean = turn * bounds.sideLean
      const highGrips = rear && id === 'stuka'
      pose.lean = bank ? 1 : highGrips ? 3 : bounds.lean
      pose.pitch = bank ? -8 : highGrips ? 14 : 8
      pose.eyeYaw = turn * 9
      pose.eyePitch = bank ? -4 : 3
      pose.expression = bank ? 'focused' : 'squint'
    } else if (preset === 'Instrument check') {
      pose.lean = bounds.lean
      pose.yaw = rear && id !== 'f4' ? -14 : -4
      pose.pitch = -bounds.pitch
      pose.eyePitch = -10
      pose.expression = 'focused'
      pose.visorUp = true
    }
    return pose
  }
  if (preset === 'Approaching landing zone') {
    // Look down the approaches from opposite doors. The pilot looks
    // ahead while the copilot checks the panel.
    pose.visorUp = true
    pose.yaw = waist ? -32 * side : station === 'Pilot' ? -5 : 6
    pose.twist = -side * waist * 0.75
    pose.lean = waist ? 14 : station === 'Pilot' ? 3 : 6
    pose.sideLean = waist ? -side * 3 : 0
    pose.pitch = station === 'Pilot' ? -3 : waist ? -12 : -13
    pose.eyePitch = -6
    pose.expression = 'focused'
  } else if (preset === 'Banking turn') {
    pose.yaw = waist ? 43 * side : station === 'Pilot' ? -30 : -12
    pose.lean = waist ? 5 : 2
    pose.sideLean = side * (waist ? 5 : 2)
    pose.twist = side * waist
    pose.pitch = waist ? -12 : 7
    pose.eyeYaw = waist ? 8 * side : -5
    pose.visorUp = !!waist
    pose.expression = waist ? 'squint' : 'focused'
  }
  return pose
}
