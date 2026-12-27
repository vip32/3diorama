import { sheet } from './paint'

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

export function doorPaint(sliding: boolean, s: number, identified = true) {
  const w = sliding ? 1.99 : 1.26,
    h = 1.49
  const p = lacquer(w, h, 910, (sliding ? 2371 : 865) + s)
  for (const x of [0.018, w - 0.018]) p.rivets(x, 0.024, x, h - 0.019, 0.048)
  for (const y of [0.024, h - 0.024]) p.rivets(0.028, y, w - 0.028, y, 0.046)
  p.joint(0.005, 0.907, w - 0.005, 0.907)
  if (sliding) {
    for (const x of [0.13, 1.011, 1.849]) p.rivets(x, 0.14, x, 0.885, 0.046)
    p.rect('#c99139', 0.069, 1.219, 0.071, 0.074)
    p.text('LIFT', 0.105, 1.26, 0.013, '#1c1c15', 0.86, s < 0)
    if (identified) {
      // White rearing centaur on each sliding panel, facing forward.
      const white = '#e5dfc6'
      p.c.save()
      p.c.translate(1.646, 1.229)
      p.c.scale(0.00127, 0.00127)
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
  } else {
    p.text('U.S. ARMY', 0.549, 1.224, 0.022, '#20211a', 0.91, s < 0)
    if (identified) p.text('UH-1H   68-16237', 0.55, 1.257, 0.02, '#20211a', 0.86, s < 0)
    p.text('PULL', 1.043, 0.96, 0.014, '#dfd4b8', 1, s < 0)
  }
  for (let i = 0; i < 106; i++) p.wear(p.random() * w, h - p.random() ** 3 * 0.082, 0.3 + p.random() * 0.55)
  return enamel(p, sliding ? (identified ? 'Centaur sliding door' : 'Sliding door') : 'Crew door skin')
}

export function shellPaint() {
  const p = lacquer(5.77, 3.53, 517, 6912)
  for (const x of [0.19, 1.15, 1.55, 2.14, 2.77, 3.39, 3.73, 4.14, 4.6, 4.91, 5.24, 5.51])
    p.joint(x, 0, x, 3.53)
  for (const v of [0.416, 0.73, 1.08, 1.98, 2.444, 2.693, 3.16]) p.joint(0, v, 5.77, v)
  for (const x of [1.26, 1.96, 2.84, 3.52]) p.panel(x, 2.837, 0.485, 0.354, 0.047)
  p.panel(4.008, 1.232, 0.677, 0.466)
  p.panel(4.745, 1.235, 0.413, 0.46)
  p.panel(4.004, 1.789, 0.679, 0.217)
  p.panel(4.85, 2.505, 0.37, 0.239)
  for (let i = 0; i < 29; i++) {
    const x = 4.055 + 0.02 * i
    p.line('#24271fa8', x, 1.825, x, 1.949, 0.012)
    p.line('#a3a18176', x + 0.006, 1.825, x + 0.006, 1.949, 0.005)
  }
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
