import * as T from 'three'
import { foil, wing } from './f5aShape'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { sheet } from './paint'

const { PI, cos, sin } = Math
const tau = 2 * PI
const sides = [1, -1]

// Rounded fuel tanks on the wingtips and two very different silhouettes
// under each wing. Profiles and pylons are estimates from the Biên Hòa photo.
const tip = [
  [0, 0.001],
  [0.053, 0.052],
  [0.277, 0.112],
  [0.81, 0.181],
  [1.505, 0.195],
  [2.458, 0.185],
  [2.946, 0.137],
  [3.347, 0.063],
  [3.46, 0],
]
const canister = [
  [0, 0.128],
  [0.03, 0.151],
  [0.115, 0.17],
  [0.36, 0.187],
  [0.924, 0.192],
  [1.915, 0.192],
  [2.49, 0.182],
  [2.91, 0.158],
  [3.069, 0.138],
  [3.09, 0.124],
]
const bomb = [
  [0, 0.027],
  [0.083, 0.076],
  [0.316, 0.121],
  [0.7, 0.135],
  [1.438, 0.135],
  [1.595, 0.117],
  [1.66, 0.102],
  [2.04, 0.101],
  [2.083, 0.098],
]

function tipPaint() {
  const p = sheet(3.46, 1.22, 352, 522)
  p.rect('#525836', 0, 0, 3.46, 1.22)
  p.path('#37422e', 'M1.3 0 C.8 .19 1.8 .3 1.12 .61 S1.005 .92 1.858 1.22 H3.7 V0Z')
  p.path(
    '#ac8153',
    'M1.05 0 Q1.29 .15 1.52 .36 T1.6 .83 L2.41 1.22 H2.93 C2.1 .92 2.602 .58 2.255 .51 S1.627 .072 1.55 0Z',
  )
  p.path('#c8c8b9', 'M0 .295 Q.51 .345 1.72 .305 T3.48 .346 V.913 Q2.45 .89 1.75 .917 T0 .949Z')
  p.rect('#1b1f21', 0, 0, 0.131, 1.22)
  for (const x of [0.13, 0.683, 1.06, 2.117, 2.561, 3.008]) p.joint(x, 0, x, 1.22, 0.004)
  for (const y of [0.137, 0.466, 0.754, 1.083]) p.rivets(0.23, y, 3.22, y, 0.043, 0.0029)
  p.panel(1.625, 0.087, 0.221, 0.113)
  return p.finish(0.32)
}
function aluminium() {
  const p = sheet(3.09, 1.206, 396, 1762)
  const { rect, metal, joint } = p
  rect('#bec1bd', 0, 0, 3.09, 1.206)
  metal.fillStyle = '#8279d4'
  metal.fillRect(0, 0, 3.09, 1.206)
  // Contrasting spun ends, rolled seams and broad bands of dulled alloy.
  for (const x of [0.052, 0.47, 0.8, 1.11, 1.739, 2.016, 2.63, 2.96]) {
    rect('#6569623e', x, 0, 0.036, 1.206)
    rect('#e3e3da99', x + 0.028, 0, 0.012, 1.206)
    joint(x, 0, x, 1.206, 0.0034)
  }
  for (let n = 0; n < 450; n++) {
    const x = p.random() * 3.09
    rect(p.random() > 0.5 ? '#ffffff17' : '#1c1a1814', x, 0, 0.001 + p.random() * 0.008, 1.206)
  }
  // USAF 342-C-KE-48560. Pale joint, identification plate and a narrow
  // red placard with blocks of faded print on the side of the canister.
  rect('#e8e8d5cc', 0.79, 0, 0.041, 1.206)
  for (const s of sides) {
    const v = s > 0 ? 0.285 : 0.921
    joint(0, v, 0.794, v, 0.005)
    p.c.save()
    p.c.translate(0, v)
    p.c.scale(1, s)
    p.path('#9e402b', 'M.848 0L.878 -.012 V-.006H.934V.006H.878V.012Z')
    p.text('FWD', 0.983, 0.012, 0.033, '#9b3824', 0.83, s < 0)
    rect('#383c36', 0.885, -0.176, 0.079, 0.077)
    for (let i = 0; i < 5; i++) rect('#d0cfc3', 0.887, -0.17 + i * 0.014, 0.075, 0.005)
    rect('#9e3222', 1.22, 0.013, 0.162, 0.237)
    for (let i = 0; i < 24; i++) {
      if (i === 6 || i === 15) continue
      rect('#f1d8b8', 1.23, 0.023 + 0.009 * i, 0.064 + 0.076 * p.random(), 0.003)
    }
    p.c.restore()
  }
  return p.finish(0.31)
}
function pylonPaint() {
  const p = sheet(1.75, 0.36, 478, 1968)
  p.rect('#c9c7b9', 0, 0, 1.75, 0.36)
  p.rect('#989582', 0, 0, 1.75, 0.063)
  p.joint(0, 0.068, 1.75, 0.068)
  p.joint(0, 0.323, 1.75, 0.323)
  for (const x of [0.44, 1.28]) {
    p.panel(x, 0.093, 0.379, 0.196, 0.031)
    for (const a of [0.033, 0.344])
      for (const b of [0.029, 0.167]) {
        p.disk('#5b574c', x + a, 0.093 + b, 0.009)
        p.disk('#b3b0a1', x + a, 0.093 + b, 0.004)
      }
    p.stain(x + 0.23, 0.249, 0.206, 0.103, '#59453140')
  }
  for (let i = 0; i < 5; i++) p.rect('#4b4c42', 0.986, 0.182 + i * 0.014, 0.158 - 0.018 * i, 0.006)
  p.rivets(0.19, 0.309, 0.517, 0.077, 0.032, 0.004)
  for (let i = 0; i < 49; i++) p.wear(0.046 + 0.3 * p.random(), 0.28 + 0.058 * p.random(), 0.54)
  return p.finish(0.43)
}
function drab() {
  const p = sheet(2.083, 0.847, 330, 522)
  p.rect('#545434', 0, 0, 2.083, 0.847)
  p.rect('#ddad33', 0.114, 0, 0.071, 0.847)
  p.rect('#45462f', 1.623, 0, 0.46, 0.847)
  for (const x of [0.239, 1.435, 1.625]) p.joint(x, 0, x, 0.846)
  for (const v of [0.196, 0.639])
    for (let i = 0; i < 4; i++) p.rect('#bd9f53', 0.396, v + 0.012 * i, 0.226 - 0.029 * i, 0.006)
  return p.finish(0.52)
}

export function externalStores(root: T.Group) {
  const parts = new T.Group()
  const { mesh, rod, block } = workshop(parts)
  const steel = paint('#82837b', 0.46, 0.63),
    alloy = paint('#b1b5b1', 0.39, 0.7),
    ivory = paint('#c5c6b8'),
    olive = paint('#46492e')
  const tipSkin = tipPaint(),
    silver = aluminium(),
    green = drab(),
    pylon = pylonPaint()
  pylon.name = 'Wing pylons'
  function body(parent: T.Group, rows: number[][], x: number, y: number, z: number, mat: T.Material) {
    const len = rows.at(-1)![0]
    return workshop(parent).mesh(
      grid(
        66,
        48,
        (u, v) => {
          const d = len * (1 - cos(u * PI)) * 0.5
          const [r] = section(rows, d)
          return [x + d, y + r * cos(v * tau), z + r * sin(v * tau), d / len, v]
        },
        true,
      ),
      mat,
    )
  }
  for (const s of sides) {
    const tz = s * 3.74
    body(root, tip, 7.69, -0.154, tz, tipSkin).name = 'Wingtip fuel tank'
    rod([8.966, 0.018, tz], [8.966, 0.046, tz], 0.053, steel, 0.053, 24)
    for (const outer of [true, false]) {
      const z = s * (outer ? 2.908 : 2.159)
      const x = outer ? 7.617 : 7.88
      const y = outer ? -0.692 : -0.629
      const front = outer ? 8.636 : 8.247
      const rail = y + (outer ? 0.193 : 0.136)
      // Set the rounded shoulder behind the local swept edge and into
      // the lower skin. Keep the rack station and the sway braces fixed.
      const shoulder = section(wing, Math.abs(z))[0] + 0.087
      function top(t: number, span: number) {
        const [le, te] = section(wing, Math.abs(span))
        const x = shoulder + (9.952 - shoulder) * t
        const phase = Math.acos(1 - (2 * (x - le)) / (te - le)) / PI
        return foil(wing, Math.abs(span), phase, -1)[1] + 0.008
      }
      const width = (a: number) => 0.066 * sin(a) * (1 + 0.36 * cos(a))
      mesh(
        grid(
          24,
          4,
          (u, v) => {
            const t = (1 - cos(u * PI)) / 2
            const span = z + width(u * PI) * (2 * v - 1)
            return [shoulder + (9.952 - shoulder) * t, top(t, span), span, t, 0]
          },
          true,
        ),
        pylon,
      )
      mesh(
        grid(23, 48, (u, v) => {
          const a = tau * v
          const t = (1 - cos(a)) / 2
          const leading = front - 0.558 * u + 0.132 * u * u + (shoulder - front) * (1 - u) ** 3
          const trailing = 9.952 - 0.267 * u
          const span = z + width(a)
          const y = top(t, span)
          return [leading + (trailing - leading) * t, y + u * (rail + 0.019 - y), span, t, u]
        }),
        pylon,
      )
      block([(front - 0.426 + 9.685) * 0.5, rail + 0.019, z], [10.113 - front, 0.054, 0.123], ivory, 0.012)
      for (const at of [8.641, 9.341]) {
        block([at, rail + 0.016, z], [0.089, 0.065, 0.201], steel, 0.009)
        for (const f of sides) {
          rod([at, rail + 0.035, z + f * 0.06], [at, rail - 0.042, z + f * 0.094], 0.013, steel)
        }
      }
      // The tip tanks, wing pylons and braces stay fitted on the return flight.
      const store = new T.Group()
      store.name = outer ? 'Napalm canister' : 'Olive-drab bomb'
      root.add(store)
      const fittings = new T.Group()
      const detail = workshop(fittings)
      if (outer) {
        body(store, canister, x, y, z, silver)
        for (const [a, d] of [
          [x, -1],
          [x + 3.09, 1],
        ]) {
          detail.rod([a - 0.005 * d, y, z], [a + 0.006 * d, y, z], 0.128, alloy, 0.124, 44)
          detail.rod([a + 0.004 * d, y, z], [a + 0.018 * d, y, z], 0.058, steel, 0.056, 32)
          detail.block([a + 0.019 * d, y, z], [0.021, 0.028, 0.195], alloy, 0.005)
          detail.rod([a + 0.02 * d, y, z], [a + 0.077 * d, y, z], 0.018, steel, 0.014)
        }
      } else {
        body(store, bomb, x, y, z, green)
        detail.rod([x - 0.056, y, z], [x + 0.075, y, z], 0.022, steel, 0.039)
        detail.rod([x + 2.059, y, z], [x + 2.09, y, z], 0.099, olive, 0.097, 32)
        for (let i = 0; i < 4; i++) {
          const a = ((i + 0.5) * PI) / 2
          const at = (d: number, r: number, t: number): P => [
            x + d,
            y + r * cos(a) - t * sin(a),
            z + r * sin(a) + t * cos(a),
          ]
          for (const f of sides) {
            detail.mesh(
              grid(3, 3, (u, v) => [
                ...at(1.612 + 0.188 * v + (0.531 - 0.188 * v) * u, 0.08 + 0.085 * v, f * 0.036),
                u,
                v,
              ]),
              olive,
            )
            detail.rod(at(1.8, 0.165, f * 0.036), at(2.143, 0.165, f * 0.036), 0.005, steel)
          }
          detail.mesh(
            grid(3, 3, (u, v) => [...at(1.799 + 0.344 * u, 0.165, v * 0.072 - 0.036), u, v]),
            olive,
          )
        }
      }
      assemble(store, fittings, 1)
    }
  }
  assemble(root, parts, 1)
}
