import * as T from 'three'
import { grid, workshop, type P } from './geometry'
import { flyingHelmet } from './flyingHelmet'
import { jetHelmet } from './jetHelmet'
import { flightSuit } from './flightSuit'
import { assemble, isJet, type FlightKit } from './flightKit'

// Route the flexible oxygen hose from the *posed* mask to the chest.
// A fixed hose rotates through the shoulder when the pilot looks aside.
function oxygen(group: T.Group, outlet: T.Vector3, k: FlightKit, rear: boolean) {
  const jet = isJet(k.service)
  // The rear gunners need both wrists free outboard of the hose.
  const gunner = rear && !jet
  const path = new T.CatmullRomCurve3([
    outlet,
    outlet.clone().add(new T.Vector3(-0.031, -0.052, gunner ? 0.051 : 0.012)),
    new T.Vector3(gunner ? -0.184 : jet ? -0.228 : -0.202, gunner ? 0.267 : 0.238, gunner ? 0 : 0.105),
    new T.Vector3(gunner ? -0.158 : -0.193, 0.172, gunner ? 0.01 : 0.149),
    new T.Vector3(-0.147, 0.091, gunner ? -0.024 : 0.166),
  ])
  const rings = Math.round(path.getLength() / 0.0085),
    n = rings * 5
  const frames = path.computeFrenetFrames(n, false)
  const { mesh, rod, tube } = workshop(group)
  mesh(
    grid(
      n,
      14,
      (u, v) => {
        const i = Math.round(u * n),
          a = 2 * Math.PI * v
        const radius = 0.0168 + 0.0022 * Math.cos(rings * 2 * Math.PI * u)
        const p = path
          .getPointAt(u)
          .addScaledVector(frames.normals[i], radius * Math.cos(a))
          .addScaledVector(frames.binormals[i], radius * Math.sin(a))
        return [p.x, p.y, p.z, u, v]
      },
      true,
    ),
    k.rubber,
  ).name = 'Corrugated oxygen hose'
  for (const d of [0.026, 0.843, 0.947]) {
    const at = (t: number): P => path.getPointAt(t).toArray()
    rod(at(d), at(d + 0.033), 0.02, k.mask, 0.02, 20)
    rod(at(d + 0.004), at(d + 0.015), 0.0206, k.steel, 0.0206, 20)
  }
  tube(
    Array.from({ length: 17 }, (_, i) =>
      path
        .getPointAt(i / 16)
        .addScaledVector(frames.normals[Math.round((n * i) / 16)], 0.019)
        .toArray(),
    ),
    0.0025,
    k.dark,
  )
}

// Placement refers to the seat centreline. The rear gunners sit facing
// aft, while the two jet crew look in different directions along the run.
export function aviator(parent: T.Group, kit: FlightKit, rear = false) {
  const { service } = kit,
    jet = isJet(service)
  const pilot = new T.Group()
  pilot.name = rear ? (jet ? 'Backseater' : service === 'vvs' ? 'Rear gunner' : 'Radio operator') : 'Pilot'
  parent.add(pilot)
  const suit = new T.Group()
  const sleeves = rear && !jet ? suit : new T.Group()
  flightSuit(suit, sleeves, kit, rear)
  assemble(pilot, suit)
  const head = new T.Group()
  head.name = jet ? 'Flight helmet and sun visor' : 'Flying helmet and goggles'
  head.position.set(rear ? -0.018 : -0.009, 0.478, rear ? -0.012 : 0.011)
  const yaw = rear
    ? jet
      ? -0.29
      : -0.56
    : { raf: 0.41, vvs: 0.3, usaaf: 0.37, usaf: 0.34, luftwaffe: 0.2, jagd: 0.33, vpaf: 0.27 }[service]
  const pitch = rear ? (jet ? 0.17 : -0.055) : jet ? 0.09 : 0.035
  head.rotation.set(rear ? 0.05 : -0.055, yaw, pitch, 'YXZ')
  pilot.add(head)
  const socket = jet ? jetHelmet(head, kit, rear) : flyingHelmet(head, kit, service, rear)
  head.updateMatrix()
  oxygen(pilot, new T.Vector3(...socket).applyMatrix4(head.matrix), kit, rear)
  // An interior camera can retain the hands on the controls without
  // looking through the back of the helmet, mask or life jacket.
  if (sleeves !== suit) {
    const arms = new T.Group()
    arms.name = 'Hands on controls'
    assemble(arms, sleeves)
    pilot.add(arms)
  }
  return pilot
}
