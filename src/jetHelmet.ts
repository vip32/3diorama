import * as T from 'three'
import { grid, section, workshop, type P } from './geometry'
import type { FlightKit } from './flightKit'
import type { HelmetParts } from './aviatorHelmet'

const { sin, cos, PI, sqrt } = Math
const line = (n: number, fn: (u: number) => P) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const mix = T.MathUtils.lerp

// HGU-2A/P with the single sliding sunshield and an MBU-5/P style mask.
// The plain ZSh-3 shell and KM-32 mask share the same basic layout.
// Dimensions here are in mm. The occupant looks along -X.
export function jetHelmet(parts: HelmetParts, k: FlightKit, rear: boolean) {
  const fixed = workshop(parts.fixed)
  const mask = workshop(parts.mask)
  const release = workshop(parts.release)
  const { block } = fixed
  let batch = fixed
  // Thin edge bindings need fewer radial facets than the oxygen fittings.
  function cord(points: P[], radius: number, m: T.Material) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    batch.mesh(new T.TubeGeometry(path, Math.max(12, points.length - 1), radius, 6), m)
  }
  const soviet = k.service === 'vpaf'
  const navy = k.aircraft === 'f8e' || k.aircraft === 'a1h'
  function patch(mat: T.Material, n: number, m: number, fn: (u: number, v: number) => P, reverse = false) {
    return batch.mesh(
      grid(n, m, (u, v) => [...fn(u, v), u, v], reverse),
      mat,
    )
  }

  // Loft the padded liner, sealing cushion and mask from horizontal sections
  // (height, forward extent, back extent, half width).
  function loft(rows: number[][], mat: T.Material) {
    patch(mat, 30, 18, (u, v) => {
      const y = mix(rows[0][0], rows[rows.length - 1][0], v)
      const [a, b, w] = section(rows, y)
      const t = 2 * PI * (u - 0.5)
      return [mix(a, b, (1 - cos(t)) / 2), y, w * sin(t)]
    })
  }
  // The padded earphone liner fills the gap behind the chin strap.
  loft(
    [
      [-84, -13, 36, 80],
      [-70, -34, 61, 89],
      [-40, -49, 88, 103],
      [-2, -60, 92, 107],
      [37, -60, 81, 98],
      [64, -42, 70, 78],
    ],
    k.leather,
  )

  // Ear lobes drop below the neck roll on either side of the scalloped rim.
  const cuts = [
    [0, 47],
    [0.69, 39],
    [0.99, 17],
    [1.18, -16],
    [1.35, -72],
    [1.62, -89],
    [1.88, -83],
    [2.25, -48],
    [2.65, -39],
    [PI, -37],
  ]
  const rim = (t: number) => section(cuts, Math.abs(t))[0]
  function shell(t: number, y: number, d = 0): P {
    const r = sqrt(Math.max(0, 1 - ((y - 16) / (y < 16 ? 245 : 136)) ** 2))
    return [9 - (125 * r + d) * cos(t), y, (116 * r + d) * sin(t)]
  }
  const circumference = (u: number) => PI * (2 * u - 1)
  patch(k.helmet, 72, 24, (u, v) => {
    const t = circumference(u)
    return shell(t, mix(rim(t), 152, sin((v * PI) / 2)))
  })
  // Turn the lower edge back into the lining. Its underside is visible
  // through the cockpit when the camera is just below the canopy rail.
  patch(
    k.leather,
    72,
    4,
    (u, v) => {
      const t = circumference(u)
      return shell(t, rim(t) - 7 * sin(v * PI) + 8 * v, -24 * v)
    },
    true,
  )
  cord(
    line(88, (u) => {
      const t = circumference(u)
      return shell(t, rim(t))
    }),
    4.3,
    k.edge,
  )

  // Swept paint around the nape, wrapping up the side panels.
  // Leave a thin ivory pinline between the bands on the rear crew's shell.
  const flashes = !soviet
  for (const [a, b] of !flashes
    ? []
    : rear
      ? [
          [-12, -6],
          [-2, 11],
        ]
      : [[-9, 9]]) {
    patch(k.stripe, 48, 4, (u, v) => {
      const t = mix(1.34, 2 * PI - 1.34, u)
      const y = 29 + 38 * cos(t) + mix(a, b, v)
      return shell(t, y, 1.45)
    })
  }

  // A compound-curved tinted lens with a cut-out over the mask bridge.
  function lens(u: number, v: number): P {
    const f = 2 * u - 1
    const t = 1.374 * f
    const y = mix(-40 + 27 * Math.exp(-((f / 0.205) ** 2)) + 32 * f ** 4, 62 - 30 * f * f, v)
    const r = sqrt(1 - ((y - 4) / 214) ** 2)
    return [-7 - (soviet ? 152 : 143) * r * cos(t), y, (soviet ? 128 : 119) * r * sin(t)]
  }
  batch = workshop(parts.visor)
  patch(k.visor, 44, 10, lens)
  cord(
    line(48, (u) => lens(u, 0)),
    2.25,
    k.rubber,
  )

  batch = fixed
  // Raised fairing over the retracted portion of the lens. With a central
  // slot, the control knob travels over the brow towards the crown.
  function housing(t: number, y: number, d = 0): P {
    const [x, , z] = shell(t, y)
    const lift = 1 - T.MathUtils.smoothstep(y, 47, 146)
    return [x - (42 * lift + 2 + d) * cos(t), y, z + (12 * lift + 2 + d) * sin(t)]
  }
  function shield(u: number, v: number, d = 0): P {
    const f = 2 * u - 1
    return housing(1.395 * f, mix(40 - 26 * f * f, 139 - 95 * f * f, v), d)
  }
  const [bx, by] = housing(0, 53)
  if (soviet) {
    // The ZSh has an externally hinged dark filter on a plain shell.
    // The side plates and brow trim move with it about the temple pins.
    batch = workshop(parts.visor)
    cord(
      line(42, (u) => lens(u, 1)),
      2.3,
      k.dark,
    )
    for (const s of [-1, 1]) {
      const t = s < 0 ? 0 : 1
      patch(
        k.dark,
        6,
        6,
        (u, v) => {
          const [x, y, z] = lens(t, v)
          return [mix(x, 0, u), mix(y, 8 + 14 * v, u), mix(z, 124 * s, u)]
        },
        s > 0,
      )
      batch.rod([0, 15, 113 * s], [0, 15, 126 * s], 11, k.dark, 9, 16)
      fixed.rod([0, 15, 126 * s], [0, 15, 129 * s], 6, k.steel, 5, 12)
      fixed.rod([-4, 15, 129 * s], [4, 15, 129 * s], 1.2, k.dark, 1.2, 6)
    }
  } else {
    patch(k.helmet, 46, 16, shield)
    // Short flashes on the visor cover continue the flight colours forward.
    for (const s of flashes ? [-1, 1] : []) {
      patch(
        k.stripe,
        28,
        4,
        (u, v) => {
          const t = (rear ? 0.48 : 0.22) + (rear ? 0.83 : 1.09) * u
          const y = 42 + (rear ? 40 : 14) * (1 - u) + 10 * (v - 0.5) * (0.2 + 0.8 * u)
          return housing(s * t, y, 1.45)
        },
        s < 0,
      )
    }
    for (const v of [0, 1]) {
      cord(
        line(44, (u) => shield(u, v)),
        v ? 2.3 : 3.1,
        k.rubber,
      )
      patch(k.edge, 58, 2, (u, w) => shield(u, v, -w * 16), !v)
    }
    for (const side of [0, 1]) {
      patch(k.helmet, 4, 12, (u, v) => shield(side, v, -u * 16), !side)
      cord(
        line(12, (v) => shield(side, v)),
        2.6,
        k.helmet,
      )
    }
    patch(k.dark, 4, 24, (u, v) => housing(0.041 * (2 * u - 1), 46 + 78 * v, 1.9))
    for (const s of [-1, 1]) {
      cord(
        line(16, (v) => housing(s * 0.05, 46 + 78 * v, 1.9)),
        1.6,
        k.helmet,
      )
    }
    batch = workshop(parts.slider)
    batch.rod([bx + 1, by, 0], [bx - 6, by + 2, 0], 11, k.dark)
    batch.rod([bx - 5, by + 1.6, 0], [bx - 12, by + 4, 0], 9, flashes ? k.stripe : k.dark, 8)
    batch.rod([bx - 12, by + 4, 0], [bx - 13, by + 4.3, 0], 4, k.steel)
  }

  batch = mask
  loft(
    [
      [-119, -127, -83, 9],
      [-106, -154, -65, 39],
      [-74, -159, -68, 65],
      [-47, -148, -71, 62],
      [-23, -139, -84, 39],
      [-9, -134, -93, 22],
      [1, -116, -105, 8],
    ],
    k.rubber,
  )
  loft(
    [
      [-120, -150, -116, 7],
      [-110, -166, -96, 35],
      [-88, -177, -97, 51],
      [-66, -171, -98, 61],
      [-47, -164, -101, 56],
      [-35, -159, -113, 42],
      [-21, -155, -120, 26],
      [-13, -150, -130, 15],
      [-9, -142, -136, 3],
    ],
    k.mask,
  )

  for (const s of [-1, 1]) {
    batch = fixed
    // Visor track screws, earphone fasteners and dark locking hardware.
    if (!soviet)
      for (const y of [23, 36]) {
        const [x, , z] = housing(1.32 * s, y)
        batch.rod([x + 1, y, z - s], [x - 0.6, y, z + 2 * s], 4, k.dark)
        batch.rod([x - 0.5, y, z + s], [x - 1, y, z + 3 * s], 2.65, k.steel)
      }
    for (const [t, h] of [
      [1.94, 35],
      [1.98, -25],
      [2.51, 45],
    ]) {
      const [x, y, z] = shell(s * t, h)
      batch.rod(
        [x + cos(t), y, z - s * sin(t)],
        [x - 3 * cos(t), y, z + 3 * s * sin(t)],
        4.3,
        k.steel,
        3.8,
        12,
      )
    }
    if (navy) {
      // Retainer and track hardware at either end of the APH cover.
      const [x, y, z] = housing(1.34 * s, 30)
      block([x, y, s * 2 + z], [12, 24, 3], k.helmet, 1.3).rotation.y = s * 0.23
      batch.rod([x, y, z + 1 * s], [x, y, z + 5 * s], 3.2, k.steel, 3.2, 12)
    }
    if (soviet) {
      // KM-32 tapes clip into an upper metal bracket and a lower snap.
      block([-39, -37, 113 * s], [22, 28, 8], k.leather, 2)
      batch.rod([-46, -34, 115 * s], [-46, -34, 123 * s], 6, k.steel, 5, 12)
      batch.rod([-46, -52, 112 * s], [-46, -52, 122 * s], 6, k.dark, 5, 12)
      batch.rod([-45, -52, 112 * s], [-40, -44, 112 * s], 5, k.leather, 5, 10)
    } else {
      const receiver = block([0, -36, 112 * s], [56, 25, 11], k.dark, 3)
      receiver.rotation.z = 0.14
      block([-22, -39, 119 * s], [56, 12, 5], k.steel, 1.8).rotation.z = 0.14
      block([-44, -42, 118 * s], [17, 31, 9], k.dark, 3).rotation.z = 0.14
      for (const x of [-19, 18]) {
        batch.rod([x, -36 + x * 0.14, 116 * s], [x, -36 + x * 0.14, 122 * s], 4, k.steel, 3, 12)
      }
    }
    // A lower chin sling and the two adjustable tapes that join at each
    // bayonet. Curve them away from the face so they follow the cheek.
    function strap(path: P[], width: number, mat: T.Material, sling = false) {
      const curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z * s)))
      const edge = (u: number, v: number): P => {
        const p = curve.getPoint(u)
        const t = curve.getTangent(u)
        const offset = (v - 0.5) * width
        const chin = sling ? 1 - T.MathUtils.smoothstep(u, 0.04, 0.38) : 0
        return [
          p.x + offset * mix(-t.y, -1, chin),
          p.y + offset * mix(t.x, 0, chin) - chin * 1.6 * sin(v * PI),
          p.z + s * (1 - chin) * 1.6 * sin(v * PI),
        ]
      }
      patch(mat, 16, 5, edge, s < 0)
      for (const v of [0, 1])
        cord(
          line(12, (u) => edge(u, v)),
          1.15,
          k.edge,
        )
    }
    strap(
      [
        [-90, -123, 0],
        [-90, -120, 16],
        [-94, -116, 28],
        [-72, -108, 56],
        [-33, -90, 77],
        [2, -64, 95],
        [5, -41, 99],
      ],
      17,
      k.web,
      true,
    )
    batch = s < 0 ? release : mask
    for (const top of [true, false]) {
      const y = top ? -55 : -88
      const x = top ? -146 : -151
      const z = top ? 51 : 48
      strap(
        [
          [x, y, z],
          [-117, top ? -53 : -81, 69],
          [-76, top ? -44 : -64, 97],
          [-45, top ? -34 : -52, 119],
        ],
        14,
        soviet ? k.web : k.leather,
      )
      batch.rod([x + 3, y, (z - 6) * s], [x - 2, y, (z + 6) * s], 7.5, k.dark)
      batch.rod([x - 2, y, (z + 6) * s], [x - 3, y, (z + 8) * s], 4.7, k.steel)
    }
    batch = mask
    // Raised moulded ribs on the mask just ahead of the strap attachments.
    cord(
      [
        [-148, -24, 18 * s],
        [-155, -39, 30 * s],
        [-159, -56, 42 * s],
        [-164, -73, 42 * s],
        [-165, -93, 32 * s],
        [-158, -107, 24 * s],
      ],
      2.2,
      k.mask,
    )
  }

  // The communications lead leaves the mask on one side and disappears
  // under the padded rim. The main oxygen line joins the coupling below.
  cord(
    [
      [-168, -75, 29],
      [-173, -93, 31],
      [-154, -111, 48],
      [-106, -106, 74],
      [-53, -87, 96],
      [-45, -43, 119],
    ],
    2.5,
    k.rubber,
  )
  batch.rod([-165, -70, 27], [-172, -84, 32], 5, k.dark, 4)
  // Microphone cap, retaining ring, and the stepped coupling to the hose.
  batch.rod([-160, -67, 0], [-180, -65, 0], 24, k.rubber, 21, 32)
  batch.rod([-179, -65, 0], [-184, -64.5, 0], 20, k.mask, 18, 32)
  batch.rod([-183, -64.5, 0], [-185, -64.3, 0], 12, k.dark, 12, 24)
  for (const dy of [-6, 0, 6]) {
    batch.rod([-185, -64.3 + dy, -9], [-185, -64.3 + dy, 9], 1.3, k.mask, 1.3, 8)
  }
  batch.rod([-155, -91, 0], [-171, -134, 0], 23, k.rubber, 18, 28)
  batch.rod([-165, -118, 0], [-168, -126, 0], 20, k.steel, 20, 28)
  batch.rod([-168, -126, 0], [-171, -134, 0], 20, k.dark, 20, 28)
  return {
    bottom: new T.Vector3(bx, by, 0).multiplyScalar(0.001),
    top: new T.Vector3(...housing(0, 119)).multiplyScalar(0.001),
  }
}
