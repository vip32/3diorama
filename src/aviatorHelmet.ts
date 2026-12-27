import * as T from 'three'
import { type CrewPose } from './crew'
import { createCrewFace } from './crewFace'
import { assemble, type FlightKit, isJet } from './flightKit'
import { flyingHelmet } from './flyingHelmet'
import { jetHelmet } from './jetHelmet'

// Builders work in millimetres. Keep all pieces that move together in a
// separate material batch, avoiding a draw call per buckle and press stud.
export interface HelmetParts {
  fixed: T.Group
  visor: T.Group
  slider: T.Group
  mask: T.Group
  brow: T.Group
  release: T.Group
}

function moving(parent: T.Group, name: string, parts: T.Group) {
  const group = new T.Group()
  group.name = name
  group.userData.retractable = true
  assemble(group, parts)
  parent.add(group)
  return group
}

export function aviatorHelmet(head: T.Group, k: FlightKit, rear: boolean, identity: number) {
  const jet = isJet(k.service)
  head.name = jet ? 'Flight helmet and sun visor' : 'Flying helmet and goggles'
  const parts: HelmetParts = {
    fixed: new T.Group(),
    visor: new T.Group(),
    slider: new T.Group(),
    mask: new T.Group(),
    brow: new T.Group(),
    release: new T.Group(),
  }
  const track = jet ? jetHelmet(parts, k, rear) : undefined
  if (!jet) flyingHelmet(parts, k)
  assemble(head, parts.fixed)
  const hinged = k.service === 'vpaf'
  const visor = moving(
    head,
    hinged ? 'Hinged sun visor' : jet ? 'Sliding sun visor' : 'Goggles and elastic',
    parts.visor,
  )
  const knob = track && !hinged && moving(head, 'Visor lock', parts.slider)
  const mask = moving(head, 'Oxygen facepiece', parts.mask)
  const release = moving(mask, 'Detachable mask straps', parts.release)
  const brow = parts.brow.children.length ? moving(mask, 'Crown suspension', parts.brow) : undefined
  const face = createCrewFace(head, k, identity, true)
  const socket = jet ? new T.Vector3(-0.171, -0.134, 0) : new T.Vector3(-0.136, -0.119, 0)
  const catchPoint = jet
    ? new T.Vector3(-0.045, -0.043, 0.119)
    : new T.Vector3(-0.048, brow ? -0.052 : -0.037, 0.103)
  const buckle = jet ? new T.Vector3(-0.148, -0.071, -0.05) : new T.Vector3(-0.14, -0.051, -0.061)

  function setVisor(up: boolean) {
    if (hinged) {
      visor.rotation.z = up ? -0.83 : 0
      visor.position.set(0, 0.015, 0).applyQuaternion(visor.quaternion).negate()
      visor.position.y += 0.015
    } else if (track && knob) {
      // The lens stows inside the fairing. Follow the curved slot with the
      // external knob so the stem still touches the housing at full travel.
      visor.visible = !up
      knob.rotation.z = up ? -0.72 : 0
      knob.position
        .copy(up ? track.top : track.bottom)
        .sub(track.bottom.clone().applyQuaternion(knob.quaternion))
    } else {
      visor.rotation.z = up ? -0.47 : 0.168
      visor.position.y = up ? 0.004 : 0.001
    }
  }

  // The aft German crews lean over the MG 15. Use the tighter suspension
  // on the left hook to keep the mask and free tape clear of the gun hand.
  const hang = rear && brow ? new T.Euler(-0.59, 0.56, 0.01, 'YXZ') : new T.Euler(-0.55, 0.79, 0.12, 'YXZ')
  const fold = brow ? new T.Euler(0, -0.65, -1.05, 'ZYX') : new T.Euler(0, -0.51, -1.6, 'ZYX')
  const resting = new T.Euler()
  function setMask(state: CrewPose['mask']) {
    mask.visible = state !== 'removed'
    if (brow) brow.visible = state === 'fitted'
    // Keep the left catch engaged. Fold the unfastened straps down at
    // their cheek buckles so the loose ends hang clear of the face.
    const loose = state === 'hanging'
    mask.rotation.copy(loose ? hang : resting)
    mask.position.copy(catchPoint).applyQuaternion(mask.quaternion).negate().add(catchPoint)
    release.rotation.copy(loose ? fold : resting)
    release.position.copy(buckle).applyQuaternion(release.quaternion).negate().add(buckle)
  }

  setVisor(false)
  return {
    apply(pose: CrewPose) {
      setVisor(pose.visorUp)
      setMask(pose.mask)
      face(
        T.MathUtils.degToRad(pose.eyeYaw),
        T.MathUtils.degToRad(pose.eyePitch),
        pose.expression,
        pose.intensity,
        pose,
      )
    },
    // The flexible hose is routed in seat space by the caller.
    outlet: () => socket.clone().applyQuaternion(mask.quaternion).add(mask.position),
  }
}
