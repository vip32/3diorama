import { sheet } from './paint'
import { slideBottom, slideLength, slideTop } from './uh1hShape'

export const drab = '#575943'
type Skin = ReturnType<typeof sheet>

// Low sheen lusterless lacquer, with scuffing concentrated at latches and walkways.
export function lacquer(w: number, h: number, ppm: number, seed: number, color = drab) {
  const p = sheet(w, h, ppm, seed)
  p.rect(color, 0, 0, w, h)
  p.metal.fillStyle = '#82ad19'
  p.metal.fillRect(0, 0, w, h)
  for (let i = 0; i < 50 * w * h; i++) {
    const r = p.random
    p.stain(
      r() * w,
      r() * h,
      0.022 + r() ** 2 * 0.28,
      0.016 + r() ** 2 * 0.125,
      i % 3 ? '#21211725' : '#d7c49525',
    )
  }
  return p
}

export function enamel(p: Skin, name: string) {
  const m = p.finish(0.82)
  m.clearcoat = 0.052
  m.clearcoatRoughness = 0.55
  m.bumpScale = 0.096
  m.name = name
  return m
}

// D/3/4 Cavalry sabres. The frontal photo of sister aircraft 224 also
// shows the two small fasteners just below the motto on the avionics lid.
export function bowPaint(identified = true) {
  const p = lacquer(3.28, 1.42, 835, 6816)
  for (const x of [0.21, 1.21, 2.07, 3.07]) p.joint(x, 0.04, x, 1.41, 0.004)
  for (const y of [0.046, 1.07, 1.21]) p.joint(0.02, y, 3.26, y)
  p.line('#151713', 1.22, 0.13, 2.06, 0.13, 0.009)
  if (identified) {
    p.c.save()
    p.c.translate(1.64, 0.449)
    const gold = '#eac24d'
    for (const s of [-1, 1]) {
      p.c.save()
      p.c.scale(s, 1)
      p.path(gold, 'M-.21 .115 L.128 -.096 Q.193 -.134 .262 -.128 Q.212 -.121 .15 -.085 L-.2 .128Z')
      p.line(gold, -0.219, 0.086, -0.175, 0.151, 0.012)
      p.line(gold, -0.199, 0.114, -0.244, 0.146, 0.014)
      p.line(gold, -0.244, 0.146, -0.226, 0.17, 0.01)
      p.line(gold, -0.226, 0.17, -0.18, 0.144, 0.009)
      p.disk(gold, -0.248, 0.15, 0.012)
      p.c.restore()
    }
    p.text('3', 0, -0.045, 0.056, gold)
    p.text('D', 0, 0.128, 0.059, gold)
    p.text('4', 0.162, 0.053, 0.056, gold)
    p.c.restore()
  }
  for (const x of [1.435, 1.845]) {
    p.disk('#271f12', x, 0.645, 0.019)
    p.line('#ceceba', x - 0.015, 0.63, x + 0.015, 0.66, 0.009)
    p.line('#ceceba', x + 0.015, 0.63, x - 0.015, 0.66, 0.009)
  }
  return enamel(p, identified ? 'Avionics lid and crossed sabres' : 'Avionics lid')
}

// Paint coordinates follow the unrolled skin from the leading top corner.
export function sliderPaint(s: number, identified: boolean) {
  const w = slideLength,
    h = slideTop - slideBottom
  const p = lacquer(w, h, 1090, 2371 + s)
  const middle = s > 0 ? 0.996 : 0.863
  for (const x of [0.016, 0.139, middle - 0.012, middle + 0.012, w - 0.139, w - 0.016])
    p.rivets(x, 0.014, x, h - 0.056, 0.032, 0.0032)
  for (const y of [0.015, 0.124, 0.849, h - 0.048]) p.rivets(0.018, y, w - 0.018, y, 0.032, 0.0033)
  p.joint(0, 0.846, w, 0.846, 0.0017)
  p.joint(0, h - 0.052, w, h - 0.052, 0.0018)
  // Two rounded rows pick up the internal lower lightening frames.
  for (const cx of [(0.136 + middle) / 2, (middle + w - 0.126) / 2]) {
    const half = cx < middle ? (middle - 0.3) / 2 : (w - 0.3 - middle) / 2
    for (const a of [-1, 1]) {
      p.rivets(cx - half + 0.096, 1.036 + a * 0.119, cx + half - 0.096, 1.036 + a * 0.119, 0.034, 0.0032)
      for (let j = 1; j < 11; j++) {
        const t = (Math.PI * j) / 11
        const x = cx + a * (half - 0.096 + 0.096 * Math.sin(t)),
          y = 1.036 + 0.119 * Math.cos(t)
        p.disk('#24251d9c', x, y, 0.0032)
        p.disk('#b1ad9670', x, y, 0.0021)
        p.profile.fastener(x, y, 0.003)
      }
    }
  }
  for (const x of [0.018, 0.11, 0.143]) for (const y of [0.677, 0.788]) p.disk('#30291c', x, y, 0.004)
  p.rect('#c99139', 0.068, 1.044, 0.064, 0.056)
  p.text('LIFT', 0.1, 1.075, 0.014, '#1c1c15', 0.86, s < 0)
  p.text('TURN', 0.074, 0.796, 0.015, '#242419', 0.82, s < 0)
  p.text('SLIDE', 0.074, 0.821, 0.016, '#242419', 0.82, s < 0)
  p.path('#242419', 'M.113 .81 H.142 V.802 L.158 .813 L.142 .824 V.817 H.113Z')
  for (let i = 0; i < 122; i++) p.wear(p.random() * w, h - p.random() ** 3 * 0.068, 0.25 + p.random() * 0.54)
  for (let i = 0; i < 38; i++) p.wear(0.023 + p.random() * 0.107, 0.71 + p.random() * 0.075, 0.3)
  if (identified) {
    // White rearing centaur on each sliding panel, facing forward.
    const white = '#e5dfc6'
    p.c.save()
    p.c.translate(1.576, 1.068)
    p.c.scale(0.00145, 0.00145)
    p.path(
      white,
      'M-41 -25 Q-25 -37 18 -26 L51 -21 Q75 -25 83 2 L75 15 L88 65 L79 68 L68 39 L55 15 L38 49 L41 72 L32 72 L26 41 L37 7 Q18 18 -26 11 L-52 29 L-80 17 L-94 24 L-97 15 L-79 7 L-57 14 L-42 -3 L-64 4 L-86 -19 L-96 -19 L-94 -27 L-79 -27 L-62 -11 Z',
    )
    p.path(
      white,
      'M-46 -5 L-50 -40 L-65 -72 L-48 -81 L-49 -92 L-54 -96 L-55 -112 L-42 -117 L-33 -110 L-34 -99 L-39 -92 L-36 -85 L-22 -80 L3 -119 L10 -131 L16 -129 L11 -111 L-15 -61 L-32 -65 L-24 -20 Z',
    )
    p.path(
      white,
      'M-60 -74 L-78 -85 L-93 -112 L-100 -108 L-91 -77 L-59 -51 Z M64 -22 Q101 -29 92 20 Q86 33 105 53 Q81 58 81 20 Q87 -13 67 -13 Z',
    )
    p.c.restore()
  }
  return enamel(p, identified ? 'Centaur sliding door' : 'Sliding door')
}

export function shellPaint() {
  const p = lacquer(5.77, 3.53, 517, 6912)
  // The crown and the lower pan meet the aft shell on the same UV sheet.
  for (const x of [0.19, 1.15, 1.55, 2.14, 2.77, 3.39, 3.73, 4.14, 4.6, 4.91, 5.24, 5.51])
    p.joint(x, 0, x, 1.08)
  for (const y of [0.416, 0.73, 1.08]) p.joint(0, y, 5.77, y)
  // Keep the seams outside the individual louvred doors and put the
  // doubled rows of rivets at the bulkheads, including the boom joint.
  for (const x of [3.525, 4.628, 5.456, 5.667]) {
    p.joint(x, 1.08, x, 3.53, 0.0028)
    p.rivets(x + 0.012, 1.092, x + 0.012, 3.521, 0.035, 0.0034)
  }
  const frames = [0.078, 0.426, 0.975, 1.188, 1.555, 1.811, 2.128, 2.421, 2.958, 3.226, 3.525]
  const rows = [2.444, 2.512, 2.773, 2.927, 3.264, 3.53]
  p.profile.panels(frames, rows, 0.36)
  for (const x of frames.slice(1, -1)) {
    p.joint(x, 2.444, x, 3.53, 0.0025)
    p.rivets(x + 0.011, 2.453, x + 0.011, 2.77, 0.028, 0.0033)
  }
  // Follow the lower edge of the access doors as the belly curves up.
  p.joint(0, 2.444, 3.525, 2.444, 0.0029)
  p.joint(3.525, 2.444, 4.628, 2.653, 0.0029)
  p.joint(4.628, 2.653, 5.667, 2.653, 0.0029)
  for (const y of [2.773, 3.264]) p.joint(0, y, 5.77, y, 0.0029)
  for (const y of [2.475, 2.512, 2.787, 2.927]) p.rivets(0.083, y, 3.525, y, 0.033, 0.0035)
  // Smaller flight-control and heater access doors near the belly.
  // The actual removable covers below the door are formed in uh1hSkins.
  for (const [x, y, w, h] of [
    [0.466, 2.977, 0.18, 0.175],
    [0.449, 3.308, 0.19, 0.143],
    [1.248, 2.805, 0.211, 0.1],
    [1.867, 2.952, 0.134, 0.147],
    [2.47, 2.801, 0.148, 0.102],
    [3.033, 2.807, 0.156, 0.094],
    [3.587, 2.974, 0.159, 0.152],
  ])
    p.panel(x, y, w, h, 0.023)
  for (let i = 0; i < 122; i++)
    p.wear(1.188 + 2.337 * p.random(), 2.442 + p.random() ** 3 * 0.061, 0.22 + 0.49 * p.random())
  for (let i = 0; i < 180; i++)
    p.stain(
      2.44 + p.random() * 3.1,
      2.344 + p.random() * 1.08,
      0.054 + 0.37 * p.random(),
      0.009 + 0.035 * p.random(),
      '#241f1661',
    )
  return enamel(p, 'Riveted belly and aft shell')
}
