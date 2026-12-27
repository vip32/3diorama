import * as T from 'three'
import { grid, workshop, type P } from './geometry'
import { assemble, type FlightKit } from './flightKit'
import { bindSkin, type Region, type SkinPart } from './characterSkin'
import type { CharacterRig } from './characterRig'

// In seat-local metres, from the little finger towards the index finger.
// Only the clothing workshop below uses millimetres.
export interface Grip {
  start: P
  end: P
  radius: number
}

export function grasp(
  parts: T.Group,
  k: FlightKit,
  grip: Grip,
  side: number,
  elbow: T.Vector3,
  joints?: { palm: T.Vector3; digits: T.Vector3[][] },
) {
  const { mesh, tube } = workshop(parts)
  const center = new T.Vector3(...grip.start).lerp(new T.Vector3(...grip.end), 0.5).multiplyScalar(1000)
  const axis = new T.Vector3(...grip.end).sub(new T.Vector3(...grip.start)).normalize()
  // Rotate the palm around the handle until it meets the approaching forearm.
  // This fits both a vertical stick and a sloping horizontal throttle.
  const approach = elbow.clone().sub(center).projectOnPlane(axis).normalize()
  const across = new T.Vector3().crossVectors(approach, axis)
  const radius = grip.radius * 1000
  function at(angle: number, along: number, distance: number): P {
    return center
      .clone()
      .addScaledVector(axis, along)
      .addScaledVector(approach, Math.cos(angle) * distance)
      .addScaledVector(across, side * Math.sin(angle) * distance)
      .toArray()
  }
  const palm = mesh(new T.SphereGeometry(1, 18, 12), k.glove, at(0.27, -2, radius + 19))
  palm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(approach, axis, across))
  palm.scale.set(20, 40, 23)
  joints?.palm.copy(palm.position)
  // GS/FRP-1: Nomex backs over the leather palms and finger pads.
  // https://www.vietnamgear.com/kit.aspx?kit=645
  const back = (u: number, v: number): P => {
    const a = (u - 0.5) * 2.54,
      t = 2.08 * v - 0.36
    return palm.position
      .clone()
      .addScaledVector(axis, 40.7 * Math.sin(a))
      .addScaledVector(approach, 20.7 * Math.cos(a) * Math.cos(t))
      .addScaledVector(across, side * 23.7 * Math.cos(a) * Math.sin(t))
      .toArray()
  }
  mesh(
    grid(13, 10, (u, v) => [...back(u, v), 0.67 * u, 0.31 * v], side < 0),
    k.edge,
  )
  for (const end of [0, 1])
    tube(
      Array.from({ length: 14 }, (_, i) => back(i / 13, end)),
      0.72,
      k.lining,
    )
  const cap = new T.SphereGeometry(1, 10, 7)
  const digit = (path: P[], r: number) => {
    // The thumb has a shorter contact arc than the fingers.
    if (joints) {
      const points = path.length === 5 ? path : [path[0], path[1], path[3], path[5], path[6]]
      joints.digits.push(points.map((p) => new T.Vector3(...p)))
    }
    const start = parts.children.length
    const finger = tube(path, r, k.glove)
    const uv = finger.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.7, uv.getY(i) * 0.4)
    mesh(cap, k.glove, path.at(-1)!).scale.setScalar(r)
    // Fit each gusset to the outside of its curved finger. Keep all
    // extra cloth on the free side, clear of the metal handle.
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
    const facing = (u: number, v: number): P => {
      const t = u * (path.length === 5 ? 0.82 : 0.68)
      const p = curve.getPointAt(t)
      const tangent = curve.getTangentAt(t)
      const normal = p.clone().sub(center).projectOnPlane(axis).projectOnPlane(tangent).normalize()
      const a = (v - 0.5) * (2.8 - 1.1 * u ** 4)
      return p
        .addScaledVector(normal, (r + 0.5) * Math.cos(a))
        .addScaledVector(tangent.cross(normal), (r + 0.5) * Math.sin(a))
        .toArray()
    }
    mesh(
      grid(12, 6, (u, v) => [...facing(u, v), 0.45 * u, 0.16 * v], true),
      k.edge,
    )
    for (const edge of [0, 1])
      tube(
        Array.from({ length: 13 }, (_, i) => facing(i / 12, edge)),
        0.48,
        k.lining,
      )
    if (joints)
      for (const piece of parts.children.slice(start)) piece.userData.digit = joints.digits.length - 1
  }
  for (let i = 0; i < 4; i++) {
    const y = 27.5 - i * 18
    const r = 9.65 - i * 0.43
    const contact = radius + r - 0.35
    const curl = 3.98 - 0.14 * Math.abs(1 - i)
    digit(
      [
        at(0.35, y - 2, radius + 17),
        at(0.98, y, radius + 13),
        at(1.59, y, contact),
        at(2.22, y, contact),
        at(2.89, y - 1, contact),
        at(3.41, y - 2, contact),
        at(curl, y - 3, contact + 0.8),
      ],
      r,
    )
    // Raised stitching across the back of each knuckle.
    const seam = tube(
      [at(0.91, y - 4, radius + 13 + r), at(1.18, y, radius + 11 + r), at(1.53, y + 3, contact + r)],
      0.67,
      k.stitch,
    )
    seam.userData.digit = i
  }
  digit(
    [
      at(-0.15, 2, radius + 21),
      at(-0.63, 17, radius + 17),
      at(-1.07, 27, radius + 12),
      at(-1.58, 24, radius + 10.6),
      at(-1.87, 16, radius + 11),
    ],
    10.7,
  )
  // A nearly axial hold (collective) needs room for the cuff above
  // the inboard end of the throttle. Raise the wrist as the grip tilts.
  const axial = Math.abs(elbow.clone().sub(center).normalize().dot(axis))
  const wrist = new T.Vector3(...at(0.09, -9, radius + 38 + 8 * T.MathUtils.smoothstep(axial, 0.76, 0.94)))
  // On near-axial grips the wrist trails the hand towards the elbow.
  wrist.addScaledVector(axis, T.MathUtils.clamp(elbow.clone().sub(center).dot(axis) * 0.18, -32, 12))
  return { wrist, palm: palm.position.clone() }
}

// Keep a compact range per source piece while batching. A palm or a
// pocket may share a finish with a cuff and must keep its own weights.
export function assembleSkin(parent: T.Group, parts: T.Group, region: (mesh: T.Mesh) => Region) {
  const ranges = new Map<T.Material, SkinPart[]>()
  for (const piece of parts.children) {
    if (!(piece instanceof T.Mesh)) continue
    const entries = ranges.get(piece.material) ?? []
    const { side, digit } = piece.userData
    entries.push({
      end: (entries.at(-1)?.end ?? 0) + piece.geometry.attributes.position.count,
      region: region(piece),
      side,
      digit,
    })
    ranges.set(piece.material, entries)
  }
  const start = parent.children.length
  assemble(parent, parts)
  const batches = parent.children.slice(start) as T.Mesh<T.BufferGeometry, T.Material>[]
  return (rig: CharacterRig) =>
    batches.map((mesh) => {
      const pieces = ranges.get(mesh.material)!
      // In the default pose only the neck moves. Defer rest buffers, skin
      // weights and the fold tables for clothing until the first body edit.
      if (pieces.some((piece) => piece.region === 'neck')) return bindSkin(mesh, rig, pieces)
      let deform: ReturnType<typeof bindSkin> | undefined
      const update: ReturnType<typeof bindSkin> = (pose, bodyChanged) => {
        if (!deform && !bodyChanged && !pose.curls) return
        deform ??= bindSkin(mesh, rig, pieces)
        deform(pose, bodyChanged)
      }
      return update
    })
}

export function fitTorso(torso: T.Group) {
  for (const child of torso.children) {
    const mesh = child as T.Mesh
    const { position, normal } = mesh.geometry.attributes
    // Lengthen the upright torso above elbow level, *including* the buckles,
    // raised seams and harness. The pieces are already in the seat frame.
    const n = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i)
      if (y <= 0.09) continue
      position.setY(i, y + 0.2 * (y - 0.09))
      n.fromBufferAttribute(normal, i)
      n.y /= 1.2
      n.normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }
  }
}
