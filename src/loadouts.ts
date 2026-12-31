import { Group, type Object3D } from 'three'
import { inflateSync } from 'three/addons/libs/fflate.module.js'
import { applyOcclusion, solidParts, transferSize, transferStride } from './occlusion'
import { rackName } from './bf110Stores'
import { mountedPhantomBombs } from './phantomDetails'
import { mountedStukaBomb } from './stuka'
import { addIl2Rockets } from './ilyushin'
import { addF105Tanks } from './f105dTanks'
import { addP51Tanks } from './p51Tanks'
import { addHueyGunship } from './uh1hGunship'
import { addTwinDoorGuns } from './uh1hTwins'
import { cabinGlazing, closedSliders, openDoors } from './uh1hCargoDoors'
import { transitCrew } from './uh1hTransit'
import { inboardLaunchers } from './ah1gStores'
import { supplyLoad, jeepLoad, recoveryLoad, coralLoad } from './ch47aCargo'
import type { AircraftId } from './settings'

type StoreBuilder = (group: Group, aircraft: Group) => void

export interface Loadout {
  id: string
  label: string
  hide?: (part: Object3D) => boolean
  add?: StoreBuilder | StoreBuilder[]
  active?: (root: Group, on: boolean) => void
}

const named =
  (...names: string[]) =>
  (part: Object3D) =>
    names.includes(part.name)

// The first entry always matches the static GLB and the original scene.
// Keep the mounting hardware unless this fit replaces the entire carrier.
export const loadouts: Partial<Record<AircraftId, Loadout[]>> = {
  il2: [
    { id: 'empty', label: 'Empty rails' },
    { id: 'rockets', label: '4 RS-82 rockets', add: addIl2Rockets },
  ],
  bf110: [
    { id: 'study', label: 'Fighter-bomber · study' },
    { id: 'fornebu', label: 'Fornebu · 9 April', hide: named(rackName) },
  ],
  p51: [
    { id: 'return', label: 'Empty racks' },
    { id: 'escort', label: '2 × 75 gal tanks', add: addP51Tanks },
  ],
  p38: [
    { id: 'escort', label: '2 × 150 gal tanks' },
    { id: 'empty', label: 'Empty racks', hide: named('150 US gal drop tank') },
  ],
  f5a: [
    { id: 'mixed', label: '2 bombs + 2 canisters' },
    { id: 'napalm', label: '2 napalm canisters', hide: named('Olive-drab bomb') },
    { id: 'bombs', label: '2 bombs', hide: named('Napalm canister') },
    { id: 'empty', label: 'Wingtip tanks only', hide: named('Napalm canister', 'Olive-drab bomb') },
  ],
  f8e: [
    { id: 'patrol', label: '4 Sidewinders' },
    { id: 'pair', label: '2 Sidewinders', hide: named('Lower AIM-9D Sidewinder') },
    { id: 'empty', label: 'Empty rails', hide: named('Lower AIM-9D Sidewinder', 'Upper AIM-9D Sidewinder') },
  ],
  a1h: [
    { id: 'strike', label: '6 bombs + 2 tanks' },
    { id: 'tanks', label: '2 fuel tanks', hide: named('500 lb GP bomb') },
    { id: 'bombs', label: '6 bombs', hide: named('Auxiliary fuel tank') },
    { id: 'empty', label: 'Empty racks', hide: named('500 lb GP bomb', 'Auxiliary fuel tank') },
  ],
  ah1g: [
    { id: 'mixed', label: '38 rockets + 2 gun pods' },
    {
      id: 'rockets',
      label: '76 rockets · 4 pods',
      hide: named('M18A1 · minigun pod'),
      add: inboardLaunchers,
    },
    { id: 'empty', label: 'Turret only', hide: named('M18A1 · minigun pod', 'M159 · 19 tubes') },
  ],
  ch47a: [
    { id: 'coral', label: '105 mm howitzer + ammunition' },
    { id: 'supplies', label: 'Netted supplies', hide: named(coralLoad), add: supplyLoad },
    { id: 'jeep', label: 'M151A1 utility truck', hide: named(coralLoad), add: jeepLoad },
    { id: 'recovery', label: 'UH-1 recovery', hide: named(coralLoad), add: recoveryLoad },
    { id: 'empty', label: 'Empty hook', hide: named(coralLoad) },
  ],
  uh1h: [
    { id: 'slick', label: 'Slick · 2 door guns' },
    { id: 'gunship', label: 'Gunship · M21 study', add: addHueyGunship },
    {
      id: 'bushranger',
      label: 'Bushranger · twin M60s',
      hide: named('Port M23 and M60D', 'Starboard M23 and M60D'),
      add: [addHueyGunship, addTwinDoorGuns],
    },
  ],
  mig21: [
    { id: 'patrol', label: '2 R-3S + centre tank' },
    { id: 'missiles', label: '2 R-3S missiles', hide: named('PTB-490') },
    { id: 'tank', label: 'Centre tank only', hide: named('R-3S missile') },
    { id: 'empty', label: 'Empty rails', hide: named('R-3S missile', 'PTB-490') },
  ],
  f105d: [
    { id: 'full', label: '16 M117 bombs' },
    {
      id: 'range',
      label: '6 M117s + 2 tanks',
      hide: (part) =>
        part.name === 'Port inner rack' ||
        part.name === 'Starboard inner rack' ||
        (part.name === 'M117 · 750 lb' && part.parent?.name.endsWith(' outer pylon') === true),
      add: addF105Tanks,
    },
    { id: 'empty', label: 'Empty racks', hide: named('M117 · 750 lb') },
  ],
  f4: [
    { id: 'release', label: '4 bombs falling' },
    {
      id: 'mounted',
      label: '4 M117s on rack',
      hide: named('M117 · released'),
      add: mountedPhantomBombs,
    },
    { id: 'empty', label: 'Wing tanks only', hide: named('M117 · released') },
  ],
  stuka: [
    { id: 'release', label: 'Bomb falling' },
    {
      id: 'mounted',
      label: 'Bomb on cradle',
      hide: named('Released bomb'),
      add: mountedStukaBomb,
    },
    { id: 'empty', label: 'Empty rack', hide: named('Released bomb') },
  ],
}

// A closed Huey is a transport configuration. The door guns and
// gunship feeds cross the openings, so this has its own lighting bake.
export const transport: Loadout = {
  id: 'closed',
  label: 'Closed cabin · unarmed transport',
  hide: named(openDoors, 'Open door stations', 'Port M23 and M60D', 'Starboard M23 and M60D'),
  add(group, root) {
    closedSliders(group, root)
    transitCrew(group)
  },
  active: cabinGlazing,
}

export function lightingFits(id: AircraftId) {
  return id === 'uh1h' ? [...loadouts.uh1h!, transport] : loadouts[id]
}

export function lightingFile(id: AircraftId, fit: Loadout) {
  return id + '-' + fit.id + '.bin'
}

// Fetch one aircraft's lighting up front so changing its fit stays synchronous.
export async function loadLighting(
  { id, occlusion }: { id: AircraftId; occlusion: string },
  read: (file: string) => Promise<Uint8Array>,
) {
  const alternates =
    lightingFits(id)
      ?.slice(1)
      .map((fit) => lightingFile(id, fit)) ?? []
  const names = [occlusion, ...alternates]
  const data = await Promise.all(names.map(async (name) => [name, await read(name)] as const))
  const files = new Map(data)
  return (name: string) => {
    const bytes = files.get(name)
    if (!bytes) throw new Error('Missing lighting for ' + name)
    return bytes
  }
}

// Build any alternate stores once, at the end of the original vertex stream.
// The baker and viewer use the very same visibility rules and ordering.
export function prepareLoadouts(root: Group, choices: Loadout[]) {
  const hidden = choices.map(({ hide }) => {
    const parts: Object3D[] = []
    if (hide) {
      root.traverse((part) => {
        if (hide(part)) parts.push(part)
      })
      if (!parts.length) throw Error('Missing removable stores on ' + root.name)
    }
    return parts
  })
  // Both Huey gunships use the same forward guns and rocket pods. Keep
  // just one copy in the scene and in the baked vertex stream.
  const built = new Map<StoreBuilder, Group>()
  const additions = choices.map(({ add, label }) => {
    const builders = !add ? [] : Array.isArray(add) ? add : [add]
    return builders.map((build) => {
      const existing = built.get(build)
      if (existing) return existing
      const group = new Group()
      group.name = label
      build(group, root)
      group.visible = false
      root.add(group)
      built.set(build, group)
      return group
    })
  })
  let current = 0
  return (index: number) => {
    for (const part of hidden[current]) part.visible = true
    for (const part of hidden[index]) part.visible = false
    for (const group of additions[current]) group.visible = false
    for (const group of additions[index]) group.visible = true
    choices[current].active?.(root, false)
    choices[index].active?.(root, true)
    current = index
  }
}

// Patches are compressed XOR differences from the static aircraft, never
// from the previously selected fit. Reuse the live geometry and GPU buffers.
export function mountLoadouts(
  root: Group,
  id: AircraftId,
  base: Uint8Array,
  read: (file: string) => Uint8Array,
) {
  const choices = lightingFits(id)
  if (!choices) {
    applyOcclusion(root, base)
    return
  }
  if (transferSize(solidParts(root)) !== base.length)
    throw Error('Rebuild occlusion with npm run model -- ' + id)
  const select = prepareLoadouts(root, choices)
  const parts = solidParts(root)
  const live = new Uint8Array(transferSize(parts))
  live.set(base)
  applyOcclusion(root, live)
  return (index: number) => {
    const delta = index === 0 ? undefined : inflateSync(read(lightingFile(id, choices[index])))
    if (delta && delta.length !== live.length)
      throw Error('Rebuild loadout lighting with npm run model -- ' + id)
    let offset = 0
    for (const { geometry } of parts) {
      const transfer = geometry.getAttribute('blockedSky')
      const color = geometry.getAttribute('color')
      const end = offset + color.count * transferStride
      let changed = false
      for (let i = offset; i < end; i++) {
        const value = (base[i] ?? 0) ^ (delta?.[i] ?? 0)
        if (value === live[i]) continue
        changed = true
        live[i] = value
        if (i % transferStride === 0) {
          const start = 3 * ((i - offset) / transferStride)
          color.array.fill(value, start, start + 3)
        }
      }
      if (changed) transfer.needsUpdate = color.needsUpdate = true
      offset = end
    }
    select(index)
  }
}
