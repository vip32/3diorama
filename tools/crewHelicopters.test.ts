import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Mesh, Raycaster, Vector3 } from 'three'
import { cockpit as cobra } from '../src/ah1g'
import { sightGrip } from '../src/ah1gPanel'
import { cockpit as chinook } from '../src/ch47a'
import { cargoHook } from '../src/ch47aUndercarriage'
import { finishes } from '../src/ch47aShape'
import { crewSession } from '../src/crewSession'
import { crewPresets, stationsFor, presetsFor } from '../src/crew'
import { aircraftCrew } from '../src/crewPortrait'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

// Measure the glove against the central 70 mm of each grip, excluding
// the fitting flanges. Do this after a pose change as well as at rest.
function checkContact(hands: Mesh, a: Vector3, b: Vector3, radius: number) {
  const centre = a.clone().lerp(b, 0.5)
  const axis = b.clone().sub(a).normalize()
  const p = new Vector3()
  const pos = hands.geometry.attributes.position
  const touches = [0, 0, 0, 0]
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).sub(centre)
    const t = p.dot(axis)
    if (Math.abs(t) >= 0.035) continue
    const gap = p.addScaledVector(axis, -t).length() - radius
    assert(gap > -0.002, 'knuckle crosses the grip')
    if (gap < 0.002) touches[Math.floor((t + 0.035) / 0.0175)]++
  }
  assert(
    touches.every((n) => n > 3),
    'each finger must touch the handle',
  )
}

for (const [id, build] of [
  ['ah1g', cobra],
  ['ch47a', chinook],
] as const) {
  test(id + ' crews keep the correct helmets, visible eyes, contacts and independent poses', () => {
    const root = new Group()
    build(root)
    if (id === 'ch47a') cargoHook(root, finishes())
    root.updateMatrixWorld(true)
    const member = aircraftCrew(root, id)
    const session = crewSession(id)
    assert.deepEqual(presetsFor(id), crewPresets)
    const crew = stationsFor(id)
    assert.equal(crew.length, id === 'ah1g' ? 2 : 5)
    const type = id === 'ah1g' ? 'SPH-4' : 'APH-5A'
    for (const name of crew) {
      const { person, apply, framing } = member(name)
      const head = person.getObjectByName(type + ' and boom microphone')!
      assert(head, name)
      const visor = head.getObjectByName('Retractable sun shield')!
      const hands = person.getObjectByName('Hands on controls')!.getObjectByName('Gauntlet')
      const boots = person.children.find((o) => o.name === 'Moulded rubber')
      assert(hands instanceof Mesh && boots instanceof Mesh)
      const soles = boots.geometry.attributes.position.array.slice()
      const rest = framing()
      session.edit(name, { visible: false })
      apply(session.pose(name))
      for (const other of crew) assert.equal(member(other).person.visible, other !== name)
      session.reset(name)
      session.edit(name, { mask: 'fitted', visorUp: true })
      assert.equal(session.pose(name).mask, 'removed')
      apply(session.pose(name))
      assert(!visor.visible)
      const solids: Mesh[] = []
      root.traverseVisible((o) => {
        if (o instanceof Mesh && !o.material.transparent) solids.push(o)
      })
      const camera = rest.centre.clone().addScaledVector(rest.axis, (rest.height * rest.lens) / 22.5)
      for (const eye of ['Left eye', 'Right eye']) {
        const origin = head.getObjectByName(eye)!.getWorldPosition(new Vector3())
        const ray = new Raycaster(camera, origin.sub(camera).normalize())
        assert.equal(ray.intersectObjects(solids, false)[0]?.object.name, eye, name + ' portrait')
      }
      for (const preset of crewPresets) {
        session.select(preset)
        apply(session.pose(name))
        const foot: number = new Box3().setFromObject(boots, true).min.y
        const cabin = name === 'Door gunner' || name === 'Crew chief'
        const deck =
          id === 'ah1g'
            ? name === 'Pilot'
              ? 1.125
              : 0.885
            : cabin || name === 'Flight engineer'
              ? 1.05
              : 1.555
        assert(Math.abs(foot - deck) < 0.001, name + ' feet on deck')
        assert.deepEqual(boots.geometry.attributes.position.array, soles)
        for (const s of [-1, 1]) {
          if (name === 'Gunner') {
            const { start, end, radius } = sightGrip(s)
            checkContact(hands, new Vector3(...start), new Vector3(...end), radius)
          } else if (cabin) {
            const mount = root.getObjectByName(
              (name === 'Door gunner' ? 'Port' : 'Starboard') + ' M24 window mount and M60D',
            )!
            const local = (y: number) => hands.worldToLocal(mount.localToWorld(new Vector3(s * 0.1, y, 1.02)))
            checkContact(hands, local(1.292), local(1.382), 0.016)
          } else if (name === 'Flight engineer') {
            checkContact(
              hands,
              new Vector3(-0.117, 0.263, s * 0.347),
              new Vector3(-0.117, 0.368, s * 0.347),
              0.014,
            )
          } else if (s < 0) {
            checkContact(hands, new Vector3(-0.29, 0.12, -0.032), new Vector3(-0.285, 0.219, -0.032), 0.0165)
          } else {
            checkContact(
              hands,
              new Vector3(-0.174, 0.06174, 0.224),
              new Vector3(-0.33, 0.12102, 0.224),
              0.0185,
            )
          }
        }
      }
      session.reset()
      apply(session.pose(name))
      assert(visor.visible)
      assert(framing().centre.distanceTo(rest.centre) < 1e-6, name + ' returns to original position')
    }
    if (id === 'ah1g') {
      const pilot = member('Pilot').person.getWorldPosition(new Vector3())
      const gunner = member('Gunner').person.getWorldPosition(new Vector3())
      assert(Math.abs(pilot.y - gunner.y - 0.24) < 0.001 && pilot.x - gunner.x > 1.2)
    } else {
      const look = member('Flight engineer').framing()
      assert(look.axis.y < -0.9 && Math.abs(look.centre.x - 7.23) < 0.12)
    }
  })
}
