import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three'
import { buildHuey } from '../src/uh1h'
import { crewLimits, crewRange, defaultCrewPose, type CrewStation } from '../src/crew'
import { aircraftCrew } from '../src/crewPortrait'
import { lightingFits, prepareLoadouts } from '../src/loadouts'
import { rotorExposure } from '../src/uh1hRotors'
import { traceGeometry } from '../src/traceGeometry'
import { aft, doorPost, join, opening } from '../src/uh1hShape'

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

async function checkCabinDoors(aircraft: Group) {
  const fits = (await lightingFits('uh1h'))!
  const select = prepareLoadouts(aircraft, fits)
  // Bind once, as in the viewer. Changing seats must retarget the same controls.
  const member = aircraftCrew(aircraft, 'uh1h')
  const glass = aircraft.getObjectByName('Perspex hood')
  assert(glass instanceof Mesh)
  const parked = glass.geometry
  for (const id of ['slick', 'closed', 'slick']) {
    const closed = id === 'closed'
    const index = fits.findIndex((fit) => fit.id === id)
    assert(index >= 0, id)
    select(index)
    aircraft.updateMatrixWorld(true)
    const surfaces: Mesh[] = []
    const crew = new Set<Group>()
    const mounts: string[] = []
    aircraft.traverseVisible((part) => {
      if (part instanceof Mesh) surfaces.push(part)
      if (part instanceof Group && part.userData.crew) crew.add(part)
      if (/M23 and M60D|twin M60s|gunship stores/.test(part.name)) mounts.push(part.name)
    })
    assert.equal(crew.size, 4)
    assert.deepEqual(mounts.sort(), closed ? [] : ['Port M23 and M60D', 'Starboard M23 and M60D'])
    for (const name of ['Pilot', 'Copilot', 'Crew chief', 'Door gunner'] as const) {
      const { person } = member(name)
      assert(crew.has(person), id + ' selected a hidden ' + name)
      if (name === 'Crew chief' || name === 'Door gunner') {
        const seat = person.getWorldPosition(new Vector3())
        assert(closed ? seat.x > 2.85 && seat.x < 3.28 : seat.x > 3.5, name + ' seat')
        assert.equal(Math.sign(seat.z), name === 'Door gunner' ? 1 : -1)
      }
    }

    // Broadside probes stop before the far wall. Check both the foremost
    // surface and the clear sheet, which has its own reflection pass.
    for (const s of [-1, 1]) {
      const ray = (x: number, y: number) =>
        new Raycaster(new Vector3(x, y, 1.5 * s), new Vector3(0, 0, -s), 0, 0.84)
      const probe = (x: number, y: number, expected?: string) => {
        const hits = ray(x, y).intersectObjects(surfaces, false)
        const label = `${id} ${s > 0 ? 'port' : 'starboard'} at ${x}, ${y}`
        assert.equal(hits[0]?.object.name, expected, label)
        const panes = hits.filter((hit) => hit.object === glass)
        assert.equal(panes.length, expected === glass.name ? 1 : 0, label + ' glass')
        if (panes.length) assert(panes[0].face!.normal.z * s > 0.9, label + ' reversed pane')
        return hits[0]
      }
      // Forward triangle, descending pane and fixed upper light.
      probe(1.25, 1.43, glass.name)
      probe(1.55, 1.56, glass.name)
      probe(1.55, 1.956, glass.name)
      probe(1.15, 1.63, 'Worn canopy enamel')
      probe(1.36, 1.58, 'Crew door pressed returns and hinges')
      probe(1.57, 1.893, 'Crew door latches and hinge pins')
      probe(1.955, 1.55, 'Fixed pillar behind crew door')
      probe(2.26, 0.97, closed ? 'Hinged forward cabin panel' : undefined)
      for (const x of [2.26, 2.8, 3.835]) probe(x, 1.54, closed ? glass.name : undefined)
      // The wider sliding-door light is forward on the port side.
      if (closed) {
        probe(s > 0 ? 3.517 : 3.385, 1.54, 'Centaur sliding door')
        probe(s > 0 ? 3.385 : 3.517, 1.54, glass.name)
        // Measure the actual skins 10 mm either side of each seam. Stay
        // between the guide slots, hinge pins and external latch fittings.
        for (const y of [0.83, 1.02, 1.46, 1.855]) {
          const width = (x: number, skin: string): number => s * probe(x, y, skin).point.z
          const pillar = width(opening - 0.01, 'Fixed pillar behind crew door')
          const hinge = width(opening + 0.01, 'Hinged forward cabin panel')
          const post = width(doorPost - 0.01, 'Hinged forward cabin panel')
          const front = width(doorPost + 0.01, 'Centaur sliding door')
          const rear = width(join - 0.01, 'Centaur sliding door')
          const shell = width(join + 0.01, 'Riveted belly and aft shell')
          const label = `${s > 0 ? 'port' : 'starboard'} at y=${y}`
          assert(Math.abs(hinge - pillar) < 0.012, 'FS 74 step ' + label)
          assert(Math.abs(front - post) < 0.007, 'FS 92 step ' + label)
          assert(Math.abs(rear - shell) < 0.025, 'FS 166 step ' + label)
          if (y === 1.02) {
            const peak = width(3.24, 'Centaur sliding door')
            assert(Math.abs(peak - 1.27) < 0.01, 'BL 50 half-breadth ' + label)
            assert(peak - (front + rear) / 2 > 0.05, 'flat lower panel ' + label)
          }
          // Look into the aft seal from both quarters. End the ray just
          // inside the wall so an interior bulkhead cannot hide a gap.
          const seam = new Vector3(join - 0.002, y, (s * (rear + shell)) / 2)
          for (const dx of [-1, 0, 1]) {
            const dir = new Vector3(dx, 0, -s).normalize()
            const sight = new Raycaster(seam.clone().addScaledVector(dir, -0.06), dir, 0, 0.11)
            assert(sight.intersectObjects(surfaces, false).length, 'open aft seam ' + label)
          }
        }
        // Sight across the upper and lower channels with the sliders
        // forward. Neither track may project from the surrounding skin.
        for (const y of [1.556, 1.127]) {
          // Look forward under the short bridge at the mouth, just
          // above the folded link. The seal must close this sightline.
          const h = y + 0.0095
          const skin = ray(join + 0.004, h).intersectObjects(surfaces, false)[0].point
          const aim = new Vector3(join, h, skin.z - s * 0.018)
          const dir = new Vector3(-3.5, 0, -s).normalize()
          const track = new Raycaster(aim.clone().addScaledVector(dir, -0.115), dir, 0, 0.16)
          const first = track.intersectObjects(surfaces, false)[0]
          assert(first && first.point.x > join - 0.005, 'daylight through guide socket at ' + [y, s])
          for (const x of [4.88, 5.61, 6.03]) {
            const depth = (h: number) => ray(x, y + h).intersectObjects(surfaces, false)[0].distance
            // Interpolate across the slot to follow the changing slope
            // of the skin as it curves down to meet the tail boom.
            const lower = depth(-0.02)
            const upper = depth(0.02)
            for (const h of [-0.009, 0, 0.009]) {
              const outside = lower + ((h + 0.02) / 0.04) * (upper - lower)
              const recess = depth(h) - outside
              assert(recess > 0.023 && recess < 0.03, 'track depth ' + recess + ' at ' + [x, y, s])
            }
          }
        }
      }
      for (const x of [4.92, 5.73]) {
        if (closed) assert.equal(ray(x, 1.54).intersectObject(glass).length, 0, 'ghost glazing aft')
        else probe(x, 1.54, glass.name)
      }
    }
    assert.equal(glass.geometry === parked, !closed, 'restore parked glazing')
  }
}

test('UH-1H cabin, crew and skids fit the Army datum, with unit normals on every mesh', async () => {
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
  await checkCabinDoors(aircraft)
})
