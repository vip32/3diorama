import { MathUtils, Matrix4, Mesh, Vector3 } from 'three'
import { trunk, type CharacterRig, type RigPose } from './characterRig'

// CPU skinning keeps the viewer, ray picking, shadow passes and photo BVH
// on one set of positions. Two influences suffice along each joint chain.
// Bind once in seat metres, then only touch the buffers on pose edits.
export type Region =
  'body' | 'neck' | 'harness' | 'restraint' | 'sleeve' | 'forearm' | 'hand' | 'leg' | 'boot'
export interface SkinPart {
  end: number
  region: Region
  side?: 0 | 1
  digit?: number
}

const ramp = MathUtils.smoothstep
const { pelvis, lumbar, chest, neck } = trunk
const seatFrame = new Matrix4()

export function bindSkin(mesh: Mesh, rig: CharacterRig, parts: SkinPart[]) {
  const geo = mesh.geometry
  const { position, normal } = geo.attributes
  const vertices = position.array.slice()
  const normals = normal.array.slice()
  const n = position.count
  const first = new Uint16Array(n),
    second = new Uint16Array(n)
  const blend = new Float32Array(n)
  const p = new Vector3(),
    q = new Vector3(),
    v = new Vector3()
  const r = rig.rest
  // Project along the bind bone, independent of the station's orientation.
  function along(a: number, b: number) {
    v.subVectors(r[b], r[a])
    return MathUtils.clamp(q.subVectors(p, r[a]).dot(v) / v.lengthSq(), 0, 1)
  }
  let cursor = 0
  function bones(a: number, b = a, mix = 0) {
    first[cursor] = a
    second[cursor] = b
    blend[cursor] = mix
  }
  // Fold amplitudes are in metres, slopes are the derivatives along Y.
  // Compute them at bind time so sewn details follow the underlying panel.
  const folds: { index: number; amount: number; slope: number; side: number; strap: boolean }[] = []
  function fold(side: number, amplitude: number, phase: number, frequency: number, strap = false) {
    if (amplitude === 0) return
    folds.push({
      index: cursor,
      amount: amplitude * Math.sin(phase),
      slope: amplitude * frequency * Math.cos(phase),
      side,
      strap,
    })
  }
  let anyNeck = false
  for (const part of parts) {
    for (; cursor < part.end; cursor++) {
      p.fromBufferAttribute(position, cursor)
      const { x, y, z } = p
      const side = part.side ?? (z < 0 ? 0 : 1)
      const s = rig.sides[side]
      switch (part.region) {
        case 'neck':
          bones(chest, neck, ramp(y, r[neck].y - 0.103, r[neck].y - 0.006))
          anyNeck = true
          break
        case 'restraint':
        case 'harness':
        case 'body': {
          // A shoulder belt feeds from a fixed slot in the seat. Blend
          // only the free run behind the shoulder, never a crew tether.
          if (part.region === 'restraint' && y > 0.28 && x > 0.035) {
            bones(chest, rig.matrices.length, ramp(x, 0.035, 0.14))
            break
          }
          if (y < r[lumbar].y) bones(pelvis, lumbar, ramp(y, 0.092, r[lumbar].y))
          else bones(lumbar, chest, ramp(y, r[lumbar].y, r[chest].y))
          const band = ramp(y, 0.09, 0.158) * (1 - ramp(y, 0.19, 0.268)) * ramp(-x, 0.044, 0.126)
          // Straps tighten against the pads. Keep compression off the
          // buckle and out of the webbing's straight run.
          if (part.region !== 'body') fold(side, 0.0016 * band, Math.PI / 2, 0, true)
          else fold(side, 0.0034 * band * (1 - ramp(Math.abs(z), 0.035, 0.08)), y * 172 + z * 28, 172)
          break
        }
        case 'sleeve': {
          const t = along(s.upperArm, s.forearm)
          if (t < 0.5) bones(s.clavicle, s.upperArm, ramp(t, 0, 0.48))
          else bones(s.upperArm, s.forearm, 0.48 * ramp(t, 0.68, 1))
          const band = ramp(y, 0.086, 0.127) * (1 - ramp(y, 0.15, 0.207))
          fold(side, 0.0025 * band * ramp(r[s.forearm].x - x, 0.004, 0.048), y * 209 + z * 31, 209)
          break
        }
        case 'forearm': {
          const t = along(s.forearm, s.hand)
          if (t < 0.5) bones(s.upperArm, s.forearm, 0.48 + 0.52 * ramp(t, 0, 0.29))
          else bones(s.forearm, s.hand, ramp(t, 0.72, 0.98))
          break
        }
        case 'hand': {
          if (part.digit === undefined) {
            bones(s.hand, s.palm, along(s.hand, s.palm))
            break
          }
          const chain = s.digits[part.digit]
          let nearest = Infinity
          for (let j = 1; j < chain.length; j++) {
            const a = chain[j - 1],
              b = chain[j]
            const t = along(a, b)
            const d = q.copy(r[a]).lerp(r[b], t).distanceToSquared(p)
            if (d >= nearest) continue
            nearest = d
            // Adjacent phalanges share the joint at their boundary.
            if (t < 0.5) bones(chain[j - 2] ?? s.palm, a, 0.5 + 0.5 * ramp(t, 0, 0.47))
            else bones(a, b, 0.5 * ramp(t, 0.53, 1))
          }
          break
        }
        case 'leg': {
          const t = along(s.thigh, s.shin)
          if (t < 0.55) bones(pelvis, s.thigh, ramp(t, 0, 0.4))
          else if (y > r[s.shin].y - 0.09)
            bones(s.thigh, s.shin, ramp(t, 0.78, 1) * ramp(r[s.shin].y - y, -0.064, 0.075))
          else bones(s.shin, s.foot, ramp(along(s.shin, s.foot), 0.68, 0.96))
          break
        }
        case 'boot':
          bones(s.foot, s.toe, ramp(along(s.foot, s.toe), 0.25, 0.93))
          break
      }
    }
  }
  if (cursor !== n) throw new Error('Unbound vertices in ' + mesh.name)
  const matrices = parts.some((part) => part.region === 'restraint')
    ? [...rig.matrices, seatFrame]
    : rig.matrices
  const a = new Vector3(),
    b = new Vector3()
  function transform(i: number, source: ArrayLike<number>, target: typeof position, direction: boolean) {
    const j = i * 3,
      t = blend[i]
    a.set(source[j], source[j + 1], source[j + 2])
    if (t) b.copy(a)
    if (direction) a.transformDirection(matrices[first[i]])
    else a.applyMatrix4(matrices[first[i]])
    if (t) {
      if (direction) b.transformDirection(matrices[second[i]])
      else b.applyMatrix4(matrices[second[i]])
      a.lerp(b, t)
      if (direction) a.normalize()
    }
    target.setXYZ(i, a.x, a.y, a.z)
  }
  const hasDigits = parts.some((part) => part.digit !== undefined)
  let flexed = false
  return (pose: RigPose, bodyChanged: boolean) => {
    const fingers = hasDigits && !!pose.curls
    if (!bodyChanged && !anyNeck && !fingers && !flexed) return
    flexed = fingers
    if (!pose.lean && !pose.sideLean && !pose.twist && !pose.curls && !anyNeck) {
      position.array.set(vertices)
      normal.array.set(normals)
    } else {
      for (let i = 0; i < n; i++) {
        transform(i, vertices, position, false)
        transform(i, normals, normal, true)
      }
      for (const { index: i, amount, slope, side, strap } of folds) {
        const compression = MathUtils.clamp((pose.lean + (side ? 1 : -1) * pose.sideLean * 0.78) / 15, 0, 1)
        if (!compression) continue
        p.fromBufferAttribute(position, i)
        q.fromBufferAttribute(normal, i)
        if (strap) p.x += amount * compression
        else {
          p.addScaledVector(q, amount * compression)
          v.set(0, 1, 0).transformDirection(matrices[first[i]]).projectOnPlane(q)
          q.addScaledVector(v, -slope * compression).normalize()
          normal.setXYZ(i, q.x, q.y, q.z)
        }
        position.setXYZ(i, p.x, p.y, p.z)
      }
    }
    normal.needsUpdate = position.needsUpdate = true
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
  }
}
