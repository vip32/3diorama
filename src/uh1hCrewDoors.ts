import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { crewBack, doorWidth, header, mix, noseStation, noseWidth, roofStation, sill } from './uh1hShape'
import { drab, enamel, lacquer } from './uh1hPaint'

// TM 55-1520-210-10, fig 6-8, and IMA's detached port door ONSV8034,
// photographs 01 and 19. The divider sits 46% of the way along the skin.
// The narrow upper pane stays in place as the slider descends.
const aft = crewBack - 0.001,
  waist = 1.232,
  lap = 1.176,
  depth = 0.032,
  w = aft - noseStation,
  h = header - sill
const latch = 1.78,
  handleY = 1.085
const hinges = [0.773, 1.155]
const screws = [
  [1.375, 1.908],
  [1.384, 1.953],
  [1.415, 1.989],
  [1.455, 2.001],
  [1.505, 2.001],
  [1.555, 2.001],
  [1.605, 2.001],
  [1.655, 2.001],
  [1.705, 2.001],
  [1.749, 1.99],
  [1.777, 1.954],
  [1.784, 1.908],
]
const x = (station: number) => station - noseStation
const y = (height: number) => header - height

function finish(s: number, identified: boolean, inside: boolean) {
  const p = lacquer(w, h, inside ? 740 : 1120, (inside ? 534 : 865) + s, inside ? '#7a8077' : drab)
  const row = (a: number, b: number, c: number, d: number, pitch = 0.025) =>
    p.rivets(x(a), y(b), x(c), y(d), pitch, 0.0035)
  row(1.359, 0.77, 1.359, 1.16, 0.046)
  row(0.979, 0.805, 0.979, 1.126, 0.047)
  row(1.839, 0.814, 1.839, 1.121, 0.047)
  row(0.979, 0.74, 1.838, 0.74, 0.027)
  if (inside) {
    // Inside face of the frame, access covers and arm of the latch.
    const trim = '#ba8b33'
    p.c.lineJoin = 'round'
    p.c.strokeStyle = trim
    p.c.lineWidth = 0.018
    p.c.beginPath()
    p.c.moveTo(0.021, h - 0.021)
    p.c.lineTo(0.021, y(1.211))
    p.c.lineTo(x(roofStation) + 0.028, 0.038)
    p.c.lineTo(w - 0.025, 0.038)
    p.c.lineTo(w - 0.025, h - 0.021)
    p.c.closePath()
    p.c.stroke()
    p.text('EMERGENCY', x(1.276), y(0.893), 0.023, '#d4ae63', 0.86, s > 0)
    p.text('RELEASE – PULL', x(1.276), y(0.86), 0.023, '#d4ae63', 0.86, s > 0)
    row(1.38, 0.917, 1.815, 0.917, 0.039)
    row(0.98, 1.17, 1.847, 1.17)
    return enamel(p, 'Crew door inner panel')
  }
  const seam = '#23251ee6'
  p.line(seam, 0.003, y(waist), 0.003, h, 0.006)
  p.line(seam, x(roofStation), 0.003, w, 0.003, 0.006)
  p.line(seam, w - 0.003, 0, w - 0.003, h, 0.006)
  p.line(seam, 0, h - 0.003, w, h - 0.003, 0.006)
  // Two rows pick out the jog in the waist under the descending pane.
  p.joint(0.011, y(1.17), x(1.357), y(1.17), 0.002)
  p.joint(x(1.357), y(1.151), w - 0.003, y(1.151), 0.002)
  row(1.065, 1.195, 1.335, 1.195)
  row(1.019, 1.251, 1.318, 1.888)
  for (const [a, b] of screws) p.disk('#27271f', x(a), y(b), 0.0058)
  for (const b of [1.181, 1.207]) row(1.787, b, 1.84, b)
  // The aft bottom corner has a small riveted doubler.
  p.line('#2b3026', w - 0.094, h - 0.073, w, h - 0.073, 0.0016)
  p.line('#2b3026', w - 0.094, h - 0.073, w - 0.094, h, 0.0016)
  row(1.775, 0.786, 1.831, 0.786)
  if (identified) {
    p.text('U.S. ARMY', x(1.343), y(0.973), 0.019, '#22251e', 0.85, s < 0)
    p.text('UH-1H   68-16237', x(1.343), y(0.944), 0.018, '#22251e', 0.85, s < 0)
  }
  p.text('TURN', x(latch), y(1.04), 0.016, '#22251e', 0.87, s < 0)
  for (let i = 0; i < 76; i++) {
    p.wear(p.random() * w, h - p.random() ** 3 * 0.045, 0.4)
    p.wear(x(latch) + 0.12 * (p.random() - 0.45), y(handleY) + 0.042 * (p.random() - 0.5), 0.26)
  }
  return enamel(p, 'Crew door skin')
}

function lights() {
  const front = new T.Path()
  front.moveTo(1.081, 1.212)
  front.lineTo(1.328, 1.212)
  front.quadraticCurveTo(1.34, 1.212, 1.34, 1.225)
  front.lineTo(1.34, 1.819)
  front.quadraticCurveTo(1.336, 1.855, 1.309, 1.831)
  front.lineTo(1.046, 1.27)
  front.quadraticCurveTo(1.026, 1.212, 1.081, 1.212)
  const top = new T.Path()
  top.moveTo(1.388, 1.905)
  top.lineTo(1.77, 1.905)
  top.bezierCurveTo(1.77, 1.959, 1.737, 1.986, 1.703, 1.986)
  top.lineTo(1.455, 1.986)
  top.bezierCurveTo(1.412, 1.986, 1.388, 1.949, 1.388, 1.905)
  const slider = new T.Path()
  slider.moveTo(1.379, 1.188)
  slider.lineTo(1.775, 1.188)
  slider.lineTo(1.775, 1.881)
  slider.lineTo(1.379, 1.881)
  return [front, top, slider].map((path) => {
    const points = path.getPoints(8)
    if (points[0].equals(points.at(-1)!)) points.pop()
    return points
  })
}

// Inside and outside skins meet in a return at every aperture. The fixed
// panes seat near the surface and the slider runs further in, in its channels.
export function crewDoor(parts: T.Group, hood: T.Material, s: number, identified: boolean) {
  const { mesh, rod, block } = workshop(parts)
  const side = (a: number, b: number, d = 0): P => [a, b, s * (doorWidth(b) + d)]
  // The straight glass and guides extend a few centimetres below the
  // point where the outer skin starts to bow out around the controls.
  const pane = (a: number, b: number, d: number): P => [
    a,
    b,
    s * (mix(doorWidth(waist), doorWidth(header), (b - waist) / (header - waist)) + d),
  ]
  const seal = paint('#282823', 0.8, 0.03)
  const frame = paint(drab, 0.62, 0.31)
  const trim = paint('#848777', 0.58, 0.34)
  const metal = paint('#a8a696', 0.41, 0.72)
  const strap = paint('#604d3b', 0.82, 0.04)
  frame.name = 'Crew door pressed returns and hinges'
  trim.name = 'Crew door window channels and cover plates'
  seal.name = 'Crew door weatherstrips'
  metal.name = 'Crew door latches and hinge pins'
  strap.name = 'Crew door pull strap'
  const openings = lights()
  const upper = [
    new T.Vector2(noseStation, lap),
    new T.Vector2(aft, lap),
    new T.Vector2(aft, waist),
    new T.Vector2(aft, header),
    new T.Vector2(roofStation, header),
    new T.Vector2(noseStation, waist),
  ]
  function flat(points: T.Vector2[], d: number, m: T.Material, cutouts: T.Vector2[][] = [], inside = false) {
    const shape = new T.Shape(points)
    shape.holes = cutouts.map((loop) => new T.Path(loop))
    const g = new T.ShapeGeometry(shape)
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const a = position.getX(i),
        b = position.getY(i)
      position.setXYZ(i, ...(m === hood ? pane : side)(a, b, d))
      uv.setXY(i, x(a) / w, y(b) / h)
    }
    const reverse = inside ? s > 0 : s < 0
    if (reverse) g.index!.array.reverse()
    g.computeVertexNormals()
    mesh(g, m)
  }
  for (const inside of [false, true]) {
    const d = inside ? -depth : 0
    const m = finish(s, identified, inside)
    flat(upper, d, m, openings, inside)
    mesh(
      grid(
        8,
        22,
        (u, v) => {
          const b = mix(sill, lap, v)
          return [...side(mix(noseStation, aft, u), b, d), u, y(b) / h]
        },
        inside ? s > 0 : s < 0,
      ),
      m,
    )
  }
  function edge(a: number, b: number, c: number, e: number, n = 1) {
    mesh(
      grid(n, 1, (u, v) => [...side(mix(a, c, u), mix(b, e, u), -depth * v), u, v], s > 0),
      seal,
    )
  }
  edge(noseStation, sill, aft, sill)
  edge(aft, sill, aft, lap, 22)
  edge(noseStation, lap, noseStation, sill, 22)
  for (let i = 1; i < upper.length; i++) {
    const a = upper[i],
      b = upper[(i + 1) % upper.length]
    edge(a.x, a.y, b.x, b.y)
  }
  for (const [i, loop] of openings.entries()) {
    const d = i === 2 ? -0.016 : -0.007
    flat(loop, d, hood)
    const rim = loop.map((p, j) => {
      const before = loop[(j + loop.length - 1) % loop.length]
      const after = loop[(j + 1) % loop.length]
      const normal = (u: T.Vector2, v: T.Vector2) => new T.Vector2(v.y - u.y, u.x - v.x).normalize()
      const a = normal(before, p),
        b = normal(p, after)
      return p.clone().addScaledVector(a.clone().add(b), (i === 2 ? 0.005 : 0.007) / (1 + a.dot(b)))
    })
    const band = (outer: T.Vector2[], a: number, inner: T.Vector2[], b: number, m: T.Material) => {
      mesh(
        grid(
          loop.length,
          1,
          (u, v) => {
            const j = Math.round(u * loop.length) % loop.length
            const p = v === 0 ? outer[j] : inner[j]
            const level = v === 0 ? a : b
            return [...(level === d ? pane : side)(p.x, p.y, level), u, v]
          },
          s < 0,
        ),
        m,
      )
    }
    band(rim, 0, loop, 0.003, i === 1 ? metal : frame)
    band(loop, 0.003, loop, d, seal)
    band(loop, d, loop, -depth, trim)
  }
  block(side(1.579, 1.893, 0.004), [0.398, 0.017, 0.01], metal, 0.003)
  for (const [a, b] of screws) rod(side(a, b, -0.002), side(a, b, 0.002), 0.0056, trim, 0.0037, 8)
  block(side(1.577, 1.176, 0.002), [0.423, 0.019, 0.009], frame, 0.002)
  // The exposed front run has a narrow fastened cover and a rolled
  // edge where it meets the sliding sheet.
  const tilt = Math.atan2(doorWidth(header) - doorWidth(waist), header - waist)
  block(pane(1.361, 1.541, 0.001), [0.026, 0.706, 0.005], frame, 0.002).rotation.x = s * tilt
  rod(pane(1.374, 1.185, 0.002), pane(1.374, 1.894, 0.002), 0.003, frame, 0.003, 8)
  for (let i = 0; i <= 25; i++) {
    const b = mix(1.2, 1.882, i / 25)
    rod(pane(1.355, b, 0.003), pane(1.355, b, 0.005), 0.0036, trim, 0.0028, 6)
  }
  for (const a of [1.369, 1.782]) rod(pane(a, 1.183, -depth), pane(a, 1.895, -depth), 0.007, trim, 0.007, 8)

  // At Barbers Point the hinges show two tapered webs and a common pin.
  // Their bolt footprints match the two bare pads on the detached skin.
  for (const b of hinges) {
    for (const sign of [-1, 1]) {
      const leaf = (u: number, v: number, d: number): P => {
        const a = noseStation + sign * (0.008 + u * (sign < 0 ? 0.065 : 0.097))
        const height = b + (v - 0.5) * mix(0.038, 0.017, u)
        const z = sign < 0 ? noseWidth(a, height) : doorWidth(height)
        return [a, height, s * (z + d)]
      }
      mesh(
        grid(4, 2, (u, v) => [...leaf(u, v, 0.005), u, v], s !== sign),
        frame,
      )
      for (const v of [0, 1]) {
        const reverse = v ? s === sign : s !== sign
        mesh(
          grid(4, 1, (u, t) => [...leaf(u, v, mix(-0.005, 0.005, t)), u, t], reverse),
          frame,
        )
        mesh(
          grid(2, 1, (t, q) => [...leaf(v, t, mix(-0.005, 0.005, q)), t, q], !reverse),
          frame,
        )
        mesh(
          grid(
            4,
            1,
            (u, t) => [...leaf(u, 0.43 + v * 0.14, mix(0.004, mix(0.024, 0.006, u), t)), u, t],
            reverse,
          ),
          frame,
        )
      }
      mesh(
        grid(4, 1, (u, v) => [...leaf(u, 0.43 + v * 0.14, mix(0.024, 0.006, u)), u, v], s !== sign),
        frame,
      )
      for (const [u, v] of [
        [0.1, 0.24],
        [0.1, 0.76],
        [0.88, 0.5],
      ])
        rod(leaf(u, v, 0.004), leaf(u, v, 0.007), 0.0048, metal, 0.004, 6)
    }
    const pin = (dy: number): P => [noseStation, b + dy, s * (doorWidth(b) + 0.015)]
    rod(pin(-0.025), pin(0.025), 0.005, metal, 0.005, 10)
    for (const a of [-0.014, 0, 0.014]) rod(pin(a - 0.0065), pin(a + 0.0065), 0.012, frame, 0.012, 12)
    rod(pin(0.023), pin(0.026), 0.007, metal, 0.006, 8)
  }
  // Exterior escutcheon and short, aft-pointing lever.
  rod(side(latch, handleY, -0.004), side(latch, handleY, 0.008), 0.017, trim, 0.014).scale.x = 2.26
  for (const a of [-0.024, 0.024])
    rod(side(latch + a, handleY, 0.006), side(latch + a, handleY, 0.01), 0.004, metal, 0.0035, 8)
  rod(side(latch, handleY), side(latch, handleY, 0.041), 0.012, metal, 0.01)
  rod(side(latch - 0.009, handleY, 0.038), side(latch + 0.09, handleY, 0.044), 0.011, metal, 0.006, 12)

  // Interior inspection covers, latch lever, slider crank and pull strap.
  for (const [a, b, r, t] of [
    [1.292, 1.088, 0.138, 0.127],
    [1.505, 1.083, 0.112, 0.142],
    [1.765, 1.086, 0.15, 0.15],
  ]) {
    block(side(a, b, -depth), [r, t, 0.014], trim, 0.006).rotation.x = -s * 0.082
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const k = a + i * (r / 2 - 0.014),
          q = b + j * (t / 2 - 0.015)
        rod(side(k, q, -0.034), side(k, q, -0.043), 0.0048, seal, 0.004, 8)
      }
  }
  rod(side(1.808, 1.081, -depth), side(1.808, 1.081, -0.076), 0.013, metal, 0.009)
  rod(side(1.808, 1.081, -0.074), side(1.744, 1.153, -0.075), 0.01, metal, 0.007)
  block(side(1.404, 1.207, -depth), [0.049, 0.046, 0.013], trim, 0.004).rotation.z = Math.PI / 4
  rod(side(1.405, 1.205, -0.035), side(1.405, 1.205, -0.044), 0.009, metal, 0.008, 8)
  for (const b of [1.611, 1.784]) rod(side(1.362, b, -0.03), side(1.362, b, -0.044), 0.007, metal, 0.006, 8)
  mesh(
    grid(
      14,
      1,
      (u, v) => [
        ...side(1.362 + (v - 0.5) * 0.022, mix(1.611, 1.784, u), -0.037 - 0.037 * Math.sin(Math.PI * u) ** 2),
        u,
        v,
      ],
      s < 0,
    ),
    strap,
  )
}
