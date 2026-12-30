import { MathUtils } from 'three'
import { deposit, gunResidue } from './weathering'
import { hakenkreuz } from './luftwaffe'
import { sheet } from './paint'

type Canvas = ReturnType<typeof sheet>
const black = '#171d1c',
  amber = '#db9c15',
  blue = '#9aa9ad',
  dark = '#343933',
  green = '#485349',
  white = '#e1e1d6'

// Irregular temporary distemper over two greens. Long, overlapping strokes
// have dry edges. Concentrated chips follow fasteners, boots and the wind.
function whitewash(p: Canvas, w: number, h: number, seed: number) {
  const { line, random, stain } = p
  for (let i = 0; i < seed; i++) random()
  p.layer('base', () => {
    for (let i = 0; i < w * h * 30; i++) {
      const x = random() * w - 0.28,
        y = random() * h
      stain(
        x,
        y,
        0.23 + random() * 0.46,
        0.055 + random() * 0.25,
        random() < 0.58 ? '#f4f3e8b0' : '#dedfd8a3',
      )
    }
  })
  for (let i = 0; i < w * h * 62; i++) {
    const x = random() * w - 0.34,
      y = random() * h,
      l = 0.09 + random() * 0.53,
      dy = (random() - 0.5) * 0.24
    const width = 0.013 + random() * 0.079
    const ink = random() < 0.89 ? '#e7e8df63' : '#424e432f'
    line(ink, x, y, x + l, y + dy, width)
    for (let j = 0; j < 5; j++) {
      const offset = width * (random() - 0.5) * 1.3,
        a = random() * 0.25,
        b = 0.74 + random() * 0.32
      line(ink, x + l * a, y + offset + dy * a, x + l * b, y + offset + dy * b, 0.0009 + random() * 0.0041)
    }
  }
  p.layer('paintWear', () => {
    for (let i = 0; i < w * h * 25; i++) {
      const x = random() * w,
        y = random() * h,
        r = random() ** 3 * 0.068
      for (let j = 0; j < 9; j++) {
        const dx = x + (random() - 0.5) * 2 * r,
          dy = y + (random() - 0.5) * r
        line(
          random() < 0.5 ? '#333e339b' : '#51533a89',
          dx,
          dy,
          dx + random() * 0.026,
          dy - 0.003,
          random() * 0.005,
        )
      }
    }
  })
}
function cross(p: Canvas, x: number, y: number, d: number) {
  const { rect, c } = p
  c.save()
  c.translate(x, y)
  c.scale(d, d)
  for (const [color, size, width] of [
    [black, 1, 0.418],
    ['#f5f4e9', 1.002, 0.355],
    [black, 1.005, 0.183],
  ] as const) {
    rect(color, -size / 2, -width / 2, size, width)
    rect(color, -width / 2, -size / 2, width, size)
  }
  c.restore()
}
function finish(p: Canvas) {
  const m = p.finish()
  m.roughness = 1
  m.clearcoat = 0.052
  m.clearcoatRoughness = 0.46
  return m
}

// Follow the upper wing/fuselage intersection in stuka.ts. Stations in metres
// give x from the spinner, body paint ordinate (2 - y), half-breadth, plume
// width on the wing and soot coverage. The stain widens behind the exhausts.
const exhaustProfile = [
  [2.46, 2.14, 0.47, 0.22, 0],
  [2.96, 2.24, 0.46, 0.4, 0.63],
  [3.12, 2.18, 0.48, 0.46, 0.77],
  [3.6, 2.08, 0.492, 0.55, 0.84],
  [4.25, 2.085, 0.487, 0.59, 0.83],
  [4.9, 2.164, 0.476, 0.54, 0.69],
  [5.4, 2.263, 0.461, 0.45, 0.37],
  [5.78, 2.34, 0.45, 0.39, 0],
]

function exhaust(p: Canvas, side: number, surface: 'body' | 'upper' | 'lower') {
  const body = surface === 'body'
  const lower = surface === 'lower'
  deposit(
    p,
    side,
    exhaustProfile.map(([x, y, z, width, coverage]) =>
      body ? [x, y, 0.3, coverage] : [x, z, width, coverage],
    ),
    {
      offset: body ? 0 : 2.7,
      bounds: body ? [2.46, 5.78, 1.7, 2.7] : [2.93, lower ? 3.16 : 5.78, 0.32, 1.17],
      // The exhaust just catches the rounded leading edge underneath.
      fade: lower ? (x, v) => 1 - MathUtils.smoothstep(x - (2.935 + 0.04 * v), 0, 0.16) : undefined,
    },
  )
}

export function stukaBody(s: number) {
  const p = sheet(11, 2.85, 370)
  const { rect, path, joint, line, panel, rivets, text, stain, random, disk, wear } = p
  rect(green, 0, 0, 11, 2.85)
  path(dark, 'M0 0 H3.7 L1 2.85 H0Z M4.1 0 H6.2 L7.7 2.85 H5.4Z M9 0 H11 L10.5 2.5 L7.2 2.5Z')
  whitewash(p, 11, 2.85, s > 0 ? 56 : 3)
  p.profile.bruises(0.8, 1.48, 1.9, 0.8, 23)
  // Canvas y=2 is the thrust line.
  path(blue, 'M0 2.22 L2.37 2.34 L4.79 2.54 L8.14 2.283 L11 2.047 V2.85 H0Z')
  path(amber, 'M1.49 2.3 L2.458 2.37 L2.327 2.85 H1.49Z')
  rect(amber, 8.36, 0.74, 0.535, 2.11)
  path(dark, 'M9.6 .02 H10.94 L11 .132 L9.381 .795Z')
  path(white, 'M9.62 .018 H10.72 L9.41 .63Z')
  path('#666d61', 'M3.3 1.458 L5.924 1.427 L5.977 1.488 H3.4Z')
  p.profile.panels(
    Array.from({ length: 17 }, (_, i) => 3.07 + i * 0.451),
    [1.18, 1.561, 1.71, 1.918, 2.071, 2.226, 2.392, 2.78],
  )
  for (let x = 3.07; x < 10.43; x += 0.451) {
    joint(x, x < 9.5 ? 1.18 : 0.204, x, 2.78)
    rivets(x + 0.014, 1.047, x + 0.014, 2.72, 0.04, 0.0034)
    p.layer('base', () => stain(x, 1.934, 0.035, 0.61, '#191c1b33'))
  }
  for (const v of [1.561, 1.918, 2.392]) joint(2.59, v, 10.48, v)
  for (const v of [1.71, 2.071, 2.226]) rivets(3.2, v, 10.48, v, 0.039, 0.0038)
  // T6 codes are illustrative. The cross and code run in reading order on both sides.
  const flip = s < 0
  cross(p, 7.045, 1.959, 0.862)
  for (const [x, ch] of [
    [5.805, flip ? '6' : 'T'],
    [6.28, flip ? 'T' : '6'],
    [7.715, flip ? 'K' : 'A'],
    [8.11, flip ? 'A' : 'K'],
  ] as const) {
    const color = ch === 'A' ? '#942d24' : black
    text(ch, x, 2.222, 0.522, color, 0.69, flip)
  }
  // Three recessed handholds under and behind the hood, as seen on
  // the winter T6 aircraft. Boot and glove wear breaks up the distemper.
  for (const [x, y] of [
    [4.513, 1.675],
    [5.305, 1.681],
    [6.231, 1.617],
  ]) {
    stain(x, y, 0.168, 0.106, '#262d28a3')
    for (const [offset, color] of [
      [0.008, '#bdbab1'],
      [0, '#101514'],
    ] as const) {
      rect(color, x - 0.044, y - 0.024 + offset, 0.088, 0.048)
      for (const dx of [-0.044, 0.044]) disk(color, x + dx, y + offset, 0.024)
    }
    line('#57584b', x - 0.048, y + 0.013, x + 0.048, y + 0.013, 0.011)
  }
  panel(7.86, 1.58, 0.247, 0.162)
  panel(9.085, 1.784, 0.249, 0.21)
  // The fin swastika stays clear of the whitewash, centred on the fixed fin
  // above the tailplane with the stencil near the tip, as on the Ju 87 D
  // photographed at a captured Stalingrad airfield in 1943.
  hakenkreuz(p, 9.89, 0.84, 0.44, flip)
  text('87', 9.8, 0.33, 0.093, black, 1, flip)
  text('6137', 9.806, 0.41, 0.053, black, 0.76, flip)
  joint(10.378, 0.2, 10.401, 1.885, 0.017)
  joint(10.401, 1.885, 10.92, 1.942, 0.01)
  panel(10.76, 0.736, 0.218, 0.648)
  p.layer('base', () => {
    for (let y = 0.4; y < 1.712; y += 0.158) {
      stain(10.73, y, 0.41, 0.035, '#25262038')
      line('#fffefa7d', 10.419, y, 11, y, 0.005)
    }
  })
  for (const x of [0.724, 1.6, 2.67, 3.223]) {
    joint(x, 1.084, x - 0.19, 2.612, 0.007)
    rivets(x - 0.024, 1.29, x - 0.18, 2.54, 0.139, 0.012)
  }
  joint(0.68, 1.89, 2.56, 1.89, 0.008)
  joint(0.715, 2.257, 2.387, 2.31, 0.007)
  rivets(0.782, 1.864, 2.542, 1.864, 0.158, 0.012)
  rivets(0.768, 2.289, 2.378, 2.34, 0.154, 0.012)
  for (const x of [0.965, 2.866, 3.182]) {
    disk(dark, x, 1.762, 0.066)
    disk('#9d9f8c', x, 1.762, 0.057)
    line(black, x - 0.028, 1.77, x + 0.028, 1.75, 0.007)
  }
  panel(2.873, 1.872, 0.237, 0.263)
  rect('#912b1c', 3.964, 1.595, 0.296, 0.009)
  text('VORSICHT', 4.112, 1.581, 0.032, '#88271f', 1, flip)
  text('87 D-3', 2.213, 1.79, 0.041, black, 0.86, flip)
  text('24 V', 6.82, 2.453, 0.029, black, 1, flip)
  for (const x of [3.012, 4.474, 6.998, 8.219]) {
    text('Hier anheben', x, 2.321, 0.028, black, 0.78, flip)
  }
  // Short, concentrated streaks immediately behind the exhaust stacks.
  p.layer('exhaustSoot', () => {
    stain(1.747, 2.14, 1.16, 0.172, '#1d1914f3')
    for (let i = 0; i < 216; i++) {
      const t = random(),
        x = 1.414 + t * 2.087,
        y = 2.14 - t * 0.091 + (random() - 0.5) * (0.143 + t * 0.288)
      stain(x, y, 0.09 + random() * 0.85, 0.005 + random() * 0.064, i % 7 === 0 ? '#976a4124' : '#231f1925')
    }
  })
  for (let i = 0; i < 400; i++) wear(0.676 + random() ** 2 * 0.69, 1.489 + random() * 0.816, 0.8)
  exhaust(p, s, 'body')
  return finish(p)
}
export function stukaWing(s: number, upper: boolean) {
  const p = sheet(4, 7, 345)
  const { rect, path, line, joint, rivets, panel, text, disk, stain, wear, random } = p
  rect(upper ? green : blue, 0, 0, 4, 7)
  if (upper) {
    path(dark, 'M0 .37 L2.17 2.96 L4 2 V.13Z M0 3.42 L4 4.7 V6.11 L0 5.94Z')
    whitewash(p, 4, 7, s > 0 ? 44 : 8)
  }
  rect(amber, 0, 6.385, 4, 0.615)
  cross(p, 1.493, 4.803, upper ? 1.225 : 1.291)
  p.profile.panels(
    [0.125, 0.804, 1.29, 1.82, 2.252, 2.62, 3.9],
    Array.from({ length: 20 }, (_, i) => 0.674 + i * 0.327),
  )
  for (let z = 0.674; z < 6.87; z += 0.327) {
    rivets(0.125, z, 3.9, z, 0.037, 0.0039)
    p.layer('base', () => stain(1.94, z, 1.596, 0.033, '#22231c29'))
  }
  for (const z of [0.594, 1.435, 1.575, 1.92, 2.55, 3.22, 4.14, 5.062, 5.773, 6.613]) joint(0, z, 3.98, z)
  for (const x of [0.804, 1.29, 1.82, 2.252, 2.62]) joint(x, 0.22, x, 6.86)
  for (const z of [1.292, 2.104, 3.144, 3.86, 5.143, 5.941]) {
    disk(black, 1.41, z, 0.074)
    disk(upper ? '#c3c4b8' : blue, 1.41, z, 0.069)
    rivets(1.37, z, 1.45, z, 0.036, 0.007)
  }
  panel(0.81, 1.966, 0.48, 0.632)
  panel(1.358, 2.045, 0.356, 0.553)
  panel(0.926, 2.964, 0.237, 0.194)
  panel(1.193, 5.516, 0.183, 0.22)
  if (upper) {
    for (let j = 0; j < 2; j++) {
      const start = 1.633 + j * 1.155
      rect('#292c28', start, 0.528, 0.813, 0.202)
      for (let k = 0; k < 16; k++) line('#91978c9c', start + k * 0.05, 0.535, start + k * 0.05, 0.729, 0.009)
    }
    p.layer('walkwayWear', () => {
      for (let i = 0; i < 440; i++) {
        const z = 0.475 + random() ** 2 * 0.57,
          x = 0.854 + random() * 2.797
        wear(x, z, 0.396 + random() * 0.883)
        if (i % 8 === 0) stain(x, z, 0.157, 0.047, '#221b1134')
      }
    })
    line('#892e24', 0.654, 0.813, 3.538, 0.813, 0.015)
    text('Nicht betreten', 2.098, 0.927, 0.039, black, 0.91, s < 0)
  } else {
    for (const z of [1, 1.466, 2.037, 3.87]) {
      for (let j = 0; j < 12; j++)
        stain(2.353 + random() * 0.49, z + random() * 0.094, 0.836, 0.034, '#39271815')
    }
  }
  for (let j = 0; j < 566; j++) {
    const z = random() * 6.827
    wear(0.293 + 0.059 * z + random() ** 3 * 0.176, z, random() * 0.74)
  }
  exhaust(p, s, upper ? 'upper' : 'lower')
  gunResidue(p, s, 2.935 - 2.7, 1.952, 0.168, upper ? 0.52 : 0.63)
  return finish(p)
}
export function winterPart(kind: 'tail' | 'tyre' | 'spinner', numberSide = 0) {
  const { w, h } =
    kind === 'tail' ? { w: 2, h: 2.6 } : kind === 'tyre' ? { w: 1.7, h: 1 } : { w: 0.7, h: 2.429 }
  const p = sheet(w, h, 490)
  const { rect, rivets, stain, joint, random, wear, text, line, panel } = p
  rect(green, 0, 0, w, h)
  if (kind === 'spinner') {
    rect(white, 0, 0, 0.243, h)
    rect(black, 0.507, 0, 0.105, h)
    rect('#656a59', 0.631, 0, 0.017, h)
    rivets(0.656, 0.02, 0.656, h - 0.02, 0.13, 0.005)
    for (let i = 0; i < 200; i++) wear(random() * 0.224, random() * h, 0.48)
  } else {
    whitewash(p, w, h, 4)
    if (kind === 'tail') {
      joint(1.168, 0, 1.168, 2.54, 0.012)
      for (let y = 0.29; y < 2.5; y += 0.177) rivets(0.374, y, 1.694, y)
      panel(1.298, 0.435, 0.249, 1.069)
      rect(amber, 0, 2.275, w, 0.226)
    } else {
      rect(amber, 0.538, 0, 0.165, h)
      joint(0.709, 0, 0.657, h, 0.007)
      for (let i = 0; i < 19; i++) line('#1a231f87', i * 0.053, 0.691, i * 0.053 + 0.031, 0.693, 0.005)
      rivets(0.057, 0.636, 0.948, 0.633, 0.071, 0.008)
      if (numberSide) text('2', 0.376, 0.511, 0.239, '#a13924', 1, numberSide < 0)
      for (let i = 0; i < 96; i++) {
        const x = random() * 1.578
        stain(x, 0.631 + random() * 0.193, 0.018 + random() * 0.24, random() * 0.073, '#35261336')
      }
    }
  }
  return finish(p)
}
