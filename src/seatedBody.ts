import * as T from 'three'
import { neckColour } from './crewFace'
import { helicopterCrew, type CrewStation } from './crew'
import { flightSuit } from './flightSuit'
import { isJet, type FlightKit } from './flightKit'
import { assembleSkin, fitTorso, grasp, type Grip } from './crewContacts'
import type { RigSide } from './characterRig'

export interface RestingHands {
  hand(parts: T.Group, kit: FlightKit, side: number, elbow: T.Vector3, arm: RigSide): ReturnType<typeof grasp>
}

// Bind the clothing, fingers and elbows to the same contact points.
// Station builders supply the restraints, foot positions and headroom.
export function seatedBody(
  pilot: T.Group,
  k: FlightKit,
  identity: number,
  station: CrewStation,
  rear: boolean,
  grip: ((side: number) => Grip) | RestingHands,
) {
  const upright = helicopterCrew(k.aircraft)
  const suit = new T.Group(),
    sleeves = new T.Group()
  // The US summer glove has a hide palm and a knit back. Earlier
  // gauntlets keep both faces in leather and the raised finger seams.
  if (!upright && k.service === 'usaf') {
    const palm = k.leather.clone()
    palm.name = k.glove.name
    palm.color.copy(k.glove.color).multiplyScalar(0.77)
    k = { ...k, glove: palm, edge: k.glove }
  } else if (!upright) k = { ...k, edge: k.glove }
  const skin = k.skin.clone()
  skin.color.set(neckColour(identity))
  const limbs: [RigSide, RigSide] = [limb(-1), limb(1)]
  function limb(s: number): RigSide {
    return {
      shoulder: new T.Vector3(0.004, upright ? 0.295 : 0.257, 0.176 * s),
      elbow: new T.Vector3(),
      wrist: new T.Vector3(),
      palm: new T.Vector3(),
      digits: [],
      hip: new T.Vector3(),
      knee: new T.Vector3(),
      ankle: new T.Vector3(),
      toe: new T.Vector3(),
    }
  }
  flightSuit(suit, sleeves, { ...k, skin }, rear, station, (side, elbow) => {
    const index = side < 0 ? 0 : 1
    const arm = limbs[index]
    const start = sleeves.children.length
    const contact =
      typeof grip === 'function'
        ? grasp(sleeves, k, grip(side), side, elbow, arm)
        : grip.hand(sleeves, k, side, elbow, arm)
    for (const piece of sleeves.children.slice(start)) {
      piece.userData.hand = true
      piece.userData.side = index
    }
    arm.elbow.copy(elbow).multiplyScalar(0.001)
    arm.wrist.copy(contact.wrist).multiplyScalar(0.001)
    arm.palm.multiplyScalar(0.001)
    for (const point of arm.digits.flat()) point.multiplyScalar(0.001)
    return contact
  })
  const torso = new T.Group()
  torso.name = 'Restrained torso'
  pilot.add(torso)
  const shirt = assembleSkin(torso, suit, ({ material, userData }) => {
    if (userData.upperSleeve) return 'sleeve'
    if (material === skin) return 'neck'
    if (material === k.web && isJet(k.service) && !(upright && rear)) return 'restraint'
    if (userData.harness || material === k.web || material === k.steel) return 'harness'
    return 'body'
  })
  if (upright) fitTorso(torso)
  const arms = new T.Group()
  arms.name = typeof grip === 'function' ? 'Hands on controls' : 'Hands on knees'
  pilot.add(arms)
  const cuffs = assembleSkin(arms, sleeves, (piece) => (piece.userData.hand ? 'hand' : 'forearm'))
  return { limbs, shirt, cuffs }
}
