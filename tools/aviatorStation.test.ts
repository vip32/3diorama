import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Group, Mesh, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { aviatorLegs, aviatorStation } from '../src/aviatorStation'
import { createCharacterRig, type RigSide } from '../src/characterRig'
import { flightKit } from '../src/flightKit'
import { models } from '../src/models'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })
const kit = flightKit('usaaf')

test('Bf 110 radio operator grips both MG 15 mounts in aircraft coordinates', () => {
  const seat = aviatorStation({ ...kit, aircraft: 'bf110' }, true)
  const aircraft = ([x, y, z]: number[]) => [4.018 - x, 0.383 + y, -z].map((n) => Math.round(n * 1000))
  const stock = seat.grip(-1),
    cradle = seat.grip(1)
  assert.deepEqual(aircraft(stock.start), [4253, 587, 99])
  assert.deepEqual(aircraft(stock.end), [4317, 668, 87])
  assert.deepEqual(aircraft(cradle.start), [4232, 601, -92])
  assert.deepEqual(aircraft(cradle.end), [4346, 653, -92])
})

test('Mustang and Phantom grips meet the stick, throttle and rear consoles', () => {
  const mustang = aviatorStation({ ...kit, aircraft: 'p51' }, false)
  assert.deepEqual(mustang.grip(-1).start, [-0.246, 0.149, -0.024])
  assert.deepEqual(mustang.grip(1).end, [-0.214, 0.253, 0.212])
  const phantom = { ...kit, aircraft: 'f4' }
  const front = aviatorStation(phantom, false)
  assert.deepEqual(front.grip(-1).end, [-0.287, 0.225, -0.032])
  assert.deepEqual(front.grip(1).end, [-0.28, 0.232, 0.215])
  const back = aviatorStation(phantom, true)
  for (const s of [-1, 1]) assert.deepEqual(back.grip(s).start, [-0.303, 0.132, 0.204 * s])
})

test('fixed-wing footwear stays planted during a body pose, with the controls separate', () => {
  for (const { id, rotors } of models) {
    if (rotors) continue
    for (const rear of ['bf110', 'stuka', 'il2', 'f4'].includes(id) ? [false, true] : [false]) {
      const seat = new Group(),
        pilot = new Group()
      seat.add(pilot)
      const gear = { ...kit, aircraft: id }
      const station = aviatorStation(gear, rear)
      const limb = (s: number): RigSide => {
        const grip = station.grip(s)
        const palm = new Vector3(...grip.start).lerp(new Vector3(...grip.end), 0.5)
        assert.ok(palm.z * s > 0 && palm.x < -0.15 && palm.y > 0.12, id)
        return {
          shoulder: new Vector3(0, 0.295, 0.176 * s),
          elbow: new Vector3(0, 0.089, 0.207 * s),
          wrist: palm.clone().add(new Vector3(0.045, 0, 0)),
          palm,
          digits: [],
          hip: new Vector3(),
          knee: new Vector3(),
          ankle: new Vector3(),
          toe: new Vector3(),
        }
      }
      const sides: [RigSide, RigSide] = [limb(-1), limb(1)]
      const skin = aviatorLegs(pilot, gear, rear, sides)
      assert.equal(
        seat.children.some((part) => part instanceof Mesh && part.material === kit.rubber),
        !station.existing && !rear,
        id,
      )
      const rig = createCharacterRig({
        pelvis: new Vector3(0, 0.068, 0),
        lumbar: new Vector3(0, 0.165, 0),
        chest: new Vector3(0, 0.29, 0),
        neck: new Vector3(0, 0.382, 0),
        head: new Vector3(0, 0.48, 0),
        sides,
      })
      const update = skin(rig)
      const shoe = pilot.children.find((part) => part instanceof Mesh && part.material === kit.rubber)
      assert.ok(shoe instanceof Mesh, id)
      const rubber = shoe.geometry.attributes.position
      const original = rubber.array.slice()
      let floor = Infinity
      for (let i = 0; i < rubber.count; i++) floor = Math.min(floor, rubber.getY(i))
      assert.ok(Math.abs(floor - station.floor / 1000) < 0.0001, id)
      // Check contact within half a millimetre on the sole triangles, including
      // both rounded Bf 110 pedal corners and all five Skyraider tread ribs.
      if (!rear && station.existing) {
        const sole = new MeshBVH(shoe.geometry)
        const contact = (x: number, y: number, z: number, radius: number) => {
          const nearest = sole.closestPointToPoint(new Vector3(x, y, z))
          assert.ok(
            nearest && Math.abs(nearest.distance - radius) < 0.0005,
            id + ' pedal gap at ' + y + ' distance ' + nearest?.distance,
          )
        }
        for (const s of [-1, 1]) {
          if (id === 'hurricane') contact(-0.516, -0.112, 0.136 * s, 0.012)
          if (id === 'bf110') {
            const edge = new Vector3(0.0125, 0.014, 0).applyAxisAngle(new Vector3(0, 0, 1), 0.28)
            contact(2.109 - 2.595 + edge.x, 0.283 - 0.422 + edge.y, 0.112 * s, 0.007)
          }
          if (id === 'a1h')
            for (let i = 0; i < 5; i++) {
              const y = 0.637 + 0.016 * i
              contact(2.887 - (y - 0.66) * 0.22 - 3.3, y - 0.73, 0.139 * s, 0.003)
            }
        }
      }
      const pose = rig.solve({ lean: 8, sideLean: -2, twist: 5 })
      assert.ok(pose.lean > 0, id)
      for (const apply of update) apply(pose, true)
      assert.deepEqual(rubber.array, original, id)
      for (const leg of sides) {
        assert.ok(leg.ankle.y < leg.knee.y && leg.knee.x < leg.hip.x, id)
        assert.ok(leg.toe.x < leg.ankle.x && Math.abs(leg.toe.z - leg.ankle.z) < 1e-8, id)
      }
    }
  }
})
