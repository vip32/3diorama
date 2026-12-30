import * as T from 'three'
import { consoleDetails } from './consoleDetails'
import { dashboard, dimensions } from './dashboard'
import { assemble, isJet, type FlightKit } from './flightKit'
import { paint, workshop, type P } from './geometry'
import { aviator } from './pilot'
import { flightSeat } from './seat'

// Keep the furniture in the seat's coordinate frame, including the two
// rear-facing gun positions. The crew themselves remain independently posed.
export function crewStation(parent: T.Group, kit: FlightKit, rear = false) {
  const station = new T.Group()
  station.name = rear ? 'Rear crew station' : 'Pilot station'
  parent.add(station)
  flightSeat(station, kit, rear)
  consoleDetails(station, kit, rear)
  aviator(station, kit, rear)
  return station
}

// Build the support, padded coaming and reflector sight in the same
// millimetre coordinates as the dial artwork, facing aft towards the seat.
export function instruments(parent: T.Group, kit: FlightKit, at: P, rear = false) {
  const panel = dashboard(parent, kit.cockpit, rear)
  panel.position.set(...at)
  const parts = new T.Group()
  const { block, tube, rod } = workshop(parts)
  const [width, height] = dimensions[kit.cockpit]
  const z = width / 2,
    y = height / 2
  const jet = isJet(kit.cockpit)
  const depth = {
    raf: 170,
    luftwaffe: 100,
    vvs: 92,
    usaf: 260,
    vpaf: 240,
    bf109: 120,
    bf110: 132,
    fw190: 150,
    p51: 160,
    p38: 165,
  }[kit.cockpit]
  const casing = kit.helmet.clone()
  casing.name = 'Instrument housing'
  casing.color.set(jet ? '#303434' : '#242724')
  casing.roughness = 1
  const pad = jet ? kit.rubber : kit.edge
  block([-depth / 2 - 0.5, 0, 0], [depth, height + 9, width + 12], casing, 7)
  const overhang = jet ? 36 : 6
  block([(overhang - depth) / 2, y + 5, 0], [depth + overhang, 10, width + 15], kit.rubber, 4)
  // Pad the lip, turn it down over the ends of the plate and tuck a bead
  // under the binding. Leave the instrument faces free of overlaps.
  for (const s of [-1, 1]) {
    const curve: P[] = [
      [overhang, y + 8, 0],
      [overhang, y + 8, z * 0.45 * s],
      [overhang, y + 8, (z - 25) * s],
      [overhang, y + 5, (z - 1) * s],
      [overhang, y - 8, (z + 8) * s],
      [3, y - 59, (z + 8) * s],
      [1, y - 94, (z + 8) * s],
    ]
    tube(curve, jet ? 10 : 8, pad)
    tube(
      curve.map(([x, h, b]) => [x + 6, h - 5, b]),
      1.2,
      kit.dark,
    )
    rod([1, y - 96, s * (z + 8)], [1, y - 84, s * (z + 8)], 9, kit.dark)
    rod([2, y - 90, s * (z + 8)], [11, y - 90, s * (z + 8)], 3, kit.steel, 3, 8)
    // Slotted demister outlets and retaining bands on top of the shroud.
    for (let i = 0; i < 5; i++) {
      const side = s * (z - 104 + 16 * i)
      block([-depth * 0.56, y + 10, side], [depth * 0.51, 2, 8], kit.dark, 1)
    }
  }
  if (!rear) {
    const firstSightPart = parts.children.length
    const x = jet ? -87 : -45
    const lens = jet ? 43 : 32
    const top = y + (jet ? 46 : 54)
    const w = lens + 18
    const rise = jet ? 81 : 95
    block([x, y + 27, 0], [2 * w, top - y - 4, 2 * w], casing, 7)
    block([x + w - 1, y + 29, 0], [13, 30, 2 * w - 5], pad, 6)
    rod([x, top - 5, 0], [x, top + 7, 0], lens + 4, kit.dark, lens + 4, 32)
    rod([x, top + 7, 0], [x, top + 8, 0], lens + 1, kit.steel, lens + 1, 32)
    rod([x, top + 8, 0], [x, top + 9, 0], lens, paint('#476155', 0.1, 0.71), lens, 32)
    for (const s of [-1, 1]) {
      const arm = s * w
      rod([x + 35, top - 14, arm], [x + 13, top + rise, arm], 3.7, kit.dark)
      rod([x - 9, top - 16, arm], [x + 28, top + 20, arm], 3.5, kit.dark)
      rod([x + 27, top + 17, arm - 4], [x + 27, top + 17, arm + 4], 4.7, kit.steel, 4.7, 9)
      rod([x + 13, top + rise - 4, arm - 3], [x + 13, top + rise - 4, arm + 3], 4, kit.dark)
    }
    const glass = new T.MeshPhysicalMaterial({
      name: 'Reflector sight glass',
      transparent: true,
      opacity: 0.27,
      roughness: 0.08,
      color: '#9fcab9',
      metalness: 0.37,
      depthWrite: false,
    })
    block([x + 22, top + rise / 2, 0], [5, rise, w * 2], glass, 2).rotation.z = 0.19
    if (kit.cockpit === 'fw190') {
      // Revi mounting is offset to starboard on the A-1 casting,
      // between the ammunition indicator and the clock.
      for (const part of parts.children.slice(firstSightPart)) part.position.z -= 39
      block([8, y - 7, -39], [16, 49, 64], casing, 4)
      block([17, y - 13, -39], [6, 22, 48], pad, 3)
      for (const z of [-62, -16]) rod([15, y - 4, z], [20, y - 4, z], 3, kit.steel, 3, 6)
    }
  }
  assemble(panel, parts)
}
