import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three'
import { buildHurricane } from '../src/hurricane'
import { buildIl2 } from '../src/ilyushin'
import { buildSpitfire } from '../src/spitfire'
import { buildP51 } from '../src/p51'
import { sideV, wing } from '../src/p51Details'
import { section } from '../src/geometry'
import { MeshBVH } from 'three-mesh-bvh'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

function local(root: Group) {
  root.position.set(0, 0, 0)
  root.updateMatrixWorld(true)
  return root
}

test('Hurricane bays expose tyres inboard of the curved covers and carry both radiator grids', () => {
  const aircraft = local(buildHurricane())
  const ray = new Raycaster()
  for (const [s, label] of [
    [1, 'Port'],
    [-1, 'Starboard'],
  ] as const) {
    const hits = [0.178, 0.51].map((z) => {
      ray.set(new Vector3(2.776, -2, z * s), new Vector3(0, 1, 0))
      return ray.intersectObject(aircraft)[0]
    })
    assert.equal(hits[0].object.name, label + ' retracted tyre')
    assert.equal(hits[1].object.name, label + ' undercarriage door')
    assert(hits[0].point.y > hits[1].point.y + 0.02)
  }
  const matrix = new Box3().setFromObject(aircraft.getObjectByName('Radiator matrix')!)
  const channels = aircraft.children.filter((p) => p.name === 'Radiator grille channel')
  assert.equal(channels.length, 4)
  for (const channel of channels) {
    const bounds = new Box3().setFromObject(channel)
    assert(bounds.intersectsBox(matrix))
    const x = channel.position.x < 3.56 ? 3.49 : 3.63
    assert(x >= bounds.min.x && x <= bounds.max.x && bounds.max.z >= 0.387)
  }
  assert(aircraft.getObjectByName('1932 pattern life-saving waistcoat'))
  assert(aircraft.getObjectByName('Bone waistcoat buttons'))
})

test('Il-2 gunner sling, wheel widths, fork clearance and angled FS-155 fit the two-seat airframe', () => {
  const aircraft = local(buildIl2())
  const rear = aircraft.getObjectByName('Rear crew station')!
  const sling = rear.getObjectByName('Gunner canvas sling') as Mesh
  assert(sling && !rear.getObjectByName('Seat frame') && !rear.getObjectByName('Headrest hide'))
  assert(aircraft.getObjectByName('Pilot station')!.getObjectByName('Seat frame'))
  const bounds = new Box3().setFromObject(sling)
  assert(bounds.max.z > 0.25 && bounds.min.z < -0.25 && bounds.max.y - bounds.min.y > 0.04)
  const wheels = aircraft.children.filter((o) => o.name === 'Retracted wheel')
  assert.equal(wheels.length, 2)
  for (const wheel of wheels) {
    assert(Math.abs(new Box3().setFromObject(wheel).getSize(new Vector3()).z - 0.26) < 1e-5)
  }
  const tail = aircraft.getObjectByName('Tailwheel tyre') as Mesh
  assert(Math.abs(new Box3().setFromObject(tail).getSize(new Vector3()).z - 0.15) < 1e-5)
  const tyreBounds = new MeshBVH(tail.geometry)
  for (const fork of aircraft.children.filter((o) => o.name === 'Tailwheel fork')) {
    assert(
      !tyreBounds.intersectsGeometry(
        (fork as Mesh).geometry,
        tail.matrixWorld.clone().invert().multiply(fork.matrixWorld),
      ),
    )
  }
  const lamp = aircraft.getObjectByName('FS-155 landing light')!
  const axis = new Vector3(-1, 0, 0).applyQuaternion(lamp.quaternion)
  assert(axis.z > 0.17 && axis.z < 0.23 && axis.y < -0.05 && axis.y > -0.07)
  assert.equal(aircraft.children.filter((m) => m.name === 'Lamp bracket').length, 2)
  for (const window of aircraft.children.filter((o) => o.name === 'Landing light cover')) {
    const glazing = new MeshBVH((window as Mesh).geometry)
    for (const part of lamp.children)
      assert(
        !glazing.intersectsGeometry((part as Mesh).geometry, part.matrixWorld),
        'lamp projects through glass',
      )
  }
})

function touches(a: Mesh, b: Mesh) {
  return new MeshBVH(a.geometry).intersectsGeometry(
    b.geometry,
    a.matrixWorld.clone().invert().multiply(b.matrixWorld),
  )
}
test('Spitfire hood lugs reach the frame, compass clears the column and the three trim rods reach their horns', () => {
  const aircraft = local(buildSpitfire())
  const part = (name: string) => aircraft.getObjectByName(name) as Mesh
  const lugs = aircraft.children.filter((o) => o.name === 'Hood bow lug')
  assert.equal(lugs.length, 2)
  for (const lug of lugs)
    assert(aircraft.children.some((o) => o.name === 'Moulded rubber' && touches(o as Mesh, lug as Mesh)))
  assert(part('Hood jettison pull'))
  assert(part('Parking catch') && part('Pneumatic brake lever'))
  const grip = new Box3().setFromObject(part('Spade grip'), true)
  assert(grip.containsPoint(new Vector3(4.061, 0.229, -0.046)))
  assert(grip.max.y - grip.min.y > grip.max.z - grip.min.z)
  const compass = part('Magnetic compass')
  for (const piece of compass.children) assert(!touches(part('Control column'), piece as Mesh))
  const ray = new Raycaster(new Vector3(4.113, 0.364, 0.065), new Vector3(-0.102, -0.206, 0).normalize())
  assert.equal(ray.intersectObject(aircraft)[0].object.name, 'Compass rose')
  const card = (part('Compass rose').material as MeshStandardMaterial).map!.image as HTMLCanvasElement
  assert.deepEqual([card.width, card.height], [300, 300])
  for (const name of ['Port elevator', 'Starboard elevator', 'Rudder']) {
    const rod = part(name + ' trim pushrod')
    const pivot = part(name + ' trim horn')
    assert(touches(rod, pivot), name)
    if (name === 'Rudder') assert(rod.position.z < 0)
    else assert(rod.position.y > 0.212)
    const surface = name === 'Rudder' ? 'Fin and rudder' : 'Horizontal stabilizer'
    assert(aircraft.children.some((o) => o.name === surface && touches(o as Mesh, pivot)))
  }
})

test('P-51 chin, duct exits, national markings and starboard oxygen mounting', () => {
  const aircraft = local(buildP51())
  const part = (name: string) => aircraft.getObjectByName(name) as Mesh
  const parts = (name: string) => aircraft.children.filter((o) => o.name === name) as Mesh[]
  const ray = new Raycaster()
  for (const z of [-0.03, 0.03]) {
    ray.set(new Vector3(0.655, -0.491, z), new Vector3(1, 0, 0))
    const throat = ray.intersectObject(aircraft)[0]
    assert.equal(throat.object.name, 'Carburettor throat')
    assert(throat.point.x > 0.89)
    ray.set(new Vector3(0.655, -0.542, z), new Vector3(1, 0, 0))
    const lip = ray.intersectObject(aircraft)[0]
    assert.equal(lip.object.name, 'Carburettor intake lip')
    assert(lip.point.x < 0.76)
  }
  const sample = (mesh: Mesh, u: number, v: number) => {
    assert(mesh.material instanceof MeshStandardMaterial && mesh.material.map)
    const canvas = mesh.material.map.image as HTMLCanvasElement
    return canvas
      .getContext('2d')!
      .getImageData(Math.floor(u * canvas.width), Math.floor(v * canvas.height), 1, 1).data
  }
  for (const [name, x] of [
    ['Oil cooler', 5.21],
    ['Radiator', 6.42],
  ] as const) {
    const hinge = part(name + ' hinge')
    const door = part(name + ' exit flap')
    assert(touches(hinge, part('Radiator scoop')) && touches(hinge, door))
    ray.set(new Vector3(x, -2, 0.013), new Vector3(0, 1, 0))
    const [paint, roof] = ray.intersectObject(aircraft)
    assert.equal(paint.object.name, door.name)
    assert.equal(roof.object.name, name + ' duct roof')
    assert(roof.point.y - paint.point.y > 0.09)
    if (name === 'Radiator') {
      const [r, g, b] = sample(door, paint.uv!.x, paint.uv!.y)
      assert(Math.min(r, g, b) > 175, 'white stripe across exit flap')
    }
  }
  const wall = part('Starboard cockpit wall'),
    plate = part('Oxygen mounting plate')
  assert(touches(wall, plate))
  for (const channel of parts('Oxygen mounting channel')) {
    assert(touches(plate, channel))
    assert(touches(channel, part('Oxygen regulator')))
  }
  assert(touches(part('Oxygen hose clip'), part('Oxygen supply hose')))
  const blue = (m: Mesh, u: number, v: number) => {
    const [r, g, b] = sample(m, u, v)
    assert(b > r + 22 && b > g + 15 && r < 80, 'insignia blue beyond the star')
  }
  for (const fuselage of parts('Fuselage')) {
    blue(fuselage, 6.22 / 9.4, (sideV(6.22, 0) - 0.37 * 1.065) / 2.1)
  }
  for (const [z, r] of [
    [4.5, 0.36],
    [-4.42, 0.345],
  ]) {
    const [le, te] = section(wing, Math.abs(z))
    const x = (le + te) / 2 - 1.065 * r
    ray.set(new Vector3(x, 2 * Math.sign(z), z), new Vector3(0, -Math.sign(z), 0))
    const mark = ray.intersectObjects(parts('Wing'))[0]
    blue(mark.object as Mesh, mark.uv!.x, mark.uv!.y)
  }
})
