import { factory, type AircraftId, type ProjectDefaults, type Settings } from '../settings.ts'

// The panel, file importer and local project writer share one set of limits.
export const ranges = {
  time: [4.5, 21, 1 / 12],
  azimuth: [-180, 180, 1],
  cloud: [0, 100, 1],
  visibility: [1, 50, 1],
  bank: [-60, 60, 1],
  dive: [0, 80, 1],
  lens: [24, 120, 1],
  aperture: [1.4, 16, 0.1],
  exposure: [-2, 2, 0.1],
  rpm: [600, 3000, 10],
  cloudDensity: [0, 3, 0.01],
  cloudScale: [0.25, 3, 0.01],
  haze: [0, 4, 0.01],
  sunlight: [0, 3, 0.01],
  fill: [0, 3, 0.01],
  rim: [0, 3, 0.01],
  reflections: [0, 3, 0.01],
  shadows: [0, 1, 0.01],
  softness: [0, 6, 0.1],
  canopy: [0, 2, 0.01],
  bloom: [0, 4, 0.01],
  vignette: [0, 2, 0.01],
  grain: [0, 4, 0.01],
  contrast: [0.25, 2, 0.01],
  saturation: [0, 2, 0.01],
  rotateSpeed: [0.05, 3, 0.01],
  zoomSpeed: [0.05, 3, 0.01],
  panSpeed: [0.05, 3, 0.01],
} as const
export const options = {
  weather: [0, 1, 2, 3],
  film: ['off', 'mono', 'colour'],
  shutter: [100, 125, 200, 320, 500, 800, 1250, 2000],
} as const
export const maxBytes = 16384
export type Preset = { version: 1; aircraft: AircraftId; settings: Settings }
export function preset(aircraft: AircraftId, settings: Settings): Preset {
  return { version: 1, aircraft, settings: { ...settings } }
}
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}
export function isAircraft(value: unknown): value is AircraftId {
  return typeof value === 'string' && Object.hasOwn(factory, value)
}
function valid(key: keyof Settings, v: unknown) {
  if (key in options) return (options[key as keyof typeof options] as readonly unknown[]).includes(v)
  if (key in ranges) {
    const [min, max, step] = ranges[key as keyof typeof ranges]
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) return false
    const n = (v - min) / step
    return Math.abs(n - Math.round(n)) < 1e-6
  }
  if (typeof factory.il2[key] === 'boolean') return typeof v === 'boolean'
  return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
}

function validateSettings(id: AircraftId, value: unknown): asserts value is Settings {
  if (!record(value)) throw Error('Missing settings.')
  const base = factory[id]
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(base, key)) throw Error('Unknown setting “' + key + '”.')
  }
  for (const key of Object.keys(base) as (keyof Settings)[]) {
    const fixed = key === 'dive' && id === 'spitfire'
    if (fixed ? value[key] !== base[key] : !valid(key, value[key]))
      throw Error('Invalid or missing setting “' + key + '”.')
  }
}
export function parsePreset(value: unknown): Preset {
  if (!record(value) || value.version !== 1 || !isAircraft(value.aircraft) || Object.keys(value).length !== 3)
    throw Error('Choose a version 1 Airframe preset.')
  validateSettings(value.aircraft, value.settings)
  return preset(value.aircraft, value.settings)
}
export function validateProject(value: unknown): asserts value is ProjectDefaults {
  if (!record(value)) throw Error('Invalid project defaults.')
  for (const [id, settings] of Object.entries(value)) {
    if (!isAircraft(id)) throw Error('Unknown aircraft “' + id + '”.')
    validateSettings(id, settings)
  }
}
