import * as T from 'three'
import { grid, workshop } from './geometry'
import { aviatorHelmet } from './aviatorHelmet'
import { aviatorLegs, aviatorStation } from './aviatorStation'
import { createCharacterRig, trunk, type CharacterRig } from './characterRig'
import { defaultCrewPose, stationsFor, type CrewPose } from './crew'
import { aviatorIdentity } from './crewIdentities'
import { seatedBody } from './seatedBody'
import { aviatorClothing } from './crewUniform'
import { isJet, type FlightKit } from './flightKit'

// Route the flexible oxygen hose from the *posed* mask to the chest.
// A fixed hose rotates through the shoulder when the pilot looks aside.
function oxygen(
  group: T.Group,
  outlet: T.Vector3,
  k: FlightKit,
  rear: boolean,
  rig: CharacterRig,
  pose: CrewPose,
) {
  const jet = isJet(k.service)
  // The rear gunners need both wrists free outboard of the hose.
  const gunner = rear && !jet
  const chest = rig.matrices[trunk.chest]
  const narrow = jet || k.aircraft === 'bf109'
  const bend = outlet.clone().add(new T.Vector3(-0.031, -0.052, gunner ? 0.051 : 0.012))
  // A loose mask hangs from the left catch. Draw the first bend
  // inboard, clear of the throttles, or between the gunner's grips.
  const loose = pose.mask === 'hanging'
  if (loose) {
    bend.set(jet ? -0.189 : -0.162, Math.max(0.228, outlet.y - 0.04), gunner ? 0.003 : 0.079)
    bend.x += 0.22 * (outlet.x - bend.x)
    if (gunner) bend.y = Math.max(0.243, outlet.y - 0.02)
  } else if (gunner) {
    bend.z = outlet.z * 0.19
    bend.x = Math.max(-0.16, bend.x)
  } else if (!rear && outlet.z < 0) {
    bend.z += Math.min(0.091, -outlet.z * 1.35)
    bend.y += 0.018 * T.MathUtils.smoothstep(-outlet.z, 0, 0.052)
  }
  const path = new T.CatmullRomCurve3([
    outlet,
    bend,
    new T.Vector3(
      gunner ? -0.177 : jet ? -0.228 : -0.202,
      gunner ? 0.267 : 0.238,
      gunner ? 0 : narrow || loose ? 0.085 : 0.105,
    ).applyMatrix4(chest),
    new T.Vector3(
      gunner ? -0.158 : -0.193,
      0.172,
      gunner ? 0.01 : narrow || loose ? 0.116 : 0.149,
    ).applyMatrix4(rig.matrices[trunk.lumbar]),
    new T.Vector3(-0.147, 0.091, gunner ? -0.024 : narrow || k.aircraft === 'il2' ? 0.132 : 0.166),
  ])
  const rings = 42,
    n = rings * 5
  const frames = path.computeFrenetFrames(n, false)
  // The number of ribs and the vertex order stay fixed, so the hose
  // keeps its baked lighting and GPU buffers as the head moves.
  const { mesh, rod, tube } = workshop(group)
  const point = new T.Vector3(),
    centre = new T.Vector3()
  function ring(i: number, j: number) {
    const u = i / n,
      a = 2 * Math.PI * (j / 14)
    if (!j) path.getPointAt(u, centre)
    const radius = 0.0168 + 0.0022 * Math.cos(rings * 2 * Math.PI * u)
    return point
      .copy(centre)
      .addScaledVector(frames.normals[i], radius * Math.cos(a))
      .addScaledVector(frames.binormals[i], radius * Math.sin(a))
  }
  const seam = Array.from({ length: 17 }, (_, i) =>
    path.getPointAt(i / 16).addScaledVector(frames.normals[Math.round((n * i) / 16)], 0.019),
  )
  const collars = [0.026, 0.843, 0.947].flatMap((d) => [
    { from: d, to: d + 0.033, r: 0.02, finish: k.mask },
    { from: d + 0.004, to: d + 0.015, r: 0.0206, finish: k.steel },
  ])
  if (!group.children.length) {
    mesh(
      grid(
        n,
        14,
        (u, v) => {
          const p = ring(Math.round(u * n), Math.round(v * 14))
          return [p.x, p.y, p.z, u, v]
        },
        true,
      ),
      k.rubber,
    ).name = 'Corrugated oxygen hose'
    for (const { from, to, r, finish } of collars)
      rod(path.getPointAt(from).toArray(), path.getPointAt(to).toArray(), r, finish, r, 20)
    tube(
      seam.map((p) => p.toArray()),
      0.0025,
      k.dark,
    )
    return
  }
  const [hose, ...fittings] = group.children as T.Mesh[]
  const geo = hose.geometry
  const positions = geo.attributes.position
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= 14; j++) {
      const p = ring(i, j)
      positions.setXYZ(i * 15 + j, p.x, p.y, p.z)
    }
  positions.needsUpdate = true
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  geo.boundingBox = null
  const up = new T.Vector3(0, 1, 0)
  for (const [i, { from, to }] of collars.entries()) {
    const band = fittings[i] as T.Mesh<T.CylinderGeometry>
    const start = path.getPointAt(from),
      axis = path.getPointAt(to).sub(start)
    band.scale.y = axis.length() / band.geometry.parameters.height
    band.position.copy(start).addScaledVector(axis, 0.5)
    band.quaternion.setFromUnitVectors(up, axis.normalize())
  }
  // The fine longitudinal seam follows a separate curve along the ribs.
  const edge = fittings.at(-1)!.geometry
  const next = new T.TubeGeometry(new T.CatmullRomCurve3(seam), 34, 0.0025, 9, false)
  for (const key of ['position', 'normal']) {
    const attr = edge.getAttribute(key) as T.BufferAttribute
    attr.array.set(next.attributes[key].array)
    attr.needsUpdate = true
  }
  edge.computeBoundingSphere()
  edge.boundingBox = null
  next.dispose()
}

const poses = new WeakMap<T.Group, (pose: CrewPose) => void>()
export function updateAviator(person: T.Group, pose: CrewPose) {
  poses.get(person)!(pose)
}

// The airframe owns the orientation of the seat, including the reversed
// radio and gun positions. The rig always faces local -X.
export function aviator(parent: T.Group, kit: FlightKit, rear = false) {
  const id = kit.aircraft
  const name = stationsFor(id)[rear ? 1 : 0]
  const identity = aviatorIdentity(id, rear)
  const pilot = new T.Group(),
    head = new T.Group()
  pilot.userData.crew = true
  pilot.name = name
  parent.add(pilot)
  pilot.add(head)
  const helmet = aviatorHelmet(head, kit, rear, identity)
  const clothing = aviatorClothing(kit, identity, rear)
  const { limbs, shirt, cuffs } = seatedBody(
    pilot,
    clothing,
    identity,
    name,
    rear,
    aviatorStation(kit, rear).grip,
  )
  const legs = aviatorLegs(pilot, clothing, rear, limbs)
  const rig = createCharacterRig({
    pelvis: new T.Vector3(0, 0.067, 0),
    lumbar: new T.Vector3(0, 0.148, 0),
    chest: new T.Vector3(0, 0.254, 0),
    neck: new T.Vector3(0, 0.414, 0),
    head: new T.Vector3(rear ? -0.018 : -0.009, 0.478, rear ? -0.012 : 0.011),
    sides: limbs,
    clearance(joints) {
      const centre = joints[trunk.head]
      return (
        centre.x < 0.025 && centre.x > -0.115 && Math.abs(centre.z) < 0.077 && joints[trunk.chest].x > -0.054
      )
    },
  })
  const deform = [...shirt(rig), ...cuffs(rig), ...legs(rig)]
  const supply = new T.Group(),
    hose = new T.Group()
  supply.name = 'Oxygen supply'
  hose.userData.retractable = true
  supply.add(hose)
  pilot.add(supply)
  let last: CrewPose | undefined
  function apply(pose: CrewPose) {
    const changed =
      !last || pose.twist !== last.twist || pose.lean !== last.lean || pose.sideLean !== last.sideLean
    const moved = changed || pose.yaw !== last?.yaw || pose.pitch !== last?.pitch
    if (moved) {
      const solved = rig.solve(pose)
      for (const part of deform) part(solved, !!last && changed)
      const m = rig.matrices[trunk.head]
      head.position.copy(rig.rest[trunk.head]).applyMatrix4(m)
      head.quaternion.setFromRotationMatrix(m)
      head.rotateX(rear ? 0.05 : -0.055)
      head.updateMatrix()
    }
    helmet.apply(pose)
    hose.visible = pose.mask !== 'removed'
    if (hose.visible && (moved || pose.mask !== last?.mask))
      oxygen(hose, helmet.outlet().applyMatrix4(head.matrix), kit, rear, rig, pose)
    last = { ...pose }
  }
  apply(defaultCrewPose(name, 'Transit', id))
  poses.set(pilot, apply)
  return pilot
}
