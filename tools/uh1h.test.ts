import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { buildHuey } from '../src/uh1h'
import { crewLimits, crewRange, defaultCrewPose, type CrewStation } from '../src/crew'
import { aircraftCrew } from '../src/crewPortrait'
import { rotorExposure } from '../src/uh1hRotors'
import { traceGeometry } from '../src/traceGeometry'
import { aft } from '../src/uh1hShape'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

// Measure the glove surface at each finger, rather than a single bounding
// box that also includes the other hand, both cuffs and the entire mount.
function checkGrip(gloves: Mesh, center: Vector3, axis: Vector3, radius: number) {
  const positions = gloves.geometry.attributes.position
  const p = new Vector3()
  const contacts = [0, 0, 0, 0]
  axis.normalize()
  for (let i = 0; i < positions.count; i++) {
    p.fromBufferAttribute(positions, i).sub(center)
    const height = p.dot(axis)
    if (Math.abs(height) >= 0.038) continue
    const gap = p.addScaledVector(axis, -height).length() - radius
    assert(gap > -0.002, 'glove penetrates handle')
    if (gap < 0.002) contacts[Math.floor((height + 0.038) / 0.019)]++
  }
  assert(
    contacts.every((n) => n > 6),
    'fingers lost contact: ' + contacts.join(', '),
  )
}

function checkSeat(member: ReturnType<ReturnType<typeof aircraftCrew>>, mount?: Group) {
  const { person, apply } = member
  const pose = defaultCrewPose(person.name as CrewStation, 'Transit')
  const head = person.getObjectByName('SPH-4 and boom microphone')!
  const torso = person.getObjectByName('Restrained torso')!.getObjectByName('Flying suit')
  const hands = person.getObjectByName('Hands on controls')?.getObjectByName('Gauntlet')
  const boots = person.children.find((part) => part.name === 'Moulded rubber')
  const cable = person.getObjectByName('Intercom lead')
  assert(torso instanceof Mesh && hands instanceof Mesh && boots instanceof Mesh && cable instanceof Mesh)
  const rest = torso.geometry.attributes.position.array.slice()
  const forearm = person.getObjectByName('Hands on controls')!.getObjectByName('Flying suit')
  const trousers = person.children.find((part) => part.name === 'Flying suit')
  assert(forearm instanceof Mesh && trousers instanceof Mesh)
  const sleeves = forearm.geometry.attributes.position.array.slice()
  const legs = trousers.geometry.attributes.position.array.slice()
  const soles = boots.geometry.attributes.position.array.slice()
  // The head centre can move back toward the seat as the chin lifts.
  // Measure torso travel at the joint, removing the helmet's slight roll.
  const neck = () =>
    head.localToWorld(new Vector3(0.011, -0.064, 0).applyAxisAngle(new Vector3(1, 0, 0), -0.022))
  const neutral = neck()
  const tether = person.getObjectByName('Safety tether')
  const web = tether instanceof Mesh ? tether.geometry.attributes.position.array.slice() : undefined
  for (const sign of [-1, 1, 0]) {
    apply(
      sign
        ? {
            ...pose,
            lean: crewRange(person.name as CrewStation, 'lean').max,
            sideLean: sign * crewRange(person.name as CrewStation, 'sideLean').max,
            yaw: sign * crewLimits.yaw,
            pitch: sign * crewLimits.pitch,
            twist: mount ? sign * crewLimits.twist : 0,
            visorUp: true,
          }
        : pose,
    )
    const shoulder: Float32Array = torso.geometry.attributes.position.array
    assert.deepEqual(
      boots.geometry.attributes.position.array,
      soles,
      'both soles stay planted throughout the pose',
    )
    if (!sign) {
      assert.deepEqual(shoulder, rest)
      assert.deepEqual(forearm.geometry.attributes.position.array, sleeves)
      assert.deepEqual(trousers.geometry.attributes.position.array, legs)
      if (tether instanceof Mesh) assert.deepEqual(tether.geometry.attributes.position.array, web)
      assert(neck().distanceTo(neutral) < 1e-7)
    } else {
      assert(shoulder.some((v: number, i: number) => Math.abs(v - rest[i]) > 0.02))
      assert(
        forearm.geometry.attributes.position.array.some(
          (v: number, i: number) => Math.abs(v - sleeves[i]) > 0.002,
        ),
      )
      assert(
        trousers.geometry.attributes.position.array.some(
          (v: number, i: number) => Math.abs(v - legs[i]) > 0.001,
        ),
      )
      assert(Math.abs(neck().distanceTo(neutral) - (mount ? 0.084 : 0.04)) < 0.002)
      if (tether instanceof Mesh && web) {
        const moved = tether.geometry.attributes.position.array
        assert.notDeepEqual(moved.slice(0, 3), web.slice(0, 3))
        assert.deepEqual(moved.slice(-3), web.slice(-3))
      }
    }
    const socket: Vector3 = cable.worldToLocal(head.localToWorld(new Vector3(0.042, -0.097, 0.06)))
    const p = new Vector3().fromBufferAttribute(cable.geometry.attributes.position, 0)
    assert(Math.abs(p.distanceTo(socket) - 0.004) < 1e-6, 'detached intercom plug')
    assert(new Box3().setFromObject(head, true).max.y < 2.025, person.name + ' roof clearance')
    for (const hand of [-1, 1]) {
      if (mount) {
        const center = hands.worldToLocal(mount.localToWorld(new Vector3(hand * 0.1, 1.337, 1.02)))
        checkGrip(hands, center, new Vector3(0, 1, 0), 0.016)
      } else if (hand < 0)
        checkGrip(hands, new Vector3(-0.2875, 0.1695, -0.032), new Vector3(0.005, 0.099, 0), 0.0165)
      else checkGrip(hands, new Vector3(-0.252, 0.09138, 0.224), new Vector3(-1, 0.38, 0), 0.0185)
    }
  }
  // Both heels on deck and both forefeet on the respective round support.
  const positions = boots.geometry.attributes.position
  const point = new Vector3()
  for (const s of [-1, 1]) {
    let heel = Infinity,
      gap = Infinity
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i)
      if (s * point.z <= 0) continue
      if (!mount || -point.x < 0.351) heel = Math.min(heel, point.y)
      gap = Math.min(
        gap,
        mount
          ? Math.hypot(point.x + 0.48, point.y + 0.485) - 0.069
          : Math.hypot(point.x + 0.713, point.y + 0.32) - 0.022,
      )
    }
    assert(Math.abs(heel + boots.getWorldPosition(new Vector3()).y - 0.74) < 0.0015, 'heel off deck')
    assert(Math.abs(gap) < 0.001, 'boot off support')
  }
}

test('UH-1H cabin, crew and skids fit the Army datum, with unit normals on every mesh', () => {
  const aircraft = buildHuey()
  aircraft.position.set(0, 0, 0)
  aircraft.updateMatrixWorld(true)
  const station = (name: string) => {
    const obj = aircraft.getObjectByName(name)
    assert(obj instanceof Group, name)
    return obj
  }
  const supports = station('Troop seats, doorway sills and transmission well')
  for (const z of [-0.441, 0.441]) {
    const collars = new Box3()
    let clevis = 0
    supports.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return
      const p = new Vector3(),
        v = mesh.geometry.attributes.position
      for (let i = 0; i < v.count; i++) {
        p.fromBufferAttribute(v, i).applyMatrix4(mesh.matrixWorld)
        if (Math.abs(p.z - z) > 0.031) continue
        if (Math.abs(p.x - 3.978) < 0.029 && p.y > 0.73 && p.y < 2.07) collars.expandByPoint(p)
        if (Math.abs(p.x - 3.978) < 0.027 && Math.abs(p.y - 1.665) < 0.02) clevis++
      }
    })
    assert(collars.min.y <= 0.7401 && collars.max.y >= 2.0654 && clevis > 12, 'detached aft seat upright')
  }
  assert.equal(aircraft.getObjectsByProperty('name', 'SPH-4 and boom microphone').length, 4)
  const member = aircraftCrew(aircraft, 'uh1h')
  for (const name of ['Crew chief', 'Door gunner', 'Pilot', 'Copilot']) {
    const crew = station(name)
    const head = crew.getObjectByName('SPH-4 and boom microphone')!
    const bounds = new Box3().setFromObject(head, true)
    assert(bounds.max.y < 2.025 && bounds.max.y > 1.82, name)
    if (name === 'Pilot' || name === 'Copilot') checkSeat(member(name))
  }
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'Port' : 'Starboard'
    const lights = aircraft.getObjectByName(side + ' upper and lower position lights')!
    const bounds = new Box3().setFromObject(lights, true)
    assert(bounds.min.y < 0.8 && bounds.max.y > 2.14, side + ' lights must span the cabin')
    assert((s > 0 ? bounds.min.z : -bounds.max.z) > 0.86, side + ' lights on wrong side')
    checkSeat(member(s > 0 ? 'Door gunner' : 'Crew chief'), station(side + ' M23 and M60D'))
    assert(Math.abs(aft(6.57, s, 0.5)[2] - 0.515 * s) < 1e-6)
  }
  // The manual dimensions the skid tubes. The clamp bolts extend beyond them.
  const skidTubes = station('Skids and arched cross tubes').getObjectByName('Skid tubes and shoes')!
  const skids = new Box3().setFromObject(skidTubes, true)
  assert(Math.abs(skids.min.y) < 0.01)
  assert(Math.abs(skids.max.z - skids.min.z - 2.606) < 0.018)
  aircraft.traverse((part) => {
    if (!(part instanceof Mesh)) return
    const normal = part.geometry.attributes.normal
    const p = new Vector3()
    for (let i = 0; i < normal.count; i++) {
      if (!(Math.abs(1 - p.fromBufferAttribute(normal, i).lengthSq()) < 0.001))
        assert.fail(part.name + ' at ' + i)
    }
  })
  // Exposure changes the phase around each inclined local shaft, leaving
  // the centres and the two opposing grip assemblies exactly in register.
  const { pose: expose, moving } = rotorExposure(aircraft)
  const trace = traceGeometry(aircraft, 4096, moving)
  for (const part of moving) {
    // All moving parts must still be drawable when the traced materials
    // are hidden to composite rotor motion over the resolved depth.
    assert(part.material instanceof MeshStandardMaterial)
    assert(!trace.cells.has(part.material))
  }
  for (const [name, rpm, radius] of [
    ['Main rotor', 324, 7.355],
    ['Tail rotor', 1655, 1.2954],
  ] as const) {
    const head = station(name)
    const blades = aircraft.getObjectsByProperty('name', name + ' blade')
    assert.equal(blades.length, 2)
    const grips = blades.map((b) => b.parent!)
    const phase = grips.map((g) => g.rotation.y)
    const center = head.position.clone()
    assert.equal(center.x, name === 'Main rotor' ? 3.58 : 12.374)
    for (const blade of blades) {
      const skin = blade.children[0] as Mesh
      assert(moving.has(skin))
      skin.geometry.computeBoundingBox()
      assert(Math.abs(skin.geometry.boundingBox!.max.z - radius) < 1e-5)
    }
    for (const t of [-0.005, 0.005, 0]) {
      expose(t)
      for (const [i, g] of grips.entries())
        assert(Math.abs(g.rotation.y - phase[i] - (t * rpm * Math.PI) / 30) < 1e-12)
      assert(Math.abs(grips[1].rotation.y - grips[0].rotation.y - Math.PI) < 1e-12)
      assert.deepEqual(head.position, center)
    }
  }
})
