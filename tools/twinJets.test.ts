import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { DoubleSide, Group, Mesh, MeshBasicMaterial, Ray, Raycaster, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { bodyShell, intake } from '../src/phantom'
import { bodyPanel, nacelle } from '../src/f5a'
import { jetOutlet, setJetPower } from '../src/jetPower'
import { twinJet } from '../src/twinJets'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

const tau = Math.PI * 2

for (const [kind, turbine, holder, chamber, throat, count, gutters] of [
  ['J79', 11.714, 12.116, 0.398, 0.456, 24, [0.148, 0.245, 0.348]],
  ['J85', 12.783, 13.09, 0.219, 0.25, 12, [0.142]],
] as const) {
  test(kind + ' liner and sightlines remain clear of both fuselage sides and nacelles', () => {
    const root = new Group()
    const skin = new MeshBasicMaterial()
    const shell = new Group()
    for (const s of [1, -1]) {
      if (kind === 'J79') {
        bodyShell(shell, s, skin, skin)
        intake(shell, s, skin)
      } else {
        shell.add(new Mesh(bodyPanel(12, 13.94, s, false), skin))
        nacelle(shell, s, skin, skin)
      }
      twinJet(root, kind, s)
    }
    shell.updateMatrixWorld(true)
    const walls: MeshBVH[] = []
    shell.traverse((part) => {
      if (!(part instanceof Mesh)) return
      const g = part.geometry.clone().applyMatrix4(part.matrixWorld)
      g.computeBoundingBox()
      if (g.boundingBox!.max.x >= turbine) walls.push(new MeshBVH(g))
    })
    setJetPower(root, 'afterburner')
    const { y, z, start, end, afterburner } = jetOutlet(root)!.outlet
    root.updateMatrixWorld(true)
    for (const s of [-1, 1]) {
      const center = s * Math.abs(z)
      // Sweep the entire bore, including the outer edge that a straight
      // aft photograph cannot see through the converging leaves.
      const ray = new Ray()
      for (let j = 0; j <= 42; j++) {
        const x = turbine + ((end - turbine) * j) / 42
        const u = Math.max(0, Math.min(1, (x - holder) / (start - holder)))
        const radius = x < start ? chamber + (throat - chamber) * u * u * (3 - 2 * u) : afterburner
        ray.origin.set(x, y, center)
        for (let i = 0; i < 64; i++) {
          const a = (tau * i) / 64
          ray.direction.set(0, Math.cos(a), Math.sin(a))
          for (const tree of walls) {
            assert(!tree.raycastFirst(ray, DoubleSide, 0, radius), kind + ' station ' + x + ' angle ' + a)
          }
        }
      }
      const camera = new Raycaster()
      const look = (r: number) => {
        camera.set(
          new Vector3(end + 0.3, y + r * Math.cos(0.105), center + r * Math.sin(0.105)),
          new Vector3(-1, 0, 0),
        )
        const h = camera.intersectObject(root)[0]
        assert(h)
        return h
      }
      const cone = look(0.003)
      assert(cone.point.x < holder && cone.point.x > turbine)
      assert(look(0.26 * chamber).point.x < cone.point.x - 0.05)
      for (const r of gutters) {
        const hit = look(r - 0.01)
        assert.equal(hit.object.name, kind + ' flameholder')
        assert(Math.abs(hit.point.x - holder) < 0.1)
      }
    }
  })
  test(
    kind + ' paired leaves and seals cover the iris through all three powers and restore cruise exactly',
    () => {
      const root = new Group()
      root.position.x = -7.65
      for (const s of [1, -1]) twinJet(root, kind, s)
      const baseline = new Map<Mesh, Float32Array>()
      root.traverse((part) => {
        if (part instanceof Mesh) baseline.set(part, part.geometry.attributes.position.array.slice())
      })
      const probe = new Raycaster()
      for (const power of ['cruise', 'military', 'afterburner', 'cruise'] as const) {
        setJetPower(root, power)
        root.updateMatrixWorld(true)
        const { outlet } = jetOutlet(root)!
        const { end, y, z } = outlet
        const radius = outlet[power]
        for (const s of [1, -1]) {
          const moving = root.getObjectByName(
            (s > 0 ? 'Port' : 'Starboard') + ' ' + kind + ' variable nozzle',
          )!
          for (let i = 0; i < count; i++) {
            for (const fraction of [0.001, 0.226, 0.255, 0.35, 0.394, 0.5, 0.61, 0.725, 0.849]) {
              const a = (tau * (i + fraction)) / count
              probe.set(
                new Vector3(root.position.x + end - 0.012, y, s * Math.abs(z)),
                new Vector3(0, Math.cos(a), Math.sin(a)),
              )
              const hit = probe.intersectObject(moving)[0]
              assert(hit)
              assert(Math.abs(hit.distance - radius) < 0.011, kind + ' ' + power + ' opening ' + hit.distance)
              if (fraction === 0.5) assert.equal(hit.object.name, kind + ' interleaved seals')
              if (fraction === 0.001) assert.equal(hit.object.name, kind + ' inner leaves')
            }
          }
        }
        for (const [part, points] of baseline) {
          if (power === 'cruise' || part.parent!.name.includes('tailpipe'))
            assert.deepEqual(part.geometry.attributes.position.array, points)
        }
      }
    },
  )
}
