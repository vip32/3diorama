import { Group, MathUtils, Vector3 } from 'three'
import { stationsFor, hardHelmet, helicopterCrew, type CrewPose, type CrewStation } from './crew'
import { updateAviator } from './pilot'
import { updateCrewBody } from './uh1hCrew'

// Sight lines through the individual windscreen and sliding hood panes,
// with azimuth in radians from seat forward and rise per metre.
// Aft stations use their own local axes.
type SightLine = [azimuth: number, rise: number]
const bearings: Record<string, SightLine[]> = {
  ah1g: [
    [0.613, -0.035],
    [-0.586, -0.095],
  ],
  bf110: [
    [1.06, -0.096],
    [-0.45, 0.26],
  ],
  stuka: [
    [1.25, 0.39],
    [-1.43, 0.34],
  ],
  il2: [
    [0.65, 0.1],
    [-0.58, 0.15],
  ],
  spitfire: [[1.35, 0.15]],
  hurricane: [[0.81, -0.1]],
  p51: [[1, 0.19]],
  p38: [[0.48, 0.1]],
  bf109: [[0.79, 0.4]],
  fw190: [[1.25, 0.15]],
  a1h: [[1.2, 0.15]],
  f4: [
    [1, 0.19],
    [-1, 0.19],
  ],
}

// Keep all station coordinates relative to the person. The cabin seats
// face outboard, and both the cockpit and airframe have their own offsets.
export function aircraftCrew(root: Group, id: string) {
  const helicopter = helicopterCrew(id)
  const headName = helicopter
    ? id === 'ch47a'
      ? 'APH-5A and boom microphone'
      : 'SPH-4 and boom microphone'
    : hardHelmet(id)
      ? 'Flight helmet and sun visor'
      : 'Flying helmet and goggles'
  const updateBody = helicopter ? updateCrewBody : updateAviator
  function bind(station: CrewStation, person: Group) {
    const head = person.getObjectByName(headName)!
    const door = station === 'Door gunner' || station === 'Crew chief'
    const side = station === 'Door gunner' || station === 'Copilot' ? 1 : -1
    const gazeOrigin = head
      .getObjectByName('Left eye')!
      .position.clone()
      .lerp(head.getObjectByName('Right eye')!.position, 0.5)
    const eyes = () => head.localToWorld(gazeOrigin.clone())
    let reach = 0
    function apply(pose: CrewPose) {
      // Widen the initial portrait as a gunner leans over the mount.
      // Manual camera moves still take precedence in the viewer.
      reach = door ? MathUtils.smoothstep(pose.lean, 4, 14) : 0
      person.visible = pose.visible
      updateBody(person, pose)
      person.updateWorldMatrix(true, true)
    }
    function framing() {
      // Frame at eye depth while keeping helmet clearance when looking down.
      const centre = eyes()
      const up = new Vector3(0, 1, 0).transformDirection(person.matrixWorld)
      const dip = head.getWorldPosition(new Vector3()).sub(centre).dot(up)
      centre.addScaledVector(up, Math.max(-0.048, dip - 0.054))
      if (station === 'Flight engineer') {
        // Look up through the forward half of the cargo hatch, clear of
        // the curved hook carriage. Local -X points down to the load.
        const axis = new Vector3(-1, 0.29, 0.04).transformDirection(person.matrixWorld)
        centre.addScaledVector(up, 0.036)
        return { centre, axis, span: 0.52, height: 0.43, lens: 78 }
      }
      if (!helicopter || id === 'ah1g') {
        const [angle, rise] = bearings[id]?.[station === 'Pilot' ? 0 : 1] ?? [0.92, 0.17]
        const axis = new Vector3(-Math.cos(angle), rise, Math.sin(angle)).transformDirection(
          person.matrixWorld,
        )
        return { centre, axis, span: 0.59, height: 0.5, lens: 94 }
      }
      if (reach) {
        const across = new Vector3(0, 0, 1).transformDirection(person.matrixWorld)
        centre.addScaledVector(up, -0.071 * reach).addScaledVector(across, side * 0.022 * reach)
      }
      const azimuth = side * (person.userData.bench ? 1.24 : door ? 0.32 - 0.42 * reach : 0.57)
      const axis = new Vector3(-Math.cos(azimuth), door ? -0.035 + 0.155 * reach : 0.085, Math.sin(azimuth))
      axis.transformDirection(person.matrixWorld)
      return {
        centre,
        axis,
        span: door ? 0.54 : 0.65,
        height: door ? 0.496 + 0.19 * reach : 0.56,
        lens: door ? 82 : 94,
      }
    }
    function direction(point: Vector3) {
      return person.worldToLocal(point.clone()).sub(person.worldToLocal(eyes()))
    }
    return { person, apply, framing, direction }
  }
  // The Huey has a second seated pose for each door crew member. Only
  // the station's parent changes visibility when the cabin is closed.
  const slots = new Map(
    stationsFor(id).map((station) => [
      station,
      root.getObjectsByProperty('name', station).map((person) => bind(station, person as Group)),
    ]),
  )
  return (station: CrewStation) => {
    const positions = slots.get(station)!
    return positions.find((slot) => slot.person.parent?.visible) ?? positions[0]
  }
}
