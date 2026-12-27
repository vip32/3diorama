import * as T from 'three'
import { face } from './dashboard'
import { assemble, type FlightKit } from './flightKit'
import { grid, workshop, type P } from './geometry'
import { engraving } from './uh1hPanel'

const { PI, cos, sin } = Math
const ink = '#161819',
  ivory = '#dedcd3'
export type Dial = Parameters<typeof face>[1]

// Local panel dimensions in millimetres. The circular bezels and their
// curved glass sample the same part of the sheet as the engraved dial.
export function analogPanel(
  panel: T.Group,
  k: FlightKit,
  w: number,
  h: number,
  crown: (x: number) => number,
  center = w / 2,
) {
  const parts = new T.Group()
  const { rod, block, mesh, tube } = workshop(parts)
  const { plate, label, screw, p, finish } = engraving(w, h, w > 1000 ? 2160 : 3380)
  const { c, line, disk, rect, metal } = p
  const { steel, rubber, dark } = k
  const at = (x: number, y: number, d = 0): P => [d, h / 2 - y, center - x]
  const sample = (x: number, y: number, d = 0): [number, number, number, number, number] => [
    ...at(x, y, d),
    x / w,
    y / h,
  ]
  const dials: Dial[] = []
  function knob(x: number, y: number, r = 8, angle = 0) {
    rod(at(x, y), at(x, y, 5), r + 1.6, steel, r, 14)
    rod(at(x, y, 4), at(x, y, 21), r, rubber, r - 0.8, 14)
    rod(at(x, y, 21), at(x + (r - 1) * sin(angle), y - (r - 1) * cos(angle), 21), 0.9, k.stitch, 0.9, 6)
    for (let i = 0; i < 5; i++) {
      const t = (i * PI) / 4 - PI / 2
      line(ivory, x + (r + 3) * sin(t), y - (r + 3) * cos(t), x + (r + 5) * sin(t), y - (r + 5) * cos(t), 0.8)
    }
  }
  function toggle(x: number, y: number) {
    rod(at(x, y, 0), at(x, y, 5), 6, steel, 5.6, 6)
    rod(at(x, y, 5), at(x, y - 6, 21), 2.1, dark, 3.8, 9)
  }
  function lamp(x: number, y: number, msg: string, red = false) {
    plate(x - 20, y - 12, 40, 24)
    rect(red ? '#993829' : '#b27823', x - 13, y - 8, 26, 16)
    line('#eee5aa', x - 13, y - 8, x + 13, y - 8, 0.6)
    label(msg, x, y, 4.7, ink)
    metal.fillStyle = '#954813'
    metal.fillRect(x - 13, y - 8, 26, 16)
  }
  function dial(d: Dial) {
    const [x, y, r, name, , , kind] = d
    dials.push(d)
    plate(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4, '#323635')
    disk('#111212', x, y, r)
    disk('#585948', x, y, r - 1.6)
    disk(ink, x, y, r - 2.8)
    face(c, d, true)
    if (kind === 'horizon' || kind === 'altimeter') knob(x + r - 7, y + r - 7, 6.7)
    if (name === 'RPM') {
      // The inner amber scale carries a second needle.
      c.save()
      c.translate(x, y)
      for (let j = -12; j <= 12; j++) {
        c.save()
        c.rotate(j * 0.221)
        rect('#dba33a', -0.55, -0.4 * r, 1.1, j % 3 ? 2 : 4)
        c.restore()
      }
      line('#e1ad4a', 0, 0, r * 0.47, r * 0.1, 1.6)
      disk('#b9b6ad', 0, 0, 3.1)
      c.restore()
    }
  }
  function build(name: string, split = 0) {
    const fascia = finish(name)
    const glass = new T.MeshPhysicalMaterial({
      name: 'Instrument glass',
      map: fascia.map,
      roughness: 0.19,
      roughnessMap: fascia.roughnessMap,
      clearcoat: 0.32,
      clearcoatRoughness: 0.1,
    })
    const companion = split ? fascia.clone() : fascia
    if (split) companion.name = 'Copilot and engine group'
    for (const [a, b] of split
      ? [
          [0, split],
          [split, w],
        ]
      : [[0, w]]) {
      mesh(
        grid(
          60,
          4,
          (u, v) => {
            const x = a + (b - a) * u
            return sample(x, T.MathUtils.lerp(crown(x), h, v))
          },
          true,
        ),
        a < split ? companion : fascia,
      )
    }
    for (const [x, y, r] of dials) {
      const lens = (t: number, f: number, d: number) =>
        sample(x + r * f * cos(2 * PI * t), y + r * f * sin(2 * PI * t), d)
      mesh(
        grid(30, 4, (u, v) => {
          const [radius, d] = [
            [0.846, 3],
            [0.868, 7.3],
            [0.93, 8.5],
            [1, 5],
            [1.02, -0.5],
          ][Math.round(v * 4)]
          return lens(u, radius, d)
        }),
        x < split ? companion : fascia,
      )
      mesh(
        grid(30, 3, (u, v) => lens(u, 0.001 + v * 0.856, 4.9 - 2 * v * v)),
        glass,
      )
    }
    // Rolled de-glare lip wraps under the sides of the metal instrument case.
    const top = (u: number, v: number): P => at(u * w, crown(u * w) - 12 + v * 13, 37 - v * 191)
    mesh(
      grid(56, 5, (u, v) => [...top(u, v), u, v], true),
      dark,
    )
    tube(
      Array.from({ length: 43 }, (_, i) => top(i / 42, 0)),
      7,
      rubber,
    )
    for (const u of [0, 1]) {
      const x = u * w
      mesh(
        grid(
          8,
          3,
          (v, t) => {
            const [a, b, z] = top(u, v)
            return [a * (1 - t) - 127 * t, b * (1 - t) - 0.462 * h * t, z, v, t]
          },
          !u,
        ),
        dark,
      )
      tube([top(u, 0), at(x, crown(x) + 13, 26), at(x, 0.59 * h, 0)], 7, rubber)
    }
    // Follow the clipped shoulders with a tapered back rather than
    // pushing a rectangular box through the sloping forward glazing.
    mesh(
      grid(60, 3, (u, v) => [...at(u * w, crown(u * w) - 2 + v * 27, -1 - 147 * v), u, v]),
      dark,
    )
    mesh(
      grid(60, 3, (u, v) => [...at(u * w, T.MathUtils.lerp(crown(u * w) + 23, h, v), -147), u, v]),
      dark,
    )
    block(at(w / 2, h * 0.71, -74), [146, h * 0.58, w], dark, 6)
    for (const s of [0.17, 0.83]) {
      const [x, y, z] = top(s, 0)
      block([x - 6, y - 9, z], [18, 16, 46], rubber, 4)
      rod([x - 6, y - 16, z], [x - 8, y - 21, z], 5.4, k.stitch, 4, 10)
    }
    assemble(panel, parts)
  }
  return { dial, knob, toggle, lamp, at, plate, label, screw, p, build }
}

// Recessed radio, electrical and circuit-breaker boxes are grouped on a
// common faceplate. The names and order belong to the aircraft.
export function switchBank(
  parent: T.Group,
  k: FlightKit,
  columns: string[][],
  width: number,
  length: number,
  depth: number,
  name: string,
) {
  const { plate, p, label, finish } = engraving(width, length, 2600)
  const { rect, line, disk } = p
  const parts = new T.Group()
  const { rod, block, mesh } = workshop(parts)
  const at = (x: number, y: number, d = 0): P => [y, d, width / 2 - x]
  const colWidth = width / columns.length
  for (const [j, col] of columns.entries()) {
    const x = colWidth * j,
      pitch = length / col.length
    for (const [i, msg] of col.entries()) {
      const y = i * pitch,
        middle = y + pitch * 0.59
      plate(x + 2.5, y + 1.6, colWidth - 5, pitch - 3.2)
      label(msg, x + colWidth / 2, y + 9, 5.8)
      if (msg === 'CAUTION' || msg === 'BREAKERS') {
        for (let l = 0; l < 3; l++)
          for (let m = 0; m < 4; m++) {
            const ax = x + ((m + 0.5) * colWidth) / 4,
              ay = y + 15 + ((l + 0.5) * (pitch - 18)) / 3
            if (msg === 'CAUTION') {
              rect('#765532', ax - 10, ay - 5, 20, 10)
              line('#aea486', ax - 7, ay, ax + 6, ay, 1.4)
            } else {
              rod(at(ax, ay), at(ax, ay, 10), 5.5, k.rubber, 5.2, 9)
              line(ivory, ax - 4, ay - 8, ax + 4, ay - 8, 1.5)
            }
          }
        continue
      }
      const radio = /^(UHF|FM|VHF|ADF|VOR|NAV|TRANSPONDER)$/.test(msg)
      if (radio) {
        rect('#171812', x + colWidth / 2 - 19, middle - 9, 38, 18)
        label(msg === 'UHF' ? '243.0' : msg === 'VHF' ? '121.5' : 'CH  02', x + colWidth / 2, middle, 7.5)
      }
      const count = colWidth > 120 && !radio ? 3 : 2
      for (let l = 0; l < count; l++) {
        const a = x + 19 + (l * (colWidth - 38)) / (count - 1)
        if (radio || (l === 0 && i % 3 !== 0)) {
          disk(ink, a, middle, 11.5)
          for (let n = -4; n <= 4; n++) {
            const t = n * 0.62
            line(ivory, a + 12.7 * sin(t), middle - 12.7 * cos(t), a + 15 * sin(t), middle - 15 * cos(t), 1)
          }
          rod(at(a, middle), at(a, middle, 14), 10, k.rubber, 8, 12)
          rod(at(a, middle, 14), at(a + sin(a) * 7, middle - cos(a) * 7, 14), 1, k.stitch, 1, 6)
        } else {
          rod(at(a, middle), at(a, middle, 4), 5, k.steel, 5, 6)
          rod(at(a, middle, 4), at(a, middle - 6, 18), 1.9, k.steel, 2.4, 8)
          label('ON', a, middle - 14, 4.6)
          label('OFF', a, middle + 13, 4.6)
        }
      }
    }
  }
  for (const edge of [2, width - 2]) rod(at(edge, 0, 1), at(edge, length, 1), 2.5, k.steel, 2.5, 9)
  block([length / 2, -depth / 2 - 1, 0], [length, depth, width + 6], k.dark, 7)
  const face = finish(name)
  mesh(
    grid(4, 4, (u, v) => [...at(width * u, length * v), u, v], true),
    face,
  )
  assemble(parent, parts)
}
