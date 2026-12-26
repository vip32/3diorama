import type { AircraftId, Settings } from './settings'

export type CameraOffset = { bearing: number; elevation: number }
export const sceneKeys = [
  'weather',
  'time',
  'azimuth',
  'cloud',
  'visibility',
  'bank',
  'dive',
  'aperture',
  'exposure',
  'shutter',
  'blur',
  'lens',
] as const
type Conditions = Pick<Settings, Exclude<(typeof sceneKeys)[number], 'blur' | 'lens' | 'dive'>> & {
  dive?: number
}

type Composition = {
  view: 'profile' | 'chase' | 'nose' | 'underside' | 'formation'
  conditions: Conditions
}
type NamedScene = Composition & { name: string }

// Each camera uses the aircraft's own framing and focal length. Keep film,
// fine tuning, interaction preferences and photo output separate from the shot.
export const scenes: Record<AircraftId, [NamedScene, NamedScene, NamedScene]> = {
  f4: [
    {
      name: 'River crossing',
      view: 'profile',
      conditions: {
        weather: 1,
        time: 7.25,
        azimuth: -23,
        cloud: 5,
        visibility: 39,
        bank: 12,
        dive: 9,
        aperture: 6.3,
        exposure: 0.1,
        shutter: 320,
      },
    },
    {
      name: 'Into the valley',
      view: 'chase',
      conditions: {
        weather: 1,
        time: 15.75,
        azimuth: 119,
        cloud: 4,
        visibility: 49,
        bank: -15,
        dive: 24,
        aperture: 8,
        exposure: -0.1,
        shutter: 320,
      },
    },
    {
      name: 'Monsoon break',
      view: 'nose',
      conditions: {
        weather: 3,
        time: 16.25,
        azimuth: -62,
        cloud: 48,
        visibility: 27,
        bank: -31,
        dive: 13,
        aperture: 4,
        exposure: 0.4,
        shutter: 320,
      },
    },
  ],
  mig21: [
    {
      name: 'Red River',
      view: 'profile',
      conditions: {
        weather: 1,
        time: 8.5,
        azimuth: -38,
        cloud: 12,
        visibility: 41,
        bank: 14,
        dive: 6,
        aperture: 6.3,
        exposure: 0.1,
        shutter: 320,
      },
    },
    {
      name: 'Through the overcast',
      view: 'chase',
      conditions: {
        weather: 2,
        time: 15,
        azimuth: 71,
        cloud: 34,
        visibility: 35,
        bank: -28,
        dive: 18,
        aperture: 5.6,
        exposure: 0.2,
        shutter: 320,
      },
    },
    {
      name: 'Turning in',
      view: 'underside',
      conditions: {
        weather: 1,
        time: 16.75,
        azimuth: -74,
        cloud: 21,
        visibility: 37,
        bank: 26,
        dive: 15,
        aperture: 4,
        exposure: 0.3,
        shutter: 320,
      },
    },
  ],
  fw190: [
    {
      name: 'Channel patrol',
      view: 'profile',
      conditions: {
        weather: 1,
        time: 17.25,
        azimuth: 118,
        cloud: 34,
        visibility: 42,
        bank: 16,
        dive: 6,
        aperture: 6.3,
        exposure: -0.1,
        shutter: 320,
      },
    },
    {
      name: 'Morning scramble',
      view: 'chase',
      conditions: {
        weather: 1,
        time: 9.5,
        azimuth: -78,
        cloud: 46,
        visibility: 36,
        bank: -24,
        dive: 12,
        aperture: 5.6,
        exposure: 0.1,
        shutter: 320,
      },
    },
    {
      name: 'Bouncing the Circus',
      view: 'underside',
      conditions: {
        weather: 1,
        time: 14,
        azimuth: 92,
        cloud: 22,
        visibility: 46,
        bank: 32,
        dive: 20,
        aperture: 4.5,
        exposure: 0.2,
        shutter: 320,
      },
    },
  ],
  p51: [
    {
      name: 'Hurry home',
      view: 'profile',
      conditions: {
        weather: 1,
        time: 16.75,
        azimuth: 128,
        cloud: 26,
        visibility: 40,
        bank: 14,
        dive: 5,
        aperture: 6.3,
        exposure: -0.1,
        shutter: 320,
      },
    },
    {
      name: 'Escorting Sugah',
      view: 'chase',
      conditions: {
        weather: 1,
        time: 15.5,
        azimuth: -96,
        cloud: 34,
        visibility: 36,
        bank: -20,
        dive: 10,
        aperture: 5.6,
        exposure: 0.1,
        shutter: 320,
      },
    },
    {
      name: 'Bouncing the 109s',
      view: 'underside',
      conditions: {
        weather: 1,
        time: 14,
        azimuth: 84,
        cloud: 18,
        visibility: 44,
        bank: 30,
        dive: 18,
        aperture: 4.5,
        exposure: 0.2,
        shutter: 320,
      },
    },
  ],
  bf109: [
    {
      name: 'Over the Dvina',
      view: 'profile',
      conditions: {
        weather: 1,
        time: 10.5,
        azimuth: -62,
        cloud: 18,
        visibility: 44,
        bank: 14,
        dive: 6,
        aperture: 6.3,
        exposure: -0.1,
        shutter: 320,
      },
    },
    {
      name: 'Afternoon sweep',
      view: 'chase',
      conditions: {
        weather: 1,
        time: 16.25,
        azimuth: 104,
        cloud: 30,
        visibility: 38,
        bank: -22,
        dive: 14,
        aperture: 5.6,
        exposure: 0.1,
        shutter: 320,
      },
    },
    {
      name: 'Breaking away',
      view: 'underside',
      conditions: {
        weather: 1,
        time: 13,
        azimuth: -96,
        cloud: 14,
        visibility: 46,
        bank: 30,
        dive: 18,
        aperture: 4.5,
        exposure: 0.2,
        shutter: 320,
      },
    },
  ],
  il2: [
    {
      name: 'First light',
      view: 'profile',
      conditions: {
        weather: 0,
        time: 6.5,
        azimuth: 15,
        cloud: 8,
        visibility: 36,
        bank: 12,
        dive: 3,
        aperture: 6.3,
        exposure: 0.1,
        shutter: 320,
      },
    },
    {
      name: 'Attack run',
      view: 'chase',
      conditions: {
        weather: 1,
        time: 13.25,
        azimuth: 68,
        cloud: 9,
        visibility: 48,
        bank: -26,
        dive: 20,
        aperture: 8,
        exposure: -0.3,
        shutter: 1250,
      },
    },
    {
      name: 'Storm front',
      view: 'nose',
      conditions: {
        weather: 3,
        time: 16.5,
        azimuth: -74,
        cloud: 48,
        visibility: 24,
        bank: 31,
        dive: 9,
        aperture: 4,
        exposure: 0.4,
        shutter: 500,
      },
    },
  ],
  stuka: [
    {
      name: 'Frozen Volga',
      view: 'profile',
      conditions: {
        weather: 2,
        time: 11,
        azimuth: -105,
        cloud: 12,
        visibility: 34,
        bank: 8,
        dive: 26,
        aperture: 8,
        exposure: 0.1,
        shutter: 500,
      },
    },
    {
      name: 'Bomb release',
      view: 'chase',
      conditions: {
        weather: 0,
        time: 15.5,
        azimuth: 57,
        cloud: 4,
        visibility: 49,
        bank: 24,
        dive: 54,
        aperture: 8,
        exposure: -0.3,
        shutter: 1250,
      },
    },
    {
      name: 'Winter dusk',
      view: 'nose',
      conditions: {
        weather: 1,
        time: 19,
        azimuth: -79,
        cloud: 40,
        visibility: 37,
        bank: -24,
        dive: 12,
        aperture: 4.5,
        exposure: 0.2,
        shutter: 200,
      },
    },
  ],
  hurricane: [
    {
      name: 'Patrol from Hawkinge',
      view: 'profile',
      conditions: {
        weather: 1,
        time: 12.25,
        azimuth: -45,
        cloud: 18,
        visibility: 40,
        bank: 5,
        dive: 1,
        aperture: 6.3,
        exposure: 0,
        shutter: 320,
      },
    },
    {
      name: 'Over the beach',
      view: 'chase',
      conditions: {
        weather: 1,
        time: 12.75,
        azimuth: -43,
        cloud: 7,
        visibility: 36,
        bank: -16,
        dive: 7,
        aperture: 8,
        exposure: -0.1,
        shutter: 500,
      },
    },
    {
      name: 'Recognition colours',
      view: 'underside',
      conditions: {
        weather: 1,
        time: 13,
        azimuth: 53,
        cloud: 19,
        visibility: 42,
        bank: 23,
        dive: 4,
        aperture: 5.6,
        exposure: 0.3,
        shutter: 320,
      },
    },
  ],
  spitfire: [
    {
      name: 'Dawn patrol',
      view: 'profile',
      conditions: {
        weather: 0,
        time: 6.75,
        azimuth: -34,
        cloud: 18,
        visibility: 46,
        bank: 11,
        aperture: 6.3,
        exposure: 0.1,
        shutter: 500,
      },
    },
    {
      name: 'Cloud tops',
      view: 'chase',
      conditions: {
        weather: 1,
        time: 13.5,
        azimuth: 60,
        cloud: 84,
        visibility: 50,
        bank: 37,
        aperture: 8,
        exposure: -0.2,
        shutter: 800,
      },
    },
    {
      name: 'Last light',
      view: 'underside',
      conditions: {
        weather: 1,
        time: 19.25,
        azimuth: -80,
        cloud: 55,
        visibility: 42,
        bank: 14,
        aperture: 4,
        exposure: 0.3,
        shutter: 200,
      },
    },
  ],
}

// A custom or shuffled shot has no position in the preset list. Use Original
// as its starting point so either arrow lands on a named composition.
export function cycleChoice<T>(choices: readonly T[], current: T, direction: -1 | 1): T {
  const index = Math.max(0, choices.indexOf(current))
  return choices[(index + direction + choices.length) % choices.length]
}

export function adjacentPreset(id: AircraftId, current: string, direction: -1 | 1) {
  const keys = ['original', ...scenes[id].map((_, index) => String(index))]
  return cycleChoice(keys, current, direction)
}

// Sample the camera around full-aircraft views. Keep daylight, exposure and
// cloud cover in ranges that leave the aircraft and landscape legible.
export function randomScene(id: AircraftId, random = Math.random): Composition & { offset: CameraOffset } {
  const integer = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))
  const pick = <T>(values: readonly T[]) => values[integer(0, values.length - 1)]
  const weather = pick([0, 1, 1, 1, 2, 3])
  const time = integer(75, 230) / 12
  const compensation = (weather >= 2 ? 3 : -1) + (time < 7 || time > 18 ? 2 : 0)
  return {
    view: pick(['formation', 'profile', 'nose', 'chase', 'underside'] as const),
    offset: { bearing: (random() - 0.5) * 0.8, elevation: (random() - 0.5) * 0.36 },
    conditions: {
      weather,
      time,
      azimuth: integer(-180, 180),
      visibility: weather === 3 ? integer(18, 34) : integer(30, 50),
      cloud: weather === 0 ? integer(0, 20) : id === 'spitfire' ? integer(28, 92) : integer(3, 38),
      bank: integer(-45, 45),
      ...(id === 'spitfire' ? {} : { dive: integer(0, id === 'stuka' ? 58 : 22) }),
      shutter: pick([125, 200, 320, 500, 800, 1250]),
      aperture: pick([3.5, 4, 5.6, 6.3, 8, 11]),
      exposure: (compensation + integer(-2, 2)) / 10,
    },
  }
}
