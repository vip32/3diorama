import { lacquer, enamel } from './uh1hPaint'
import { deposit, footTraffic, gunResidue, runback } from './weathering'
import { olive, ports, seam } from './ch47aShape'

export const skinLength = 13.45,
  skinHeight = 3.96
const ink = '#1b1d18'
// The Army photos of 105 mm moves show subdued lettering in the narrow
// band above the sponson. The 1963 high visibility stars and the large
// white ARMY title on the fuel tank do not appear in the Coral photos.
export function cabinPaint(s: number) {
  const p = lacquer(skinLength, skinHeight, 266, 19680512 + s, olive)
  const { panel, joint, rivets, text, rect, wear, random, stain } = p
  rect(olive + '42', 0, 0, skinLength, skinHeight)
  const side = (x: number) => x - seam
  const y = (h: number) => skinHeight + 0.68 - h
  for (let i = 0; i < 24; i++) {
    const x = side(3.55 + i * 0.508)
    if (i % 2) rivets(x, 0.13, x, 3.8, 0.051)
    else joint(x, 0.28, x, 3.84, 0.0046)
  }
  for (const h of [1.01, 1.76, 2.38, 2.739, 3.19, 3.63, 4.217]) joint(0, y(h), skinLength, y(h), 0.004)
  joint(0, 0.098, skinLength, 0.098)
  for (const x of ports) {
    const cy = y(2.07)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * 2 * Math.PI
      const u = side(x) + 0.27 * Math.cos(a),
        v = cy + 0.27 * Math.sin(a)
      p.disk('#161d1787', u, v, 0.005)
      p.disk('#c2b68b8d', u + 0.001, v - 0.002, 0.0028)
    }
    text('EXIT', side(x), cy - 0.286, 0.022, ink, 1, s < 0)
    stain(side(x), cy + 0.239, 0.15, 0.06, '#211d1939')
    runback(p, side(x) + 0.132, cy + 0.205, 0.474, 0.032)
  }
  const x = side(3.05)
  panel(x - 0.485, y(2.754), 0.97, 0.955, 0.064)
  if (s < 0) {
    panel(x - 0.473, y(1.795), 0.946, 0.76, 0.038)
    panel(x - 0.276, y(1.65), 0.553, 0.185, 0.021)
    text('PULL', x, y(1.521), 0.034, '#c7af61', 0.85, s < 0)
  } else {
    panel(x - 0.384, y(1.66), 0.768, 0.476, 0.033)
    rivets(x - 0.451, y(1.67), x - 0.451, y(1.072))
  }
  for (const y0 of [1.672, 1.007, 0.214]) {
    for (let i = 0; i < 12; i++) {
      const n = side(3.695 + i * 0.662)
      if (y0 === 1.672 && i % 3) continue
      panel(n, y0, 0.442, 0.167, 0.04)
      if (y0 === 0.214) text('NO STEP', n + 0.218, y0 + 0.096, 0.024, ink, 0.96, s < 0)
    }
  }
  // Lettering and panel sizes estimated relative to the 80-inch spacing
  // between round cabin windows. Keep the text above the fuel bladders.
  text('UNITED STATES ARMY', side(7.46), y(1.541), 0.146, '#171a16ed', 1.198, s < 0)
  for (const a of [4.45, 8.175, 11.179]) {
    rect('#171812', side(a) - 0.056, y(1.675), 0.112, 0.045)
    text('FUEL', side(a), y(1.642), 0.023, '#bd9d53', 0.91, s < 0)
  }
  for (let i = 0; i < 138; i++)
    wear(x - 0.441 + 0.89 * random(), y(1.835) + 0.031 * random(), 0.43 + random())
  gunResidue(p, s, x + 0.378, y(1.886), 0.124, 0.37)
  for (const a of [3.86, 8.985, 10.83]) runback(p, side(a), y(1.62), 0.56, 0.071)
  for (let i = 0; i < 190; i++)
    stain(
      random() * 12,
      y(0.79 + random() * 0.52),
      0.083 + 0.42 * random(),
      0.014 + 0.036 * random(),
      '#76563743',
    )
  footTraffic(p, s, 1.21, 0.414, 7.89, 0.44)
  deposit(p, s, [
    [11.01, 1.367, 0.15, 0],
    [11.52, 1.357, 0.204, 0.28],
    [12.52, 1.432, 0.363, 0.391],
    [13.45, 1.46, 0.44, 0.17],
  ])
  return enamel(
    p,
    s > 0 ? 'Port jettison hatches and Army lettering' : 'Starboard access door and Army lettering',
  )
}

export function tankPaint() {
  const p = lacquer(10.24, 2.04, 302, 90947, olive)
  p.rect(olive + '36', 0, 0, 10.24, 2.04)
  for (const x of [0.28, 0.61, 1.531, 1.99, 3.006, 4.022, 5.038, 6.054, 7.07, 8.086, 9.102, 9.612])
    p.joint(x, 0, x, 2.04, 0.005)
  for (const y of [0.054, 0.233, 0.812, 1.333, 1.617]) p.joint(0, y, 10.24, y)
  for (const x of [0.938, 4.656, 7.658]) {
    p.panel(x - 0.127, 0.145, 0.254, 0.266, 0.073)
    p.disk('#22241c', x, 0.278, 0.068)
    p.disk('#a65036', x, 0.278, 0.054)
    p.line('#2d2b20', x - 0.042, 0.278, x + 0.042, 0.278, 0.016)
    runback(p, x + 0.083, 0.325, 0.69, 0.038)
    for (let i = 0; i < 61; i++) p.wear(x + 0.24 * (p.random() - 0.5), 0.423 + 0.06 * p.random(), 0.7)
  }
  for (const x of [1.66, 6.7, 7.39, 8.62]) {
    p.panel(x, 0.64, 0.188, 0.104, 0.019)
    p.rect('#303026', x + 0.054, 0.674, 0.085, 0.029)
  }
  for (let i = 0; i < 244; i++)
    p.stain(p.random() * 10.24, 1.07 + p.random() * 0.54, 0.251, 0.07, '#7858374b')
  return enamel(p, 'External fuel cells, flush caps and inspection plates')
}

export function floorPaint(inside: boolean) {
  const p = lacquer(13.45, 2.56, 166, 16128, inside ? '#565650' : '#50523e')
  for (let x = 0.32; x < 13.45; x += 1.016) p.joint(x, 0, x, 2.56, 0.006)
  for (const z of [-1.045, -0.54, -0.318, 0.318, 0.54, 1.045]) p.joint(0, 1.28 + z, 13.45, 1.28 + z)
  if (inside) {
    for (const z of [0.456, 2.104]) {
      p.rect('#393a36', 0, z - 0.21, 13.45, 0.42)
      for (let x = 0.293; x < 13.45; x += 0.508) {
        p.disk('#252622', x, z, 0.075)
        p.disk('#807b6b', x, z, 0.044)
        p.rect('#31302d', x - 0.041, z - 0.01, 0.082, 0.022)
      }
      footTraffic(p, 1, 0.021, z, 12.69, 0.67)
    }
  } else {
    for (let x = 0.052; x < 11.38; x += 1.016) {
      p.panel(x, 0.707, 0.417, 0.352, 0.04)
      p.panel(x, 1.487, 0.417, 0.352, 0.04)
    }
    for (const z of [0.231, 1.092, 1.532, 2.16]) {
      runback(p, 1.5, z, 1.46, 0.162)
      runback(p, 8.93, z, 1.83, 0.166)
    }
  }
  return enamel(p, inside ? 'Non-slip treadways and recessed shackles' : 'Belly panels and ramp outer skin')
}
