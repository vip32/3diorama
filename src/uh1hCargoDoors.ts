import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { assemble } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import {
  crewBack,
  doorPost,
  cabinWidth,
  aftWidth,
  slideBottom as bottom,
  slideTop as top,
  header,
  join,
  lintel,
  mix,
  opening,
  parkedYaw,
  sill,
  slideLength,
  sliderPoint,
  threshold,
} from './uh1hShape'
import { enamel, lacquer, sliderPaint } from './uh1hPaint'
import { guides, rearGuides } from './uh1hSkins'

const { PI, sin, cos } = Math
const depth = 0.028
export const openDoors = 'Cargo doors · parked aft'
type Surface = (x: number, y: number, outward?: number) => P

function hardware() {
  const edge = paint('#62614a', 0.59, 0.29)
  const liner = paint('#54574d', 0.69, 0.27)
  const rubber = paint('#242520', 0.83, 0.09)
  const steel = paint('#a9a798', 0.38, 0.7)
  const dim = paint('#494b3d', 0.51, 0.55)
  edge.name = 'Folded edges and window retainers'
  liner.name = 'Cabin door internal skin'
  rubber.name = 'Door weatherstrips'
  steel.name = 'Door latch and worn threshold'
  dim.name = 'Door guides and catches'
  return { edge, liner, rubber, steel, dim }
}
type Hardware = ReturnType<typeof hardware>

// The fixed pillar carries the two hinge lugs even when the narrow
// auxiliary panel has been unpinned, as seen on D Troop aircraft 224.
export function cabinFrame(parts: T.Group, s: number) {
  const { mesh, block, rod } = workshop(parts)
  const { edge, liner, rubber, steel, dim } = hardware()
  const at: Surface = (x, y, d = 0) => [x, y, s * (cabinWidth(x, y) + d)]
  const post = opening - crewBack
  const p = lacquer(post, header - sill, 1090, 1164 + s)
  for (const x of [0.012, 0.029, post - 0.014]) p.rivets(x, 0.014, x, header - sill - 0.014, 0.034, 0.0033)
  for (const y of [0.042, 0.883, 1.282]) p.joint(0.01, y, post - 0.012, y, 0.002)
  for (let i = 0; i < 34; i++) p.wear(post - 0.036 * p.random(), 0.45 + p.random() * 0.86, 0.53)
  const skin = enamel(p, 'Fixed pillar behind crew door')
  for (const d of [0, -0.064])
    mesh(
      grid(7, 38, (u, v) => [...at(crewBack + post * u, mix(sill, header, v), d), u, 1 - v], s < 0 !== d < 0),
      d === 0 ? skin : liner,
    )
  for (const x of [crewBack, opening]) {
    mesh(
      grid(4, 38, (u, v) => [...at(x, mix(sill, header, v), -0.064 * u), u, v], (x === crewBack) !== s < 0),
      edge,
    )
    mesh(
      grid(1, 38, (u, v) => [...at(x - 0.006 + u * 0.012, mix(sill, header, v), -0.002), u, v], s < 0),
      rubber,
    )
  }
  for (const y of [1.207, 1.918]) {
    const [x, h, z] = at(opening - 0.027, y, 0.006)
    block([x, h, z], [0.063, 0.039, 0.013], edge, 0.003)
    for (const j of [-1, 1]) {
      const yy = y + j * 0.01
      rod(at(opening - 0.042, yy, 0.01), at(opening - 0.042, yy, 0.017), 0.005, dim, 0.004, 6)
      rod(
        at(opening + 0.003, y + j * 0.014, 0.021),
        at(opening + 0.003, y + j * 0.032, 0.021),
        0.009,
        edge,
        0.009,
        10,
      )
      block(at(opening - 0.005, y + j * 0.023, 0.009), [0.023, 0.016, 0.026], edge, 0.002)
    }
  }
  // Extrude the sill and header along the flaring cabin. The channels
  // open towards the door, with the running faces below the outer lip.
  const span = join - opening
  function channel(sign: number) {
    const run = (a: number, b: number, c: number, d: number, material: T.Material) => {
      mesh(
        grid(
          56,
          1,
          (u, v) => [...at(opening + span * u, mix(a, c, v), mix(b, d, v)), u, v],
          s < 0 !== sign < 0,
        ),
        material,
      )
    }
    const y = sign < 0 ? threshold : lintel
    const back = y + sign * 0.013
    // Inner tread, wear faces, recessed bed and folded outer lip.
    const inset = y === threshold ? 1.032 : 0.99
    mesh(
      grid(
        56,
        1,
        (u, v) => {
          const x = opening + span * u
          return [x, y, s * mix(inset, cabinWidth(x, y) - 0.033, v), u, v]
        },
        s > 0 !== sign > 0,
      ),
      y === threshold ? steel : liner,
    )
    run(y, -0.033, back, -0.033, dim)
    run(back, -0.033, back, -0.009, rubber)
    run(back, -0.009, y, -0.009, steel)
    run(y, -0.009, y, 0, edge)
    run(y, 0, sign < 0 ? sill : header, 0, edge)
    run(y - sign * 0.004, -0.006, y, -0.006, rubber)
    for (let i = 0; i <= 26; i++) {
      const x = opening + 0.046 + ((span - 0.092) * i) / 26
      if (sign > 0) rod(at(x, y + 0.025), at(x, y + 0.025, 0.002), 0.0037, dim, 0.0033, 7)
      else rod(at(x, y - 0.002, -0.041), at(x, y + 0.001, -0.041), 0.0034, dim, 0.003, 7)
    }
  }
  channel(-1)
  channel(1)
  // Close the inboard faces of the header and the step below the tread.
  for (const [a, b, z] of [
    [sill - 0.024, threshold, 1.032],
    [lintel, header, 0.99],
  ])
    block([(opening + join) / 2, (a + b) / 2, z * s], [span, b - a, 0.008], liner, 0.002)
  for (const closed of [true, false]) {
    const [roller] = sliderPoint(s, closed, 0.042, top, -depth)
    const x = roller + (closed ? -1 : 1) * 0.02
    block(at(x, lintel + 0.006, -0.021), [0.018, 0.012, 0.023], dim, 0.001)
    rod(at(x, lintel + 0.013, -0.019), at(x, lintel + 0.013, 0.004), 0.005, steel, 0.004, 6)
  }
  // A continuous jamb backs the rear weatherstrip. The sockets for the
  // two aft guides are cut into the quarter shell just behind this face.
  const jamb = (u: number, v: number, d: number): P => {
    const y = mix(sill, header, v)
    return [join + u, y, s * (aftWidth(y) + d)]
  }
  const [upper, lower] = guides
  for (const [low, high, setback] of [
    [sill, lower - 0.011, 0],
    [lower - 0.011, lower + 0.011, 0.026],
    [lower + 0.011, upper - 0.011, 0],
    [upper - 0.011, upper + 0.011, 0.026],
    [upper + 0.011, header, 0],
  ]) {
    const t = (v: number) => (mix(low, high, v) - sill) / (header - sill)
    const n = Math.ceil((high - low) / 0.022)
    mesh(
      grid(4, n, (u, v) => [...jamb(0, t(v), mix(-setback, -0.143, u)), u, v], s > 0),
      edge,
    )
  }
  mesh(
    grid(1, 64, (u, v) => [...jamb(-0.009 + 0.012 * u, v, -0.002), u, v], s < 0),
    rubber,
  )
  // Retainer on the fixed skin, clear of the trailing edge when shut.
  block(jamb(0.021, 0.467, -0.002), [0.036, 0.054, 0.012], dim, 0.003)
  rod(jamb(0.021, 0.467, 0.003), jamb(0.021, 0.467, 0.01), 0.008, steel, 0.007, 10)
}

// Rounded corners use the very same samples for the skin, the folded
// aluminium reveal and the clear sheet. This avoids square glass poking
// past a rounded seal when photographed at a grazing angle.
type Aperture = [left: number, right: number]
function piercedSkin(
  parts: T.Group,
  surface: Surface,
  s: number,
  skin: T.Material,
  hood: T.Material,
  fittings: Hardware,
  width: number,
  panes: Aperture[],
  post = false,
) {
  const { mesh, rod } = workshop(parts)
  const { edge, liner, rubber, dim } = fittings
  const start = bottom,
    end = top
  const low = post ? 1.227 : 1.218,
    high = post ? 1.798 : 1.811,
    radius = post ? 0.034 : 0.079
  const uv = (x: number, y: number, d: number): [number, number, number, number, number] => [
    ...surface(x, y, d),
    x / width,
    (end - y) / (end - start),
  ]
  function rows(a: number, b: number, n: number) {
    return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
  }
  const corner = rows(0, PI / 2, 9)
  const levels = [
    ...corner.map((a) => low + radius * (1 - cos(a))),
    ...rows(low + radius, high - radius, 13).slice(1, -1),
    ...corner.map((a) => high - radius + radius * sin(a)),
  ]
  const arc = (y: number) => {
    const dy = Math.max(0, low + radius - y, y - high + radius)
    return radius - Math.sqrt(Math.max(0, radius * radius - dy * dy))
  }
  const right = panes.length
  // Follow the plan curve across the panels AND the transparent panes.
  const count = (w: number) => Math.ceil(w / 0.048)
  const lower = rows(start, low, 15),
    upper = rows(high, end, 6)
  const profile = [...lower.slice(0, -1), ...levels, ...upper.slice(1)]
  for (const d of [0, -depth]) {
    const material = d ? liner : skin
    const strip = (ys: number[], x0: (y: number) => number, x1: (y: number) => number) => {
      mesh(
        grid(
          count(x1(ys[0]) - x0(ys[0])),
          ys.length - 1,
          (u, v) => {
            const y = ys[Math.round((ys.length - 1) * v)]
            return uv(mix(x0(y), x1(y), u), y, d)
          },
          s < 0 !== d < 0,
        ),
        material,
      )
    }
    strip(
      lower,
      () => 0,
      () => width,
    )
    strip(
      upper,
      () => 0,
      () => width,
    )
    for (let i = 0; i <= right; i++)
      strip(
        levels,
        (y) => (i ? panes[i - 1][1] - arc(y) : 0),
        (y) => (i === right ? width : panes[i][0] + arc(y)),
      )
  }
  for (const x of [0, width])
    mesh(
      grid(
        1,
        profile.length - 1,
        (u, v) => uv(x, profile[Math.round(v * (profile.length - 1))], -u * depth),
        s < 0 !== (x === 0),
      ),
      rubber,
    )
  for (const y of [start, end])
    mesh(
      grid(count(width), 1, (u, v) => uv(width * u, y, -v * depth), s < 0 !== (y === start)),
      dim,
    )
  for (const [left, right] of panes) {
    mesh(
      grid(
        count(right - left),
        levels.length - 1,
        (u, v) => {
          const y = levels[Math.round((levels.length - 1) * v)],
            extra = arc(y)
          return uv(mix(left + extra, right - extra, u), y, -0.011)
        },
        s < 0,
      ),
      hood,
    )
    // An offset contour for each step in the glazing channel, with
    // extra samples on the upright lengths to follow transverse camber.
    const corners = [
      [right - radius, high - radius],
      [left + radius, high - radius],
      [left + radius, low + radius],
      [right - radius, low + radius],
    ]
    const path: number[][] = []
    for (let j = 0; j < 4; j++) {
      const [x, y] = corners[j],
        [a, b] = corners[(j + 1) % 4]
      for (const t of corner) path.push([x, y, (j * PI) / 2 + t])
      const n = Math.ceil(Math.hypot(x - a, y - b) / 0.024)
      for (let i = 1; i < n; i++) path.push([mix(x, a, i / n), mix(y, b, i / n), ((j + 1) * PI) / 2])
    }
    const point = (u: number, w: number, d: number) => {
      const [x, y, a] = path[Math.round(path.length * u) % path.length]
      return uv(x + (radius + w) * cos(a), y + (radius + w) * sin(a), d)
    }
    const rim = (a: number, b: number, c: number, d: number, m: T.Material, flip = false) => {
      mesh(
        grid(path.length, 1, (u, v) => point(u, mix(a, c, v), mix(b, d, v)), s > 0 !== flip),
        m,
      )
    }
    const w = post ? 0.019 : 0.031
    rim(0, -depth, 0, 0.001, dim)
    rim(0, 0.001, 0.005, 0.003, rubber)
    rim(0.005, 0.003, 0.008, 0.005, edge)
    rim(0.008, 0.005, w - 0.002, 0.004, skin)
    rim(w - 0.002, 0.004, w, 0, edge)
    rim(0, -depth, w, -depth - 0.002, edge, true)
    rim(w, -depth - 0.002, w, -depth, dim, true)
    // Flush heads around the removable frame. Spacing follows the
    // rounded perimeter rather than the bounding rectangle.
    let travel = 0
    const pos = (i: number, d: number): P => point(i / path.length, w * 0.59, d).slice(0, 3) as P
    for (let i = 0; i < path.length; i++) {
      const p = pos(i, 0.004),
        q = pos(i + 1, 0.004)
      travel += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
      if (travel >= 0.031) {
        rod(p, pos(i, 0.0057), 0.0035, edge, 0.0029, 6)
        travel -= 0.031
      }
    }
    if (!post) {
      const x = (left + right) / 2
      rod(surface(x, low - 0.014, -0.029), surface(x, low + 0.036, -0.049), 0.006, dim)
      rod(surface(x, low + 0.036, -0.049), surface(x - 0.073, low + 0.036, -0.049), 0.006, dim)
    }
  }
}

function hingedPost(parts: T.Group, s: number, hood: T.Material, hardware: Hardware) {
  const { mesh, rod, block } = workshop(parts)
  const { edge, dim, steel } = hardware
  const w = doorPost - opening - 0.006
  const skin = lacquer(w, top - bottom, 980, 274 + s)
  for (const x of [0.013, 0.044, w - 0.015]) skin.rivets(x, 0.014, x, top - bottom - 0.018, 0.033, 0.0032)
  for (const y of [0.062, 0.811, 1.173]) skin.joint(0.008, y, w - 0.008, y, 0.002)
  const at: Surface = (u, y, d = 0) => {
    const x = opening + 0.003 + u
    return [x, y, s * (cabinWidth(x, y) + 0.002 + d)]
  }
  piercedSkin(
    parts,
    at,
    s,
    enamel(skin, 'Hinged forward cabin panel'),
    hood,
    hardware,
    w,
    [[0.068, w - 0.061]],
    true,
  )
  // The catch on the post meets the leading stile edge to edge. Back
  // the joint on both faces so it stays sealed at a grazing angle.
  for (const d of [-0.004, -depth + 0.002])
    mesh(
      grid(
        1,
        48,
        (u, v) => [...at(w - 0.005 + 0.016 * u, mix(threshold, lintel, v), d), u, v],
        s < 0 !== d < -0.01,
      ),
      hardware.rubber,
    )
  for (const y of [1.207, 1.918]) {
    block(at(0.028, y, 0.007), [0.068, 0.038, 0.013], edge, 0.003)
    rod(at(0, y - 0.017, 0.018), at(0, y + 0.017, 0.018), 0.01, edge, 0.01, 10)
    rod(at(0, y - 0.035, 0.018), at(0, y + 0.036, 0.018), 0.004, steel, 0.004, 8)
    for (const dy of [-0.01, 0.01])
      rod(at(0.046, y + dy, 0.012), at(0.046, y + dy, 0.017), 0.005, dim, 0.004, 6)
  }
  rod(at(w - 0.05, 1.14, -0.024), at(w - 0.05, 1.14, -0.062), 0.016, dim)
  rod(at(w - 0.05, 1.14, -0.062), at(w - 0.05, 1.029, -0.062), 0.012, edge)
}

function slider(
  parts: T.Group,
  s: number,
  closed: boolean,
  skin: T.Material,
  hood: T.Material,
  fittings: Hardware,
) {
  const { mesh, rod, block, tube } = workshop(parts)
  const { edge, dim, steel, rubber } = fittings
  const at: Surface = (x, y, d = 0) => sliderPoint(s, closed, x, y, d)
  // Port dimensions from TM Fig. 6-8, the reverse arrangement from
  // Forringer's starboard view of 237 and US Army walkaround photographs.
  const panes: Aperture[] =
    s > 0
      ? [
          [0.221, 0.917],
          [1.075, 1.68],
        ]
      : [
          [0.183, 0.785],
          [0.939, 1.637],
        ]
  piercedSkin(parts, at, s, skin, hood, fittings, slideLength, panes)
  // Formed lower doubler wraps the bottom edge. The upper screws
  // are flush, the lower line uses large dished washers.
  for (const [a, b, d] of [
    [bottom, bottom + 0.043, 0.002],
    [top - 0.021, top, 0.0015],
  ]) {
    mesh(
      grid(44, 2, (u, v) => [...at(u * slideLength, mix(a, b, v), d), u, 1 - v], s < 0),
      edge,
    )
    for (const y of [a, b])
      mesh(
        grid(44, 1, (u, v) => [...at(u * slideLength, y, v * d), u, v], s < 0 !== (y === a)),
        dim,
      )
  }
  for (let i = 0; i < 21; i++) {
    const x = 0.047 + (i * (slideLength - 0.094)) / 20
    const bolt = (d: number) => at(x, bottom + 0.026, d)
    rod(bolt(0.001), bolt(0.004), 0.009, dim, 0.007, 10)
    rod(bolt(0.004), bolt(0.005), 0.005, edge, 0.004, 6)
  }
  // TM 55-1520-210-20 fig. 4-4. Two-screw oval escutcheon,
  // spring-loaded hook and turned-back handle, with a vertical lever inside.
  const x = 0.062,
    y = 1.264
  const flange = mesh(new T.CylinderGeometry(0.021, 0.022, 0.009, 24), dim, at(x, y, 0.004))
  flange.geometry.scale(1.69, 1, 1)
  flange.rotation.x = PI / 2
  flange.rotation.y = closed ? 0 : s * parkedYaw
  for (const dx of [-0.024, 0.024]) rod(at(x + dx, y, 0.008), at(x + dx, y, 0.012), 0.004, steel, 0.004, 8)
  rod(at(x, y, -0.066), at(x, y, 0.041), 0.012, steel, 0.011, 14)
  const lever = paint('#bfbfaf', 0.35, 0.67)
  lever.name = 'Cargo door exterior latch'
  tube(
    [
      at(x, y, 0.024),
      at(x, y, 0.043),
      at(x + 0.009, y, 0.052),
      at(x + 0.036, y + 0.002, 0.053),
      at(x + 0.119, y + 0.009, 0.053),
      at(x + 0.129, y + 0.01, 0.046),
      at(x + 0.13, y + 0.01, 0.03),
    ],
    0.009,
    lever,
  )
  rod(at(x, y, -0.065), at(x, y + 0.126, -0.065), 0.011, edge)
  rod(at(-0.011, y, -0.014), at(x, y, -0.014), 0.008, dim)
  const tab = block(at(0.021, 1.378, 0.003), [0.043, 0.038, 0.008], edge, 0.002)
  tab.rotation.y = closed ? 0 : s * parkedYaw
  rod(at(0.028, 1.378, 0.004), at(0.028, 1.378, 0.01), 0.006, dim, 0.005, 6)
  rod(at(0.562, 1.943, 0.001), at(0.562, 1.943, 0.004), 0.015, rubber, 0.014, 16)
  for (const h of [bottom, top]) {
    const [x, , z] = at(0.042, h, -depth)
    const dir = h === top ? 1 : -1
    const seat = cabinWidth(x, h + dir * 0.008) - 0.021
    const dz = Math.abs(z) - seat
    block([x, h - 0.009 * dir, s * (seat + dz / 2)], [0.038, 0.015, Math.abs(dz) + 0.013], dim, 0.003)
    rod([x, h - 0.009 * dir, s * seat], [x, h + 0.009 * dir, s * seat], 0.005, steel)
    rod([x, h + 0.003 * dir, s * seat], [x, h + 0.011 * dir, s * seat], 0.009, dim)
  }
  rearGuides(parts, s, closed, rubber)
}

// Include just one complete set of clear panes in the optical pass,
// for both the standalone Huey and the aircraft under the Chinook.
type Doors = {
  hood: T.Mesh
  fixed: T.BufferGeometry
  open: T.BufferGeometry
  closed?: T.BufferGeometry
  skins: T.Material[]
}
const doors = new WeakMap<T.Group, Doors>()
function panels(group: T.Group, hood: T.Mesh, fixed: T.BufferGeometry, skins: T.Material[], closed: boolean) {
  const parts = new T.Group()
  const fittings = hardware()
  for (const s of [-1, 1]) {
    slider(parts, s, closed, skins[s > 0 ? 1 : 0], hood.material as T.Material, fittings)
    if (closed) hingedPost(parts, s, hood.material as T.Material, fittings)
  }
  assemble(group, parts, 1)
  const glass = group.children.find((c) => c instanceof T.Mesh && c.material === hood.material) as T.Mesh
  group.remove(glass)
  return mergeGeometries([fixed, glass.geometry])
}
export function openSliders(root: T.Group, material: T.Material, identified: boolean) {
  const hood = root.getObjectByName(material.name) as T.Mesh
  const fixed = hood.geometry
  const group = new T.Group()
  group.name = openDoors
  const skins = [-1, 1].map((s) => sliderPaint(s, identified))
  const open = panels(group, hood, fixed, skins, false)
  hood.geometry = open
  root.add(group)
  if (identified) doors.set(root, { hood, fixed, open, skins })
}
export function closedSliders(group: T.Group, root: T.Group) {
  const entry = doors.get(root)!
  entry.closed = panels(group, entry.hood, entry.fixed, entry.skins, true)
}
export function cabinGlazing(root: T.Group, closed: boolean) {
  const entry = doors.get(root)!
  const geometry = closed ? entry.closed! : entry.open
  if (entry.hood.geometry !== geometry) {
    entry.hood.geometry.dispose()
    entry.hood.geometry = geometry
  }
}
