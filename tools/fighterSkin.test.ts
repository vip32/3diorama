import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import type { MeshPhysicalMaterial } from 'three'
import { wing as bfWing } from '../src/bf109Details'
import { bf109Fin, bf109Tail, bf109Wing } from '../src/bf109Paint'
import { wing as fwWing } from '../src/fw190Details'
import { fw190Fin, fw190Tail, fw190Wing } from '../src/fw190Paint'
import { crusaderFin } from '../src/f8ePaint'
import { fin, rudder } from '../src/f8ePlan'
import { hurricaneWing } from '../src/hurricanePaint'
import { sideV } from '../src/p51Details'
import { p51Body, p51Wing } from '../src/p51Paint'
import { section } from '../src/geometry'
import { skinMap } from '../src/skin'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

function probe(material: MeshPhysicalMaterial, width: number, height: number) {
  const { data, width: nx, height: ny } = skinMap(material.bumpMap!)!.image
  return (x: number, y: number) => {
    const i = 4 * (Math.floor((y * ny) / height) * nx + Math.floor((x * nx) / width))
    return Array.from(data!.slice(i, i + 4))
  }
}

// Across successive ribs, fabric sags both ways without metal polish variation.
function fabric(from: number, to: number, sample: (v: number) => number[]) {
  const slopes = []
  for (let v = from; v < to; v += 0.01) {
    const [, dy, , polish] = sample(v)
    assert.equal(polish, 128)
    slopes.push(dy - 128)
  }
  assert(Math.min(...slopes) < -8 && Math.max(...slopes) > 8)
}

test('fighter wing relief meets the painted spar and changes from metal flap to fabric aileron', () => {
  for (const { sample, wing, origin, spar } of [
    { sample: probe(bf109Wing(1, true), 2.45, 5), wing: bfWing, origin: 1.9, spar: 0.38 },
    { sample: probe(fw190Wing(1, true), 2.8, 5.3), wing: fwWing, origin: 1.55, spar: 0.3 },
  ]) {
    const trailing = (z: number) => sample(section(wing, z)[1] - origin - 0.14, z)
    fabric(3.45, 4.35, trailing)
    let polishedFlap = false
    for (let z = 1.25; z < 2.7; z += 0.02) {
      const [lead, trail] = section(wing, z)
      assert.equal(sample(lead + (trail - lead) * spar - origin, z)[3], 128)
      if (trailing(z)[3] !== 128) polishedFlap = true
    }
    assert(polishedFlap)
  }
})

test('Dunkirk Hurricane has Type A roundels over Night port and white starboard wings', () => {
  for (const side of [1, -1]) {
    const canvas = hurricaneWing(side, false).map!.image as HTMLCanvasElement
    const ctx = canvas.getContext('2d')!
    // Move outboard from the roundel centre, clear of the spar and rib seams.
    const sample = (offset: number) => {
      const x = Math.floor((1.385 / 3.3) * canvas.width)
      const y = Math.floor(((4.064 + offset) / 6.1) * canvas.height)
      return ctx.getImageData(x, y, 1, 1).data
    }
    const centre = sample(0)
    const blue = sample(0.44)
    assert(centre[0] > 2 * centre[2])
    assert(sample(0.22)[1] > 190)
    assert(blue[2] > 2 * blue[0])
    const underside = sample(0.74)
    assert(side > 0 ? underside[1] < 60 : underside[1] > 190)
  }
})

test('VF-211 checks follow the swept rudder on both sides of the Crusader', () => {
  for (const side of [1, -1]) {
    const canvas = crusaderFin(side).map!.image as HTMLCanvasElement
    const ctx = canvas.getContext('2d')!
    // Nine pairs in the 1967 photograph, beginning with red next to the hinge.
    for (let row = 0; row < 9; row++) {
      const y = 3.03 - ((row + 0.5) * 2.08) / 9
      const hinge = rudder(y)
      const width = section(fin, y)[1] - hinge
      for (let column = 0; column < 2; column++) {
        const x = hinge + (0.25 + 0.5 * column) * width
        const u = Math.floor(((x - 10) / 6.7) * canvas.width)
        const v = Math.floor(((3.75 - y) / 3.35) * canvas.height)
        const [red, green, blue] = ctx.getImageData(u, v, 1, 1).data
        if ((row + column) % 2 === 0) assert(red > 2 * green && red > 2 * blue)
        else assert(Math.min(red, green, blue) > 180)
      }
    }
  }
})

test('October 1944 Mustang carries invasion bands below the fuselage only', () => {
  for (const side of [1, -1]) {
    const wing = p51Wing(side, false).map!.image as HTMLCanvasElement
    const ctx = wing.getContext('2d')!
    // Across all five former bands, aft of the ejection chutes.
    for (const z of [1.58, 2.04, 2.49, 2.95, 3.41]) {
      const [r, g, b] = ctx.getImageData(
        Math.floor((1.63 * wing.width) / 3),
        Math.floor((z * wing.height) / 5.7),
        1,
        1,
      ).data
      assert(Math.min(r, g, b) > 110 && Math.max(r, g, b) < 222)
    }
  }
  const body = p51Body(1).map!.image as HTMLCanvasElement
  const ctx = body.getContext('2d')!
  const sample = (x: number) =>
    ctx.getImageData(
      Math.floor((x * body.width) / 9.4),
      Math.floor((sideV(x, -0.46) * body.height) / 2.1),
      1,
      1,
    ).data[0]
  assert(sample(5.81) < 80 && sample(6.25) > 180 && sample(6.7) < 80)
})

test('Mustang alloy changes at the aft lap joints without a false seam through the codes', () => {
  const sample = probe(p51Body(1), 9.4, 2.1)
  for (const x of [6.1, 6.85, 7.55]) {
    for (const y of [0.32, -0.22]) assert.equal(sample(x, sideV(x, y))[3], 128)
    assert.equal(sample(x, 0.93)[3], sample(x, 0.97)[3])
  }
})

test('rudders and elevators show fabric sag while rudder trim tabs stay flat', () => {
  const bf = probe(bf109Fin(1), 2, 1.2)
  const fw = probe(fw190Fin(1), 2, 1.75)
  fabric(0.35, 1.1, (y) => bf(1.47, y))
  fabric(0.35, 1.4, (y) => fw(1.54, y))
  assert.deepEqual(bf(1.7, 1.0), [128, 128, 0, 128])
  assert.deepEqual(fw(1.79, 1.0), [128, 128, 0, 128])
  const bfTail = probe(bf109Tail(true), 1.2, 1.4)
  const fwTail = probe(fw190Tail(true), 1.05, 1.9)
  fabric(0.2, 1.15, (z) => bfTail(0.88, z))
  fabric(0.2, 1.5, (z) => fwTail(0.82, z))
})
