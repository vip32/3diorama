import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { buildHuey } from '../src/uh1h'
import { rotorExposure } from '../src/uh1hRotors'
import { traceGeometry } from '../src/traceGeometry'
import { aft } from '../src/uh1hShape'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('UH-1H cabin, crew and skids fit the Army datum, with unit normals on every mesh', () => {
  const aircraft = buildHuey()
  aircraft.position.set(0, 0, 0)
  aircraft.updateMatrixWorld(true)
  const station = (name: string) => {
    const obj = aircraft.getObjectByName(name)
    assert(obj instanceof Group, name)
    return obj
  }
  assert.equal(aircraft.getObjectsByProperty('name', 'SPH-4 and boom microphone').length, 4)
  for (const name of ['Crew chief', 'Door gunner', 'Pilot', 'Copilot']) {
    const crew = station(name)
    const head = crew.getObjectByName('SPH-4 and boom microphone')!
    const bounds = new Box3().setFromObject(head, true)
    assert(bounds.max.y < 2.025 && bounds.max.y > 1.82, name)
    assert(crew.getObjectByName('Hands on controls')?.getObjectByName('Gauntlet'), name)
  }
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'Port' : 'Starboard'
    const lights = aircraft.getObjectByName(side + ' upper and lower position lights')!
    const bounds = new Box3().setFromObject(lights, true)
    assert(bounds.min.y < 0.8 && bounds.max.y > 2.14, side + ' lights must span the cabin')
    assert((s > 0 ? bounds.min.z : -bounds.max.z) > 0.86, side + ' lights on wrong side')
    const mount = new Box3().setFromObject(station(side + ' M23 and M60D'), true)
    const hand = station(s > 0 ? 'Door gunner' : 'Crew chief').getObjectByName('Gauntlet')!
    assert(mount.intersectsBox(new Box3().setFromObject(hand, true)))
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
