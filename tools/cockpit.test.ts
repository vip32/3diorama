import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Mesh, SRGBColorSpace, Vector3 } from 'three'
import { models } from '../src/models'
import { crewStations } from '../src/phantomDetails'
import { cockpit } from '../src/cockpit'
import { cockpit as hurricaneCockpit } from '../src/hurricaneDetails'
import { cockpit as thudCockpit } from '../src/f105dDetails'
import { cockpit as crusaderCockpit } from '../src/f8eDetails'
import { cockpit as freedomCockpit } from '../src/f5aDetails'
import { cockpit as hueyCockpit } from '../src/uh1h'
import { cockpit as cobraCockpit } from '../src/ah1g'
import { cockpit as chinookCockpit } from '../src/ch47a'
import { cockpit as skyraiderCockpit } from '../src/a1hDetails'
import { cockpit as migCockpit } from '../src/mig21Details'
import { cockpit as bf110Cockpit } from '../src/bf110Details'
import { cockpit as bf109Cockpit } from '../src/bf109Details'
import { cockpit as fw190Cockpit } from '../src/fw190Details'
import { cockpit as p38Cockpit } from '../src/p38Details'
import { cockpit as p51Cockpit, glassHalf, glazing } from '../src/p51Details'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('Mustang radio and battery sit behind the armour and inside the sliding hood', () => {
  const aircraft = new Group()
  p51Cockpit(aircraft)
  const bounds = (name: string) => new Box3().setFromObject(aircraft.getObjectByName(name)!, true)
  const radio = bounds('SCR-522')
  const battery = bounds('Battery case')
  assert(radio.min.x > bounds('Head armour').max.x)
  assert(battery.min.x > radio.max.x)
  for (const item of [radio, battery]) {
    const { x, y, z } = item.max
    assert(y > glazing(x).low && y < glazing(x).top)
    assert(Math.max(z, -item.min.z) < glassHalf(x, y))
  }
})

for (const model of models) {
  test(model.id + ' cockpit has textured seats, instruments and canopy fittings', async () => {
    // Skip painting the entire airframe where a standalone cockpit builder exists.
    const builders: Partial<Record<string, (parent: Group) => void>> = {
      f4: crewStations,
      spitfire: cockpit,
      hurricane: hurricaneCockpit,
      mig21: migCockpit,
      f5a: freedomCockpit,
      f8e: crusaderCockpit,
      f105d: thudCockpit,
      a1h: skyraiderCockpit,
      uh1h: hueyCockpit,
      ah1g: cobraCockpit,
      ch47a: chinookCockpit,
      bf109: bf109Cockpit,
      bf110: bf110Cockpit,
      fw190: fw190Cockpit,
      p51: p51Cockpit,
      p38: p38Cockpit,
    }
    const build = builders[model.id]
    const aircraft = build ? new Group() : (await model.load()).build()
    build?.(aircraft)
    const pilot = aircraft.getObjectByName('Pilot')!
    const panel = aircraft.getObjectByName('Instrument panel')!
    const [bearing, elevation, span, , lens] = model.views.instruments
    const facing = new Vector3().setFromSphericalCoords(1, Math.PI / 2 - elevation, bearing)
    assert(facing.x > 0.8 && facing.y > 0 && lens >= 24 && lens <= 120)
    const seat = panel.worldToLocal(pilot.getWorldPosition(new Vector3()))
    assert(seat.x > 0.25 && seat.x < 0.45 && Math.abs(seat.z) < 0.01)
    assert(pilot.getObjectByName('Hands on controls')?.getObjectByName('Gauntlet'))
    const stations = [aircraft.getObjectByName('Pilot station')!]
    if (model.id === 'f4' || !build) stations.push(aircraft.getObjectByName('Rear crew station')!)
    for (const station of stations) {
      const seating =
        model.id === 'il2' && station.name === 'Rear crew station'
          ? ['Gunner canvas sling']
          : ['Seat frame', 'Headrest hide']
      for (const name of [...seating, 'Engraved switch plates']) {
        const part = station.getObjectByName(name)
        assert(part instanceof Mesh && part.material.map, name)
      }
    }
    const panels = [panel]
    assert.equal(Boolean(model.views.rearInstruments), model.id === 'f4')
    if (model.views.rearInstruments) {
      panels.push(aircraft.getObjectByName('Rear instrument panel')!)
      const rear = aircraft.getObjectByName('Backseater')!
      assert(rear.getObjectByName('Hands on controls')?.getObjectByName('Gauntlet'))
    }
    for (const station of panels) {
      const face = station.getObjectByName('Engraved instrument fascia')
      const glass = station.getObjectByName('Instrument glass')
      assert(face instanceof Mesh && glass instanceof Mesh)
      const bounds = new Box3().setFromObject(face, true).getSize(new Vector3())
      assert(bounds.z > 0.5 && bounds.z < span && bounds.y > 0.24)
      assert.equal(glass.material.map, face.material.map)
      // This dial atlas carries live weathering. Its shader also samples
      // the physical map on every surface sharing the colour atlas.
      if (model.id === 'hurricane') assert.equal(glass.material.roughnessMap, face.material.roughnessMap)
      assert(glass.material.roughness < face.material.roughness)
      assert(face.material.map.image.width >= 1500)
    }
    for (const name of ['Engraved instrument fascia', 'Worn canopy enamel', 'Slotted canopy fasteners']) {
      const part = aircraft.getObjectByName(name)
      assert(part instanceof Mesh, name)
      assert(part.geometry.index && part.geometry.attributes.uv)
      assert(part.material.bumpMap && part.material.roughnessMap && part.material.metalnessMap)
      assert.equal(part.material.map.colorSpace, SRGBColorSpace)
    }
  })
}
