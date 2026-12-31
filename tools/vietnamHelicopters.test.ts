import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Matrix4, Mesh, Raycaster, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { models } from '../src/models'
import { aircraftCrew } from '../src/crewPortrait'
import { crewPresets, defaultCrewPose, stationsFor } from '../src/crew'
import { lightingFits, prepareLoadouts } from '../src/loadouts'
import { hangLoads, suspendedLoads } from '../src/suspendedLoads'
import { canopyRail } from '../src/wet'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

for (const id of ['ah1g', 'ch47a'] as const)
  test(id + ' has independent crew stations, working rotor exposure and complete loadouts', async () => {
    const model = models.find((m) => m.id === id)!
    const { build, exposure } = await model.load()
    const root = build()
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root, true).getSize(new Vector3())
    assert(Math.abs(size.x - model.length) < 0.05)
    assert(Math.abs(size.z - model.span) < 0.01)
    const rail = canopyRail(root)
    assert(rail.every(Number.isFinite))
    assert.equal(
      rail.some((v) => v !== 0),
      id === 'ah1g',
      'only the Cobra has a continuous sill',
    )
    const crew = aircraftCrew(root, id)
    assert.equal(stationsFor(id).length, id === 'ah1g' ? 2 : 5)
    for (const name of stationsFor(id)) {
      const station = crew(name)
      assert.equal(root.getObjectsByProperty('name', name).length, 1)
      assert(
        station.person.getObjectByName(
          id === 'ah1g' ? 'SPH-4 and boom microphone' : 'APH-5A and boom microphone',
        ),
      )
      const saved = station.framing().centre
      for (const preset of crewPresets) {
        const pose = defaultCrewPose(name, preset, id)
        station.apply({ ...pose, visorUp: true })
        const { centre, axis } = station.framing()
        assert(centre.toArray().every(Number.isFinite))
        assert(Math.abs(axis.length() - 1) < 1e-6)
      }
      station.apply(defaultCrewPose(name, 'Transit', id))
      assert(station.framing().centre.distanceTo(saved) < 0.001, name)
    }
    assert(exposure)
    const rotor = exposure(root)
    assert(rotor.moving.size)
    const yaw = (name: string) => root.getObjectByName(name)!.rotation.y
    const turns =
      id === 'ah1g' ? ['Main rotor blade', 'Tail rotor blade'] : ['Forward rotor blade', 'Aft rotor blade']
    const axes = turns.map((name) => {
      const blades = root.getObjectsByProperty('name', name)
      assert.equal(blades.length, id === 'ah1g' ? 2 : 3)
      const head = blades[0].parent!
      return { head, blades, phase: head.rotation.y }
    })
    if (id === 'ch47a') {
      // The discs overlap. Sample a complete 120° repeating cycle of the
      // synchronised heads, including the raised tips of all six blades.
      const skins = axes.map(({ blades }) =>
        blades.map((blade) => {
          const skin = blade.getObjectByName('Bonded blade skins and leading edge abrasion strips')
          assert(skin instanceof Mesh)
          skin.geometry.computeBoundingBox()
          assert(Math.abs(2 * skin.geometry.boundingBox!.max.z - model.rotors!.diameter) < 0.001)
          return skin
        }),
      )
      const bvh = new MeshBVH(skins[0][0].geometry.clone())
      const relative = new Matrix4()
      for (let degree = 0; degree < 120; degree += 2) {
        rotor.pose(degree / (230 * 6))
        for (const { head } of axes) head.updateMatrixWorld(true)
        for (const front of skins[0]) {
          for (const aft of skins[1]) {
            relative.copy(front.matrixWorld).invert().multiply(aft.matrixWorld)
            assert(!bvh.intersectsGeometry(aft.geometry, relative), 'blades collide at ' + degree + '°')
          }
        }
      }
      rotor.pose(0)
    }
    const r = yaw('Pilot')
    rotor.pose(0.01)
    const rpm = axes.map(({ head, phase }) => Math.round(((head.rotation.y - phase) * 3000) / Math.PI))
    assert.deepEqual(rpm, id === 'ah1g' ? [324, 1677] : [230, -230])
    rotor.pose(0)
    for (const { head, phase } of axes) assert.equal(head.rotation.y, phase)
    assert.equal(yaw('Pilot'), r)
    const fits = (await lightingFits(id))!
    const select = prepareLoadouts(root, fits)
    root.updateMatrixWorld(true)
    const normal = new Vector3()
    root.traverse((part) => {
      if (!(part instanceof Mesh)) return
      const n = part.geometry.attributes.normal
      for (let i = 0; i < n.count; i++) {
        if (!(Math.abs(1 - normal.fromBufferAttribute(n, i).lengthSq()) < 0.001))
          assert.fail((part.name || part.parent?.name) + ' invalid normal ' + i)
      }
    })
    const counts = (...names: string[]) => {
      const c = names.map(() => 0)
      root.traverseVisible((p) => {
        const i = names.indexOf(p.name)
        if (i >= 0) c[i]++
      })
      return c
    }
    if (id === 'ah1g') {
      const skin = root.getObjectByName('Synchronized elevator skins') as Mesh
      const vertices = skin.geometry.attributes.position
      for (const side of [-1, 1]) {
        const edge = (z: number) => {
          let x = Infinity
          for (let i = 0; i < vertices.count; i++)
            if (Math.abs(vertices.getZ(i) - side * z) < 0.0001) x = Math.min(x, vertices.getX(i))
          return x
        }
        const sweep = Math.atan2(edge(0.6209) - edge(0.302), 0.3189)
        assert(Math.abs((sweep * 180) / Math.PI - 19.9) < 0.01)
        const console = root
          .getObjectByName('Pilot station')!
          .getObjectByName(side > 0 ? 'Port console' : 'Starboard console')!
        for (const x of [2.545, 3.04]) {
          const at = root.localToWorld(new Vector3(x, 1.126, side * 0.342))
          const ray = new Raycaster(at, new Vector3(0, 1, 0), 0, 0.11)
          const web = ray.intersectObject(root.getObjectByName('Stepped tandem cockpit and ventilation')!)
          const box = ray.intersectObject(console)
          assert(
            web.length && box.length && web.some((hit) => Math.abs(hit.distance - box[0].distance) < 0.009),
          )
        }
      }
      const pilot = root.getObjectByName('Pilot')!,
        gunner = root.getObjectByName('Gunner')!
      assert(pilot.getWorldPosition(new Vector3()).x > gunner.getWorldPosition(new Vector3()).x + 1)
      assert(pilot.getWorldPosition(new Vector3()).y > gunner.getWorldPosition(new Vector3()).y + 0.2)
      for (const i of [0, 2, 1, 0]) {
        select(i)
        assert.deepEqual(
          counts('M18A1 · minigun pod', 'M159 · 19 tubes', 'M28A1 chin turret · M134 and M129'),
          [
            [2, 2, 1],
            [0, 4, 1],
            [0, 0, 1],
          ][i],
        )
      }
    } else {
      const options = [
        'M2A2 · 105 mm howitzer',
        'Netted stores',
        'M151A1 · quarter-ton truck',
        'UH-1 · stripped recovery airframe',
      ]
      for (const i of [0, 3, 2, 1, 4, 0]) {
        select(i)
        assert.deepEqual(
          counts(...options),
          options.map((_, j) => Number(j === i)),
        )
        assert.deepEqual(counts('Cargo slings and shackles', 'Centre cargo hook', 'Pilot', 'Perspex hood'), [
          Number(i !== 4),
          1,
          1,
          1,
        ])
      }
      const roof = root.getObjectByName('Flight deck frames, escape panels and nose fittings')!
      const panel = root.getObjectByName('Overhead switch panel')!
      const housing = new Box3().setFromObject(panel, true)
      let mounts = 0
      roof.traverse((m) => {
        if (!(m instanceof Mesh)) return
        const v = m.geometry.attributes.position
        const p = new Vector3()
        for (let i = 0; i < v.count; i++) {
          p.fromBufferAttribute(v, i).applyMatrix4(m.matrixWorld)
          if (housing.containsPoint(p) && p.y > housing.max.y - 0.01) mounts++
        }
      })
      assert(mounts >= 16, 'overhead fittings must reach case')
      const cargo = root.getObjectByName(options[3])!
      assert(!cargo.getObjectByName('Pilot') && !cargo.getObjectByName('Main rotor'))
      assert(cargo.getObjectByName('Recovery airframe glazing'))
      const hook = root.getObjectByName('Centre cargo hook')!
      const bearing = root.localToWorld(new Vector3(7.23, 0.245, 0))
      assert(new Box3().setFromObject(hook, true).containsPoint(bearing))
      for (const lines of root.getObjectsByProperty('name', 'Cargo slings and shackles')) {
        const b = new Box3().setFromObject(lines, true)
        assert(b.containsPoint(bearing))
        assert(b.min.y < bearing.y - 3)
      }
      const lifts = suspendedLoads(root)
      assert.equal(lifts.length, 4)
      const bank = new Group()
      bank.add(root)
      for (const [roll, dive] of [
        [30, 0],
        [-46, 12],
        [0, 0],
      ]) {
        bank.rotation.set((roll * Math.PI) / 180, 0, (dive * Math.PI) / 180, 'ZXY')
        for (const vertical of [true, false, true]) {
          hangLoads(lifts, bank.quaternion, vertical)
          bank.updateMatrixWorld(true)
          const pivot = root.localToWorld(new Vector3(7.23, 0.245, 0))
          const down = new Vector3(0, -1, 0)
          if (!vertical) down.applyQuaternion(bank.quaternion)
          for (const lift of lifts) {
            const eye = lift.localToWorld(new Vector3(0, 0.245, 0))
            const below = lift.localToWorld(new Vector3(0, -0.755, 0))
            assert(eye.distanceTo(pivot) < 1e-6, 'eye slipped off hook')
            assert(below.sub(eye).distanceTo(down) < 1e-6, lift.name)
          }
        }
      }
      // Check the actual cargo vertices in the airframe's frame of reference.
      // A perfectly vertical recovery load at extreme dive would pierce the hull.
      for (const roll of [-60, 0, 60]) {
        bank.rotation.set((roll * Math.PI) / 180, 0, (80 * Math.PI) / 180, 'ZXY')
        hangLoads(lifts, bank.quaternion, true)
        bank.updateMatrixWorld(true)
        const inverse = root.matrixWorld.clone().invert()
        const point = new Vector3()
        for (const lift of lifts) {
          let highest = -Infinity
          for (const item of lift.children) {
            if (item.name === 'Cargo slings and shackles') continue
            item.traverse((part) => {
              if (!(part instanceof Mesh)) return
              const local = new Matrix4().multiplyMatrices(inverse, part.matrixWorld)
              const v = part.geometry.attributes.position
              for (let i = 0; i < v.count; i++)
                highest = Math.max(highest, point.fromBufferAttribute(v, i).applyMatrix4(local).y)
            })
          }
          assert(Number.isFinite(highest) && highest < 0.245, lift.name + ' must clear the hook plane')
        }
      }
    }
  })
