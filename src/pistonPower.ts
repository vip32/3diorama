import * as T from 'three'
import type { P } from './geometry'
import type { JetPower } from './jetPower'
import type { AircraftId } from './settings'

export type PistonPower = 'cruise' | 'climb' | 'full'
export type EnginePower = JetPower | PistonPower

// Estimated slipstream reach (m), optical density and relative light at the
// mouth. Phase selects a fixed instant for the photograph so six-pipe banks
// don't all light up at the same two mouths. The Lightning's turbines and
// bypasses show much less direct combustion light than a short ejector.
export const pistonProfiles = {
  spitfire: { reach: 1.65, smoke: 0.044, light: 1, phase: 0.3 },
  hurricane: { reach: 1.61, smoke: 0.063, light: 0.85, phase: 0.3 },
  p51: { reach: 1.68, smoke: 0.041, light: 1, phase: 0.05 },
  p38: { reach: 2.28, smoke: 0.045, light: 0.055, phase: 0.3 },
  bf109: { reach: 1.56, smoke: 0.054, light: 0.94, phase: 0.84 },
  bf110: { reach: 1.65, smoke: 0.055, light: 0.9, phase: 0.48 },
  fw190: { reach: 1.58, smoke: 0.073, light: 0.76, phase: 0.3 },
  il2: { reach: 1.89, smoke: 0.064, light: 0.87, phase: 0.68 },
  stuka: { reach: 1.91, smoke: 0.057, light: 0.91, phase: 0.94 },
  a1h: { reach: 2.43, smoke: 0.093, light: 0.64, phase: 0.3 },
}
export const isPiston = (id: AircraftId): id is keyof typeof pistonProfiles => id in pistonProfiles

// Keep the outlet with the part that defines its lip. These anchors need no
// geometry, draw calls, GLB nodes or entries in the occlusion bake.
type Discharge = 'ejector' | 'turbine' | 'bypass'
type Port = {
  centre: T.Vector3
  radius: number
  direction: T.Vector3
  kind: Discharge
  aspect: number
  hub: number
}
type Motion = (power: PistonPower) => void
const motions = new WeakMap<T.Object3D, Motion>()
const anchors = new WeakMap<T.Object3D, Port[]>()
const mounted = new WeakMap<T.Object3D, { ports: Port[]; power: PistonPower; adjust: Motion[] }>()
export const maxPorts = 24 // four banks on the Bf 110

export function pistonMotion(part: T.Object3D, move: Motion) {
  motions.set(part, move)
}

export function pistonPort(
  group: T.Object3D,
  centre: P,
  radius: number | (() => number),
  direction: P,
  // Height / width in a plane normal to flow. Hub is the fraction of
  // the outer radius occupied by the Lightning's central cooling hood.
  { kind = 'ejector', aspect = 1, hub = 0 }: { kind?: Discharge; aspect?: number; hub?: number } = {},
) {
  const ports = anchors.get(group) ?? []
  ports.push({
    kind,
    aspect,
    hub,
    centre: new T.Vector3(...centre),
    get radius() {
      return typeof radius === 'number' ? radius : radius()
    },
    direction: new T.Vector3(...direction).normalize(),
  })
  anchors.set(group, ports)
}

export function pistonEngine(root: T.Object3D) {
  return mounted.get(root)
}

export function setPistonPower(root: T.Object3D, power: PistonPower) {
  const engine = mounted.get(root)
  if (engine) {
    if (engine.power === power) return
    for (const move of engine.adjust) move(power)
    engine.power = power
    return
  }
  // Resolve nested engine groups only once. The root's factory offset and
  // the diorama's bank and dive are applied by the lens at exposure time.
  const ports: Port[] = []
  const adjust: Motion[] = []
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  root.traverse((part) => {
    const move = motions.get(part)
    if (move) adjust.push(move)
    const local = anchors.get(part)
    if (!local) return
    const matrix = new T.Matrix4().multiplyMatrices(inverse, part.matrixWorld)
    const scale = matrix.getMaxScaleOnAxis()
    for (const port of local) {
      ports.push({
        kind: port.kind,
        aspect: port.aspect,
        hub: port.hub,
        centre: port.centre.clone().applyMatrix4(matrix),
        get radius() {
          return port.radius * scale
        },
        direction: port.direction.clone().transformDirection(matrix),
      })
    }
  })
  if (!ports.length || ports.length > maxPorts) throw new Error('Invalid exhaust port count for ' + root.name)
  for (const move of adjust) move(power)
  mounted.set(root, { ports, power, adjust })
}
