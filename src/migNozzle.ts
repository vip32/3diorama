import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { variableNozzle } from './jetPower'
import { hull } from './mig21Details'
import { sheet } from './paint'

// R-11F2-300. The Hanoi VPAF Museum PF rear view (Joolsgriff,
// Flickr 18784650694) shows eighteen broad leaves around a smaller
// scalloped liner. Axial stations and local thicknesses are estimates.
// The MiG-21 Online nozzle schedule shows the narrow dry setting from
// flight rpm to maximum dry power, widening with reheat.
const axis = 0.005
const aperture = {
  start: 12.58,
  end: 12.92,
  y: axis,
  z: 0,
  cruise: 0.263,
  military: 0.263,
  afterburner: 0.34,
}
const tau = 2 * Math.PI
const polar = (x: number, r: number, t: number): P => [x, axis + r * Math.cos(t), r * Math.sin(t)]

function metal(name: string, color: string, roughness: number, metalness = 0.7) {
  const m = paint(color, roughness, metalness)
  m.name = name
  return m
}

// Revolve the folded profile about the jet axis. Unlike a torus this
// preserves the open downstream face of each flame stabilizer.
function turn(points: number[][]) {
  return grid(points.length - 1, 96, (u, v) => {
    const [x, r] = points[Math.round(u * (points.length - 1))]
    return [...polar(x, r, tau * v), u, v]
  })
}

function jetPipe(root: T.Group) {
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const liner = metal('Corrugated jet pipe', '#57524b', 0.72, 0.4)
  const channels = metal('Annular flameholders', '#766859', 0.58, 0.53)
  const ribs = metal('Flameholder supports', '#69615a', 0.61, 0.62)
  const hub = metal('Exhaust centrebody', '#484a44', 0.58, 0.46)
  const recess = metal('Turbine recess', '#141313', 0.92, 0.1)
  const folded = metal('Jet pipe collars', '#716b64', 0.55)
  // Scalloped cooling liner around the flameholder, blending into the
  // smooth extension tube. The outer ends of the supports enter the liner.
  const stations = [
    [11.39, 0.343, 0],
    [11.54, 0.343, 0],
    [11.56, 0.343, 0.005],
    [11.79, 0.344, 0.005],
    [11.81, 0.346, 0.002],
    [12.1, 0.348, 0],
    [12.42, 0.352, 0],
    [aperture.start, 0.353, 0],
  ]
  mesh(
    grid(stations.length - 1, 216, (u, v) => {
      const [x, r, g] = stations[Math.round(u * (stations.length - 1))]
      return [...polar(x, r + g * Math.cos(36 * tau * v), tau * v), u, v]
    }),
    liner,
  )
  // Return the edge of the scalloped shield inward around the gas path.
  mesh(
    grid(2, 216, (u, v) => {
      const r = 0.344 + 0.005 * Math.cos(36 * tau * v)
      return [...polar(11.79 + 0.01 * u, r + 0.001 - 0.013 * u, tau * v), u, v]
    }),
    folded,
  )
  for (const [x, r] of [
    [11.54, 0.343],
    [12.1, 0.348],
    [12.42, 0.352],
  ]) {
    mesh(
      turn([
        [x - 0.013, r + 0.002],
        [x - 0.01, r - 0.004],
        [x + 0.009, r - 0.004],
        [x + 0.01, r + 0.001],
      ]),
      folded,
    )
  }
  rod([11.377, axis, 0], [11.39, axis, 0], 0.345, recess, 0.345, 72)
  rod([11.388, axis, 0], [11.65, axis, 0], 0.096, hub, 0.078, 48)
  rod([11.646, axis, 0], [11.675, axis, 0], 0.078, hub, 0.061, 48)
  rod([11.674, axis, 0], [11.683, axis, 0], 0.046, recess, 0.042, 32)
  mesh(
    turn([
      [11.665, 0.072],
      [11.673, 0.07],
      [11.678, 0.058],
      [11.673, 0.055],
    ]),
    folded,
  )
  for (const r of [0.166, 0.249]) {
    mesh(
      turn([
        [11.671, r - 0.014],
        [11.626, r],
        [11.671, r + 0.014],
        [11.671, r + 0.01],
        [11.638, r],
        [11.671, r - 0.01],
        [11.671, r - 0.014],
      ]),
      channels,
    )
  }
  const vane = new T.BoxGeometry(0.033, 0.282, 0.013)
  const rib = new T.BoxGeometry(0.021, 0.096, 0.008)
  for (let i = 0; i < 10; i++) {
    const t = ((i + 0.5) * tau) / 10
    // Ten substantial vanes run all the way from boss to wall.
    mesh(vane, ribs, polar(11.648, 0.211, t)).rotation.x = t
    const a = t + tau / 20
    mesh(rib, ribs, polar(11.635, 0.207, a)).rotation.x = a
    rod(polar(11.63, 0.232, a), polar(11.655, 0.232, a), 0.006, folded, 0.005, 8)
  }
  assemble(root, parts, 1)
}

// The hull finishes slightly oval, but the power ring and the rolled
// inner edge are circular. Join to every vertex on the last skin section.
function shroud(root: T.Group) {
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const rim = metal('Tailpipe fairing return', '#88857f', 0.38, 0.8)
  const channel = metal('Shroud cooling channels', '#49464b', 0.58, 0.65)
  const steel = metal('Shroud lips and bridges', '#8f8b86', 0.38, 0.81)
  const drive = metal('Nozzle adjusting ring', '#625e56', 0.46, 0.75)
  const shadow = metal('Jet pipe outer jacket', '#292822', 0.78, 0.41)
  for (const s of [-1, 1]) {
    mesh(
      grid(
        3,
        60,
        (u, v) => {
          const [x, y, z] = hull(13.02, v, s)
          const t = Math.atan2(z, y - axis)
          return [...polar(x - 0.003 * u, T.MathUtils.lerp(Math.hypot(y - axis, z), 0.421, u), t), u, v]
        },
        s > 0,
      ),
      rim,
    )
  }
  mesh(
    turn([
      [13.017, 0.422],
      [13.013, 0.418],
      [12.956, 0.418],
      [12.956, 0.39],
      [12.99, 0.39],
      [12.99, 0.382],
      [12.58, 0.382],
      [12.58, 0.352],
    ]),
    channel,
  )
  for (const r of [0.417, 0.402, 0.391]) {
    mesh(
      turn([
        [12.955, r + 0.002],
        [13.006, r + 0.002],
        [13.009, r],
        [13.006, r - 0.002],
        [12.955, r - 0.002],
      ]),
      steel,
    )
  }
  const bridge = new T.BoxGeometry(0.019, 0.03, 0.004)
  for (let i = 0; i < 36; i++) {
    const t = (i * tau) / 36
    mesh(bridge, rim, polar(12.984, 0.405, t)).rotation.x = t
  }
  mesh(
    turn([
      [12.874, 0.384],
      [12.889, 0.381],
      [12.894, 0.378],
      [12.895, 0.374],
      [12.878, 0.373],
      [12.842, 0.378],
      [12.84, 0.384],
    ]),
    drive,
  )
  // Seal the annulus around the hinge against a view into the fuselage.
  mesh(
    turn([
      [12.58, 0.384],
      [12.577, 0.347],
      [12.591, 0.347],
      [12.591, 0.363],
      [12.585, 0.366],
    ]),
    shadow,
  )
  const lug = new T.BoxGeometry(0.065, 0.016, 0.025)
  for (let i = 0; i < 3; i++) {
    const t = ((i + 0.5) * tau) / 3
    mesh(lug, drive, polar(12.919, 0.383, t)).rotation.x = t
    rod(polar(12.947, 0.382, t), polar(12.957, 0.382, t), 0.008, steel, 0.007, 8)
  }
  assemble(root, parts, 1)
}

// Individual strips share a single developed sheet. Dull oxide follows
// the heat gradient, with narrow rubbed bands at the sliding edges.
function leafFinish() {
  const p = sheet(1, 2.16, 372, 1102)
  const heat = p.c.createLinearGradient(0, 0, 1, 0)
  for (const [x, color] of [
    [0, '#564f45'],
    [0.38, '#847b72'],
    [0.65, '#645f67'],
    [0.88, '#54555d'],
    [1, '#968c80'],
  ] as const) {
    heat.addColorStop(x, color)
  }
  p.c.fillStyle = heat
  p.c.fillRect(0, 0, 1, 2.16)
  p.metal.fillStyle = '#8171ba'
  p.metal.fillRect(0, 0, 1, 2.16)
  for (let i = 0; i < 18; i++) {
    const y = i * 0.12
    p.rect(p.random() > 0.5 ? '#bcaf8b16' : '#25293026', 0, y, 1, 0.12)
    for (const edge of [y + 0.007, y + 0.113]) {
      p.line('#baad974d', 0.01, edge, 1, edge, 0.004)
      p.metal.fillStyle = '#8148d3'
      p.metal.fillRect(0.04, edge - 0.002, 0.96, 0.004)
    }
    for (let k = 0; k < 34; k++) {
      const x = p.random(),
        z = y + p.random() * 0.12
      p.line(
        p.random() > 0.5 ? '#dcc2a628' : '#1f1c1e39',
        x,
        z,
        x + p.random() * 0.55,
        z,
        p.random() * 0.0025 + 0.0004,
      )
    }
    p.layer('exhaustSoot', () => p.stain(0.73, y + 0.06, 0.4, 0.056, '#21191466'))
  }
  const m = p.finish(0.15)
  m.name = 'Heat-stained nozzle leaves'
  return m
}

function petals(root: T.Group) {
  const moving = new T.Group()
  moving.name = 'R-11 variable nozzle'
  root.add(moving)
  const parts = new T.Group()
  const { mesh } = workshop(parts)
  const alloy = leafFinish()
  const inside = metal('Nozzle inner leaves', '#565147', 0.71, 0.47)
  const seals = metal('Overlapping nozzle seals', '#55535a', 0.52, 0.68)
  const edge = metal('Folded leaf edges', '#98918a', 0.43, 0.74)
  const shadow = metal('Leaf recesses', '#241f1b', 0.84, 0.29)
  const { start, end, cruise } = aperture
  const pitch = tau / 18
  for (let i = 0; i < 18; i++) {
    const surface = (u: number, fraction: number, lift: number): P =>
      polar(
        T.MathUtils.lerp(start, end, u),
        T.MathUtils.lerp(0.353, cruise, u) + lift,
        (i + fraction) * pitch,
      )
    // At the smaller end of the cone each leaf occupies a larger fraction
    // of the pitch, so the exposed strip of seal tapers toward the exit.
    const at = (u: number, fraction: number, lift: number) => surface(u, fraction * (0.92 + 0.16 * u), lift)
    // The thin inner sheets carry the gas path. Overlapping sliding
    // seals sit above them, spanning the gaps between neighbouring leaves.
    mesh(
      grid(8, 8, (u, v) => [...at(u, (v - 0.5) * 0.84, 0), u, v]),
      inside,
    )
    mesh(
      grid(8, 4, (u, v) => [...surface(u, 0.365 + 0.27 * v, 0.002), u, v]),
      seals,
    )
    // The outer skin folds over both margins and forms two hollow cells
    // at its free end. Recess each end plate to preserve the shadow line.
    const height = (f: number) => 0.016 + 0.002 * Math.cos((f * Math.PI) / 0.84)
    mesh(
      grid(
        8,
        8,
        (u, v) => {
          const f = (v - 0.5) * 0.84
          return [...at(u, f, height(f)), u, (i + 0.02 + 0.96 * v) / 18]
        },
        true,
      ),
      alloy,
    )
    for (const f of [-0.42, 0, 0.42]) {
      mesh(
        grid(8, 1, (u, v) => [...at(u, f, height(f) * v), u, v], f < 0),
        edge,
      )
      // Folded inner webs have a visible end thickness, even dead aft.
      mesh(
        grid(1, 1, (u, v) => [
          ...at(1, f * 0.972 + (v - 0.5) * 0.024, 0.001 + u * (height(f) - 0.002)),
          u,
          v,
        ]),
        edge,
      )
    }
    mesh(
      grid(1, 8, (u, v) => {
        const f = (v - 0.5) * 0.84
        return [...at(0.966, f, height(f) * u), u, v]
      }),
      shadow,
    )
    for (const top of [false, true]) {
      mesh(
        grid(
          1,
          8,
          (u, v) => {
            const f = (v - 0.5) * 0.84
            return [...at(1, f, top ? height(f) - 0.002 * u : 0.002 * u), u, v]
          },
          top,
        ),
        edge,
      )
    }
  }
  assemble(moving, parts, 1)
  variableNozzle(moving, aperture)
}

export function nozzle(parent: T.Group) {
  const root = new T.Group()
  root.name = 'R-11F2-300 exhaust'
  parent.add(root)
  jetPipe(root)
  shroud(root)
  petals(root)
}
