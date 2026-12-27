import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { flightKit, isJet } from '../src/flightKit'
import { aviator } from '../src/pilot'
import { models } from '../src/models'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('every aircraft offers both a cockpit overview and a pilot portrait', () => {
  for (const { id, views } of models) {
    assert(views.pilot && views.cockpit, id)
    assert(views.pilot[2] < views.cockpit[2], id)
    assert(views.pilot[4] >= 24 && views.pilot[4] <= 120, id)
  }
})

for (const service of ['raf', 'luftwaffe', 'vvs', 'usaf', 'vpaf', 'jagd', 'usaaf'] as const) {
  test(service + ' crew have textured flying gear and a hose attached to each posed mask', () => {
    const kit = flightKit(service)
    const jet = isJet(service)
    const seat = new Group()
    const front = aviator(seat, kit)
    const single = service === 'raf' || service === 'vpaf' || service === 'jagd' || service === 'usaaf'
    const crew = single ? [front] : [front, aviator(seat, kit, true)]
    assert.equal(seat.getObjectByName('Pilot'), front)
    const turns = new Set<number>()
    for (const person of crew) {
      const helmet = person.children.find((part) => part instanceof Group)
      assert(helmet)
      turns.add(helmet.rotation.y)
      const bounds = new Box3().setFromObject(helmet, true).getSize(new Vector3())
      assert(bounds.y > 0.22 && bounds.y < 0.33)
      assert(bounds.z > 0.22 && bounds.z < 0.34)
      const hose = person.getObjectByName('Corrugated oxygen hose')
      assert(hose instanceof Mesh)
      // Verify physical contact with the actual coupling after posing the head.
      const start = new Vector3().fromBufferAttribute(hose.geometry.attributes.position, 0)
      const point = new Vector3()
      let gap = Infinity
      helmet.traverse((part) => {
        if (!(part instanceof Mesh) || part.material !== kit.dark) return
        const positions = part.geometry.attributes.position
        for (let i = 0; i < positions.count; i++) {
          point.fromBufferAttribute(positions, i).applyMatrix4(part.matrixWorld)
          gap = Math.min(gap, point.distanceTo(start))
        }
      })
      assert(gap < 0.006, 'Gap at mask coupling: ' + gap + ' m')
      const gloves = person.getObjectByName('Gauntlet')
      assert(gloves instanceof Mesh)
      hose.geometry.boundsTree = new MeshBVH(hose.geometry)
      const hoseToGloves = gloves.matrixWorld.clone().invert().multiply(hose.matrixWorld)
      const hands = new MeshBVH(gloves.geometry)
      assert(!hands.intersectsGeometry(hose.geometry, hoseToGloves), 'Oxygen hose crosses a glove')
      const materials = new Set<MeshStandardMaterial>()
      person.traverse((part) => {
        if (!(part instanceof Mesh)) return
        const { material, geometry } = part
        materials.add(material)
        if (!material.map) return
        assert(
          geometry.index && geometry.attributes.uv,
          'Mapped geometry must support GLB tangent generation',
        )
        assert.equal(geometry.attributes.uv.count, geometry.attributes.position.count)
      })
      // Garment dyes can differ between seats, but both use the same maps.
      const worn = [kit.cloth, kit.web].map((roll) => {
        const piece = person.getObjectByName('Restrained torso')!.getObjectByName(roll.name)
        assert(piece instanceof Mesh && piece.material instanceof MeshStandardMaterial)
        assert.equal(piece.material.map, roll.map)
        assert.equal(piece.material.bumpMap, roll.bumpMap)
        return piece.material
      })
      for (const material of [...worn, kit.mask, jet ? kit.helmet : kit.leather]) {
        assert(materials.has(material))
        assert(material.map && material.bumpMap && material.roughnessMap)
        assert.equal(material.map.colorSpace, SRGBColorSpace)
        assert.equal(material.map.flipY, false)
      }
      assert(materials.has(kit.visor))
    }
    assert.equal(turns.size, crew.length)
  })
}
