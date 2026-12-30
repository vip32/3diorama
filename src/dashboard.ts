import * as T from 'three'
import { assemble, isJet, type Cockpit } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'

// Pilot's view, in millimetres from the upper left. One dial drawing
// drives the printed fascia, the turned bezel and the recessed glass.
type Kind =
  'scale' | 'altimeter' | 'horizon' | 'heading' | 'turn' | 'scope' | 'climb' | 'clock' | 'oxygen' | 'duplex'
type Dial = [x: number, y: number, radius: number, label: string, value: number, limit: number, kind?: Kind]
export const dimensions = {
  raf: [512, 256],
  luftwaffe: [570, 268],
  vvs: [607, 295],
  usaf: [563, 268],
  vpaf: [520, 284],
  bf109: [540, 262],
  bf110: [694, 314],
  fw190: [560, 296],
  p51: [580, 300],
  p38: [580, 300],
}
const layouts: Record<Cockpit, Dial[]> = {
  raf: [
    [167, 64, 39, 'UP', 0.57, 4, 'climb'],
    [256, 64, 40, '', 0, 0, 'horizon'],
    [345, 64, 39, 'M.P.H.', 0.47, 500],
    [167, 152, 34, 'ALT', 0.63, 10, 'altimeter'],
    [256, 152, 39, '', 0.21, 0, 'heading'],
    [345, 152, 38, 'TURN', 0.42, 0, 'turn'],
    [48, 52, 24, 'OXYGEN', 0.62, 10],
    [79, 153, 25, 'TRIM', 0.52, 10],
    [35, 192, 23, 'BRAKES', 0.3, 100],
    [431, 43, 33, 'R.P.M.', 0.58, 40],
    [477, 105, 24, 'BOOST', 0.72, 20],
    [467, 164, 22, 'OIL', 0.54, 120],
    [430, 218, 23, 'FUEL', 0.62, 50],
  ],
  luftwaffe: [
    [63, 54, 34, 'km/h', 0.51, 800],
    [150, 54, 36, 'km', 0.43, 10, 'altimeter'],
    [236, 54, 36, '', 0, 0, 'horizon'],
    [324, 54, 34, 'm/s', 0.34, 30, 'climb'],
    [426, 51, 35, 'ata', 0.62, 2],
    [510, 51, 35, 'U/min', 0.68, 35],
    [65, 140, 33, 'Höhe', 0.38, 1000],
    [151, 140, 35, 'Wende', 0.6, 0, 'turn'],
    [236, 140, 36, '', 0.68, 0, 'heading'],
    [323, 140, 32, 'Druck', 0.37, 10],
    [425, 136, 35, 'Liter', 0.69, 400],
    [508, 130, 29, 'Öl', 0.28, 10],
    [398, 201, 21, '°C', 0.71, 120],
    [453, 201, 21, '°C', 0.64, 120],
    [514, 193, 23, 'Volt', 0.82, 30],
  ],
  vvs: [
    [68, 67, 39, 'км/ч', 0.58, 600],
    [167, 67, 40, 'Высота', 0.49, 10, 'altimeter'],
    [261, 67, 36, '', 0.31, 0, 'heading'],
    [354, 70, 37, 'м/с', 0.37, 30, 'climb'],
    [461, 59, 39, 'об/мин', 0.63, 30],
    [551, 59, 35, 'Наддув', 0.58, 1500],
    [68, 162, 36, 'Топливо', 0.61, 500],
    [165, 163, 38, 'Поворот', 0.44, 0, 'turn'],
    [265, 166, 43, '', 0.06, 0, 'horizon'],
    [357, 163, 33, 'Время', 0.2, 12, 'clock'],
    [460, 155, 40, 'Масло', 0.44, 10],
    [546, 148, 34, 'Вода', 0.66, 120],
    [439, 225, 23, '°C', 0.62, 120],
    [505, 222, 21, '°C', 0.51, 120],
    [560, 215, 19, 'В', 0.7, 30],
  ],
  usaf: [
    [58, 55, 34, 'KNOTS', 0.53, 800],
    [151, 55, 37, 'ALT', 0.28, 10, 'altimeter'],
    [59, 141, 33, 'CLIMB', 0.46, 6, 'climb'],
    [151, 146, 40, '', 0.2, 0, 'horizon'],
    [272, 100, 66, '', 0, 0, 'scope'],
    [394, 42, 27, 'R.P.M.', 0.87, 100],
    [460, 42, 27, 'R.P.M.', 0.86, 100],
    [524, 53, 22, 'FUEL', 0.68, 10],
    [394, 107, 27, 'EGT', 0.66, 1000],
    [460, 107, 27, 'EGT', 0.65, 1000],
    [524, 114, 22, 'OIL', 0.63, 10],
    [394, 172, 26, 'FLOW', 0.57, 10],
    [460, 172, 26, 'FLOW', 0.58, 10],
    [524, 174, 22, 'OIL', 0.62, 10],
  ],
  // MiG-21PF: KUS-2000, VD-28 and M-2.5 on the left, the RP-21 scope over
  // the AGD-1 horizon and KSI compass, engine gauges to the right.
  vpaf: [
    [58, 54, 36, 'км/ч', 0.47, 2000],
    [142, 54, 30, 'M', 0.36, 2.5],
    [58, 138, 36, 'км', 0.38, 30, 'altimeter'],
    [142, 138, 30, 'м/с', 0.56, 200, 'climb'],
    [100, 196, 20, 'Поворот', 0.47, 0, 'turn'],
    [260, 82, 58, '', 0, 0, 'scope'],
    [218, 180, 34, '', 0.12, 0, 'horizon'],
    [302, 180, 34, '', 0.71, 0, 'heading'],
    [376, 52, 30, 'об/мин', 0.84, 110],
    [462, 52, 30, '°C', 0.66, 900],
    [376, 132, 30, 'Топливо', 0.62, 2500],
    [462, 132, 30, 'Давл.', 0.48, 250],
    [462, 196, 20, 'Время', 0.31, 12, 'clock'],
  ],
  // C-series blind flying group to port. Paired engine instruments,
  // pitch, temperature and fuel gauges occupy the starboard panel.
  bf110: [
    [48, 62, 24, '', 0.26, 12, 'clock'],
    [119, 62, 37, 'km/h', 0.51, 750],
    [204, 62, 35, '', 0, 0, 'horizon'],
    [282, 62, 29, 'Wende', 0.51, 0, 'turn'],
    [51, 134, 29, 'AFN', 0.51, 10],
    [121, 145, 35, 'km', 0.14, 10, 'altimeter'],
    [204, 145, 36, '', 0.35, 0, 'heading'],
    [284, 145, 32, 'm/s', 0.46, 20, 'climb'],
    [53, 204, 24, 'Liter', 0.72, 400],
    [114, 213, 23, 'Liter', 0.75, 400],
    [270, 209, 20, 'V', 0.73, 36],
    [374, 61, 30, '', 0.38, 12, 'clock'],
    [448, 61, 30, '', 0.38, 12, 'clock'],
    [526, 61, 30, 'kg/cm²', 0.45, 10],
    [601, 61, 30, 'kg/cm²', 0.46, 10],
    [377, 139, 34, 'ata', 0.52, 1.8],
    [456, 139, 34, 'ata', 0.51, 1.8],
    [535, 139, 34, 'U/min', 0.65, 36],
    [614, 139, 34, 'U/min', 0.65, 36],
    [377, 212, 25, 'Öl °C', 0.61, 120],
    [456, 212, 25, 'Öl °C', 0.6, 120],
    [535, 212, 25, '°C', 0.73, 120],
    [614, 212, 25, '°C', 0.74, 120],
  ],
  // Bf 109 F: VDM pitch clock, flight instruments and boost/rpm on the
  // left plate, temperatures, pressures, clock and fuel contents on the right.
  bf109: [
    [36, 40, 20, '', 0.38, 12, 'clock'],
    [90, 68, 36, 'km/h', 0.47, 750],
    [90, 152, 34, 'km', 0.29, 10, 'altimeter'],
    [172, 60, 28, 'Wende', 0.52, 0, 'turn'],
    [172, 148, 36, '', 0.62, 0, 'heading'],
    [240, 60, 22, 'AFN', 0.5, 10],
    [240, 152, 24, '°C', 0.64, 120],
    [310, 64, 36, 'ata', 0.58, 2.5],
    [310, 152, 36, 'U/min', 0.66, 36],
    [424, 52, 22, '°C', 0.55, 120],
    [488, 52, 24, 'kg/cm²', 0.45, 10],
    [424, 120, 22, '', 0.3, 12, 'clock'],
    [488, 124, 28, 'Liter', 0.71, 400],
  ],
  // A-1 handbook, sheet II 09, drawing 8-190.000-6203. Main arc 1–6,
  // clock on the upper casting, then auxiliary instruments 7, 8, 11,
  // 12 (propeller pitch), 14 and 15 on the lower panel.
  fw190: [
    [59, 139, 39, 'km', 0.27, 10, 'altimeter'],
    [141, 104, 39, 'km/h', 0.57, 750],
    [232, 104, 39, 'Wende', 0.5, 0, 'turn'],
    [322, 104, 39, '', 0.58, 0, 'heading'],
    [413, 104, 39, 'ata', 0.55, 2],
    [501, 139, 39, 'U/min ×100', 0.7, 30],
    [394, 32, 25, '', 0.35, 12, 'clock'],
    [149, 203, 27, 'kg/cm²', 0.43, 10, 'duplex'],
    [214, 203, 27, '°C', 0.6, 120],
    [347, 203, 27, 'Liter', 0.7, 300],
    [412, 203, 27, '', 0.14, 12, 'clock'],
    [488, 216, 22, '', 0.5, 0, 'oxygen'],
    [511, 267, 22, 'atü', 0.76, 200],
  ],
  // P-51D: manifold pressure, clock and suction at the left, the six-dial
  // blind-flying group with the remote compass below, then rpm and the
  // engine gauges on the right plate.
  // AN 01-75FF-1, Fig. 8. Flight instruments to port, twin banks of
  // manifold pressure, tachometers and engine gauges to starboard.
  p38: [
    [77, 53, 35, '', 0.28, 0, 'heading'],
    [158, 43, 23, 'SUCTION', 0.52, 10],
    [215, 43, 22, '', 0.34, 12, 'clock'],
    [270, 116, 38, '', 0, 0, 'horizon'],
    [151, 110, 30, '', 0.26, 0, 'heading'],
    [77, 132, 27, 'ALT', 0.52, 10, 'altimeter'],
    [46, 197, 21, 'RESERVE', 0.84, 60],
    [48, 244, 17, 'MAIN', 0.82, 100],
    [100, 207, 23, 'HYD', 0.64, 20],
    [161, 191, 30, 'M.P.H.', 0.47, 500],
    [230, 192, 30, 'TURN', 0.44, 0, 'turn'],
    [301, 192, 30, 'CLIMB', 0.51, 30, 'climb'],
    [367, 78, 32, 'IN. HG', 0.5, 60],
    [440, 78, 32, 'IN. HG', 0.5, 60],
    [367, 151, 31, 'R.P.M.', 0.58, 40],
    [440, 151, 31, 'R.P.M.', 0.58, 40],
    [367, 220, 26, 'OIL', 0.66, 120],
    [440, 220, 26, 'OIL', 0.65, 120],
    [515, 123, 27, 'COOLANT', 0.75, 150],
    [515, 192, 24, 'CARB AIR', 0.4, 60],
  ],
  p51: [
    [52, 58, 30, 'IN. HG', 0.58, 75],
    [52, 138, 22, '', 0.31, 12, 'clock'],
    [52, 196, 18, 'SUCTION', 0.4, 10],
    [130, 60, 34, 'M.P.H.', 0.43, 700],
    [210, 60, 34, '', 0.18, 0, 'heading'],
    [290, 60, 34, '', 0, 0, 'horizon'],
    [130, 150, 34, 'ALT', 0.55, 10, 'altimeter'],
    [210, 150, 32, 'TURN', 0.5, 0, 'turn'],
    [290, 150, 34, 'UP', 0.45, 6, 'climb'],
    [210, 206, 19, '', 0.24, 0, 'heading'],
    [430, 60, 32, 'R.P.M.', 0.6, 45],
    [512, 60, 26, 'FUEL OIL', 0.55, 100],
    [430, 140, 24, 'COOLANT', 0.6, 150],
    [512, 138, 22, 'OIL °C', 0.5, 100],
    [430, 206, 20, 'HYD', 0.5, 1500],
    [512, 202, 20, 'CARB', 0.4, 150],
  ],
}
const observer: Dial[] = [
  [56, 56, 31, 'KNOTS', 0.53, 800],
  [140, 56, 31, 'ALT', 0.28, 10, 'altimeter'],
  [56, 139, 32, '', 0, 0, 'horizon'],
  [140, 139, 32, '', 0.14, 0, 'heading'],
  [281, 114, 86, '', 0, 0, 'scope'],
  [424, 59, 25, 'RANGE', 0.4, 100],
  [500, 59, 25, 'AZ', 0.67, 60],
  [456, 144, 36, '', 0.67, 0, 'heading'],
]

type Pen = CanvasRenderingContext2D
const tau = 2 * Math.PI
const ivory = '#e9e3ca'
function disk(ctx: Pen, x: number, y: number, r: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.fill()
}
function label(ctx: Pen, text: string, x: number, y: number, size: number, color = ivory) {
  ctx.font = 'bold ' + size + 'px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}

export function face(ctx: Pen, [x, y, r, name, value, limit, kind = 'scale']: Dial, jet: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r / 40, r / 40)
  const shade = ctx.createRadialGradient(0, 6, 9, 0, 0, 36)
  shade.addColorStop(0, kind === 'scope' ? '#375d4a' : '#242625')
  shade.addColorStop(1, kind === 'scope' ? '#102720' : '#0a0c0e')
  disk(ctx, 0, 0, 36, shade)
  if (kind === 'scope') {
    // Faint graticule under the hood of the cathode-ray tube.
    ctx.strokeStyle = '#b8e4a866'
    ctx.lineWidth = 0.36
    for (let n = 1; n < 5; n++) {
      ctx.beginPath()
      ctx.arc(0, 0, n * 8, 0, tau)
      ctx.stroke()
    }
    for (let i = 0; i < 12; i++) {
      ctx.rotate(tau / 12)
      ctx.fillStyle = '#cef7bc80'
      ctx.fillRect(-0.14, -32, 0.28, 32)
    }
    for (let j = -15; j <= 15; j++) {
      ctx.fillStyle = '#b6ea9218'
      ctx.fillRect(-Math.sqrt(1000 - 4 * j * j), 2 * j, 2 * Math.sqrt(1000 - 4 * j * j), 0.34)
    }
  } else if (kind === 'oxygen') {
    // Flow monitor, with the striped flag visible through its window.
    disk(ctx, 0, 0, 30, '#686d69')
    disk(ctx, 0, 0, 27, '#111411')
    ctx.save()
    ctx.rotate(-0.3)
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = ivory
      ctx.fillRect(-18, i * 9 - 2, 36, 4)
    }
    ctx.restore()
  } else if (kind === 'duplex') {
    // The A-1 uses a single housing for fuel and lubricant pressure.
    label(ctx, name, 0, 0, 5)
    for (const s of [-1, 1]) {
      const head = s > 0 ? 'Öl' : 'Kraftst.'
      label(ctx, head, 0, s * 9, 5)
      for (let j = 0; j <= 10; j++) {
        const a = (j - 5) * 0.215
        if (j % 2 === 0) label(ctx, String(s > 0 ? j : j / 5), 23 * Math.sin(a), s * 23 * Math.cos(a), 4.8)
        ctx.save()
        ctx.rotate(-s * a)
        ctx.fillStyle = ivory
        ctx.fillRect(-0.45, s * 28, 0.9, s * 5)
        ctx.restore()
      }
      ctx.save()
      ctx.rotate(s > 0 ? -0.22 : -0.35)
      ctx.fillStyle = ivory
      ctx.fillRect(-0.7, s * 5, 1.4, s * 25)
      ctx.restore()
    }
  } else if (kind === 'horizon') {
    ctx.save()
    ctx.rotate(jet ? -0.29 : 0.24)
    disk(ctx, 0, 0, 27, jet ? '#6c4a31' : '#393b3b')
    ctx.beginPath()
    ctx.arc(0, 0, 27, Math.PI, tau)
    ctx.fillStyle = jet ? '#4c7284' : '#56646c'
    ctx.fill()
    ctx.fillStyle = ivory
    for (let i = -3; i <= 3; i++) {
      const n = i === 0 ? 27 : i % 2 ? 5 : 10
      ctx.fillRect(-n, 6 * i, 2 * n, 0.8)
    }
    ctx.restore()
    for (let n = -4; n <= 4; n++) {
      ctx.save()
      ctx.rotate((n * Math.PI) / 12)
      ctx.fillStyle = ivory
      ctx.fillRect(-0.65, -33, 1.3, n % 2 ? 3 : 6)
      ctx.restore()
    }
    ctx.fillStyle = '#f9b250'
    for (const s of [-1, 1]) ctx.fillRect(s * 7, 1, s * 14, 2)
    disk(ctx, 0, 2, 2, '#f9b250')
  } else if (kind === 'turn') {
    label(ctx, name, 0, -15, 6)
    label(ctx, 'L                 R', 0, -2, 7)
    ctx.strokeStyle = ivory
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(0, -16, 35, 0.29 * Math.PI, 0.71 * Math.PI)
    ctx.stroke()
    for (let i = -1; i <= 1; i++) ctx.fillRect(i * 13 - 1, 12 - i * i * 3, 2, 10)
    disk(ctx, 2, 19, 3.8, '#929688')
    ctx.rotate((value - 0.5) * 1.3)
    ctx.fillRect(-1, -10, 2, 17)
    ctx.fillRect(-14, 0, 28, 2.4)
  } else {
    const rose = kind === 'heading',
      climb = kind === 'climb'
    const clock = kind === 'clock'
    const circular = rose || clock || kind === 'altimeter'
    const n = rose ? 72 : clock ? 60 : climb ? (limit === 4 ? 40 : 60) : 50
    const angle = (t: number) =>
      rose
        ? (t - value) * tau
        : circular
          ? t * tau
          : climb
            ? (t - 0.5) * 5.56 - Math.PI / 2
            : (t - 0.5) * 5.46
    const start = (t: number) => {
      ctx.save()
      ctx.rotate(angle(t))
    }
    for (let i = 0; i <= (circular ? n - 1 : n); i++) {
      const t = i / n
      start(t)
      ctx.fillStyle = !circular && !climb && t > 0.88 ? '#da7556' : ivory
      const major = i % (rose ? 6 : 5) === 0
      ctx.fillRect(major ? -0.65 : -0.36, -33, major ? 1.3 : 0.72, major ? 6.6 : 3.1)
      if (major) {
        const cardinal = ['N', 'E', 'S', 'W'][i / 18]
        const number = rose
          ? cardinal || String(i / 2)
          : clock && i === 0
            ? '12'
            : String(+(limit * (climb ? Math.abs(1 - 2 * t) : t)).toFixed(1))
        ctx.translate(0, -22.3)
        if (!rose) ctx.rotate(-angle(t))
        label(ctx, number, 0, 0, number.length >= 4 ? 4.7 : 6.1)
      }
      ctx.restore()
    }
    if (rose) {
      ctx.fillStyle = '#f1c15e'
      ctx.fillRect(-1, -34, 2, 45)
      ctx.fillRect(-10, -2, 20, 2)
    } else {
      if (name === 'UP') {
        label(ctx, 'UP', 0, -9, 6)
        label(ctx, 'DOWN', 0, 10, 5.5)
      } else label(ctx, name, 0, 10, 5.6)
      if (kind === 'altimeter' || clock) {
        start(clock ? 0.76 : 0.18)
        ctx.fillRect(-1.7, -16, 3.4, 19)
        ctx.restore()
      }
      start(value)
      ctx.fillStyle = '#080906'
      ctx.fillRect(-0.1, -28, 3.2, 37)
      ctx.fillStyle = ivory
      ctx.beginPath()
      ctx.moveTo(0, -31)
      ctx.lineTo(1.7, -7)
      ctx.lineTo(1.7, 8)
      ctx.lineTo(-1.7, 8)
      ctx.lineTo(-1.7, -7)
      ctx.fill()
      disk(ctx, 0, 0, 4, '#080909')
      disk(ctx, 0, 0, 2, '#787668')
      ctx.restore()
    }
  }
  ctx.restore()
}

function surface(ctx: Pen, colour = false) {
  const t = new T.CanvasTexture(ctx.canvas)
  t.flipY = false
  t.anisotropy = 4
  if (colour) t.colorSpace = T.SRGBColorSpace
  return t
}

export function dashboard(parent: T.Group, service: Cockpit, rear = false): T.Group {
  const result = new T.Group()
  result.name = rear ? 'Rear instrument panel' : 'Instrument panel'
  parent.add(result)
  const [w, h] = dimensions[service]
  const jet = isJet(service)
  const dials = rear && jet ? observer : layouts[service]
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const steel = paint('#acaaa0', 0.41, 0.7),
    rubber = paint('#1c1b19', 0.54, 0.12),
    red = paint('#ad3423', 0.34, 0.31)
  steel.name = 'Fascia hardware'
  rubber.name = 'Selector grips'
  red.name = 'Red indicator'
  function layer() {
    const canvas = document.createElement('canvas')
    canvas.width = w * 3
    canvas.height = h * 3
    const ctx = canvas.getContext('2d')!
    ctx.scale(3, 3)
    return ctx
  }
  const c = layer(),
    finish = layer()
  let seed = 812
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  c.fillStyle = {
    raf: '#27292a',
    luftwaffe: '#49504e',
    vvs: '#555c5b',
    usaf: '#454b4d',
    vpaf: '#3f4545',
    bf109: '#393d3c',
    bf110: '#3c403f',
    fw190: '#393d3c',
    p51: '#2a2c2b',
    p38: '#242626',
  }[service]
  c.fillRect(0, 0, w, h)
  finish.fillStyle = '#75ad36'
  finish.fillRect(0, 0, w, h)
  const at = (x: number, y: number, d: number): P => [d, h / 2 - y, w / 2 - x]
  function screw(x: number, y: number, r = 2.3) {
    c.save()
    c.translate(x, y)
    c.rotate(rand() * Math.PI)
    disk(c, 0, 0, r + 1, '#0c0d0e')
    disk(c, 0, 0, r, '#aba594')
    disk(c, 0, 0.5, r - 0.6, '#696957')
    c.fillStyle = '#131516'
    c.fillRect(-r, -0.46, 2 * r, 0.92)
    c.restore()
    disk(finish, x, y, r, '#bb769d')
  }
  // Jewel pilot lamps with a broad mounting flange and domed lens.
  const amber = paint('#ca8336', 0.23, 0.12),
    green = paint('#477659', 0.23, 0.12)
  amber.name = 'Amber indicator'
  green.name = 'Green indicator'
  function light(x: number, y: number, material: T.Material) {
    disk(c, x, y, 6.6, '#151616')
    rod(at(x, y, 0.1), at(x, y, 3), 5.9, steel, 4.8, 14)
    rod(at(x, y, 3), at(x, y, 4.8), 4.4, material, 3.8, 14)
    rod(at(x, y, 4.8), at(x, y, 6), 3.8, material, 1.3, 14)
  }
  function plate(x: number, y: number, width: number, height: number, color = '#242727') {
    c.fillStyle = '#0f1113'
    c.fillRect(x - 1, y - 1, width + 2, height + 2)
    c.fillStyle = color
    c.fillRect(x, y, width, height)
    c.fillStyle = '#babcb665'
    c.fillRect(x, y, width, 0.65)
    finish.fillStyle = '#939e40'
    finish.fillRect(x, y, width, height)
    for (const dx of [5, width - 5]) for (const dy of [5, height - 5]) screw(x + dx, y + dy)
  }
  for (const x of [6, w - 6]) for (const y of [7, h * 0.46, h - 7]) screw(x, y, 3)
  if (service === 'raf') {
    plate(119, 11, 274, 190, '#333635')
    plate(21, 88, 67, 36)
    label(c, 'UP', 54, 98, 7, '#d7846a')
    label(c, 'DOWN', 54, 115, 7, '#79bb80')
    light(97, 38, red)
    light(97, 59, green)
    plate(398, 82, 45, 95, '#674f3d')
    for (let i = 0; i < 3; i++) label(c, ['FUEL', 'PUMP', 'OIL'][i], 421, 99 + i * 29, 6)
  } else if (service === 'vpaf') {
    plate(14, 9, 172, 210)
    plate(192, 9, 136, 210)
    plate(334, 9, 172, 210)
    label(c, 'Р П - 2 1', 260, 16, 6)
    for (const [j, material] of [red, amber, green].entries()) light(362 + 30 * j, 198, material)
  } else if (jet) {
    plate(14, 9, rear ? 171 : 184, 190)
    plate(rear ? 186 : 203, 9, rear ? 190 : 149, 193)
    plate(rear ? 383 : 359, 9, rear ? 167 : 191, 193)
    if (rear) {
      label(c, 'R A D A R', 281, 19, 6)
      for (const [j, name] of ['STBY', 'XMIT', 'TEST', 'COOL'].entries()) {
        const x = 38 + j * 42
        light(x, 185, [amber, green, red, amber][j])
        label(c, name, x + 16, 185, 5)
      }
      for (const [j, name] of ['UHF', 'IFF', 'NAV', 'AUX'].entries()) {
        const x = 515,
          y = 111 + j * 24
        light(x, y, j === 2 ? amber : green)
        label(c, name, x + 18, y, 5)
      }
    } else label(c, 'S C O P E', 272, 20, 6)
  } else if (service === 'bf110') {
    plate(12, 9, 312, 239, '#323837')
    plate(331, 9, 350, 239, '#393e3d')
    for (const [j, material] of [green, red, green].entries()) light(160 + j * 32, 212, material)
    for (const x of [376, 535]) {
      label(c, 'L', x, 94, 6)
      label(c, 'R', x + 79, 94, 6)
    }
  } else if (service === 'bf109') {
    plate(14, 8, 356, 190, '#303433')
    plate(384, 8, w - 396, h - 38)
    for (const [j, material] of [red, amber, green].entries()) light(410 + 44 * j, h - 46, material)
  } else if (service === 'fw190') {
    // Upper casting with a single four-window ammunition counter to
    // the left of the offset Revi. The clock sits on its right.
    const facet = (points: number[][], color: string) => {
      for (const brush of [c, finish]) {
        brush.beginPath()
        for (const [x, y] of points) brush.lineTo(x, y)
        brush.closePath()
        brush.fillStyle = brush === c ? color : '#929b45'
        brush.fill()
      }
      c.lineWidth = 1.6
      c.strokeStyle = '#151716'
      c.stroke()
    }
    facet(
      [
        [68, 59],
        [111, 3],
        [448, 3],
        [487, 59],
      ],
      '#2c302f',
    )
    plate(143, 5, 111, 51, '#343835')
    for (const x of [161, 183, 213, 235]) {
      c.fillStyle = '#0c0d0d'
      c.fillRect(x - 5, 13, 10, 37)
      c.fillStyle = ivory
      c.fillRect(x - 2.5, 17, 5, 31)
      for (let j = 0; j < 9; j++) {
        c.fillStyle = j < 7 ? ivory : '#b9483a'
        c.fillRect(x - 12, 16 + j * 4, j % 2 ? 4 : 6, 0.85)
      }
      screw(x, 9, 1.85)
    }
    plate(282, 5, 74, 51)
    light(319, 45, red)
    // Raised central bank with the two outer scales set lower.
    facet(
      [
        [6, 146],
        [68, 61],
        [487, 61],
        [554, 146],
        [529, 187],
        [412, 151],
        [148, 151],
        [31, 187],
      ],
      '#303433',
    )
    for (const [x, y] of [
      [85, 73],
      [476, 73],
      [19, 147],
      [541, 147],
    ])
      screw(x, y)
    plate(46, 81, 27, 11)
    label(c, 'Stau', 59, 86, 5)
    // The lower board leaves knee clearance beneath the pressure and
    // fuel groups. The separate magneto and radio switches are on the
    // consoles. No outer MG FF counter is fitted on this aircraft.
    facet(
      [
        [6, 188],
        [94, 188],
        [122, 162],
        [444, 162],
        [460, 188],
        [554, 188],
        [554, 291],
        [478, 291],
        [438, 239],
        [112, 239],
        [83, 291],
        [6, 291],
      ],
      '#333735',
    )
    plate(110, 170, 338, 66)
    label(c, 'Rest', 262, 188, 7)
    light(288, 188, red)
    plate(259, 203, 42, 23)
    for (const x of [270, 291]) light(x, 214, green)
    plate(18, 204, 67, 45)
    label(c, 'Fahrwerk', 51, 215, 7)
    rod(at(51, 233, 0), at(51, 233, 15), 11, rubber, 10, 18)
    label(c, 'Brandhahn', 52, 261, 8)
    rod(at(35, 278, 2), at(68, 278, 3), 5, steel)
    rod(at(48, 278, 4), at(63, 278, 12), 6, red)
    label(c, 'Vorn', 522, 203, 7)
    rod(at(535, 215, 0), at(535, 215, 12), 7, steel, 6, 6)
    rod(at(535, 215, 11), at(535, 211, 24), 2, rubber)
    label(c, 'Hinten', 522, 229, 7)
    label(c, 'O₂', 545, 268, 9)
  } else if (service === 'p38') {
    plate(14, 8, 309, 265, '#313333')
    plate(326, 8, 241, 265)
    label(c, 'LEFT', 367, 26, 8)
    label(c, 'RIGHT', 440, 26, 8)
    label(c, 'ALLISON', 507, 41, 7)
    label(c, 'V-1710', 507, 53, 7)
    for (const [j, material] of [red, amber, green].entries()) light(164 + j * 32, 238, material)
    label(c, 'LANDING GEAR', 196, 259, 7)
    for (const x of [269, 300]) {
      c.fillStyle = '#b8b49f'
      c.fillRect(x - 11, 232, 22, 32)
      for (let k = 0; k < 6; k++) {
        c.fillStyle = '#57544d'
        c.fillRect(x - 9, 235 + 4.4 * k, 18, 0.8)
      }
    }
  } else {
    const x = service === 'vvs' ? 408 : 374
    plate(16, 8, x - 37, h - 79, service === 'vvs' ? '#333938' : '#3b3e40')
    plate(x, 8, w - x - 11, h - 38)
    for (const [j, material] of [red, amber, green].entries()) light(x + 42 + 48 * j, h - 40, material)
  }
  // Selector caps, toggle shafts and hex nuts along the bottom strip.
  const legend = {
    raf: ['LIGHTS', 'MAG 1', 'MAG 2', 'FUEL', 'PITOT', 'RADIO'],
    luftwaffe: ['Licht', 'Zündung', 'Funk', 'Heizung', 'Pumpe', 'Netz'],
    vvs: ['СВЕТ', 'МАГН.', 'ПУСК', 'СЕТЬ', 'РАДИО', 'ФАРА'],
    usaf: rear
      ? ['POWER', 'GAIN', 'RANGE', 'FILTER', 'MODE', 'TEST']
      : ['INST', 'OXY', 'LIGHTS', 'TEST', 'PANEL', 'FUEL'],
    vpaf: ['ПВД', 'КИСЛ.', 'СВЕТ', 'ФОРСАЖ', 'РЛС', 'ТОПЛ.'],
    bf110: ['Zündung 1', 'Zündung 2', 'Funk', 'Pitot', 'Kraftstoff', 'Netz'],
    bf109: ['Zündung', 'Licht', 'Funk', 'Pitot', 'Pumpe', 'Netz'],
    fw190: [],
    p38: ['IGN L', 'IGN R', 'BATTERY', 'GEN L', 'GEN R', 'LIGHTS'],
    p51: ['IGNITION', 'BATTERY', 'GEN', 'GUNS', 'LIGHTS', 'PITOT'],
  }[service]
  const strip = jet || service === 'p38' || service === 'bf110' ? w - 32 : service === 'raf' ? 308 : 350
  const left = service === 'raf' ? 88 : 16
  const top = service === 'raf' ? 207 : service === 'p38' ? 267 : h - 58
  if (legend.length) plate(left, top, strip, h - top - 7)
  for (const [i, name] of legend.entries()) {
    const x = left + ((i + 0.5) * strip) / 6,
      y = top + (h - top) * 0.56
    label(c, name, x, top + 9, 6)
    const knob = jet ? i === 1 || i === 2 || i === 4 : i === 0
    const radius = knob ? 10 : 6
    disk(c, x, y, radius + 2, '#111313')
    rod(at(x, y, 0.1), at(x, y, 3), radius, steel, radius - 0.6, knob ? 22 : 6)
    if (knob) {
      rod(at(x, y, 3), at(x, y, 17), 10, rubber, 9, 18)
      rod(at(x, y - 7, 17), at(x, y - 0.8, 17), 1, steel, 1, 6)
    } else {
      const dy = i % 3 ? -5 : 5
      rod(at(x, y, 3), at(x, y + dy, 17), 2.6, steel, 1.7, 9)
      rod(at(x, y + dy, 16), at(x, y + 1.4 * dy, 21), 3.3, i === 3 ? red : rubber, 3, 9)
    }
  }
  const map = surface(c, true),
    relief = surface(finish)
  const enamel = new T.MeshStandardMaterial({
    name: 'Engraved instrument fascia',
    map,
    roughnessMap: relief,
    metalnessMap: relief,
    bumpMap: relief,
    bumpScale: 0.042,
    metalness: 1,
    roughness: 1,
  })
  const glass = new T.MeshPhysicalMaterial({
    name: 'Instrument glass',
    map,
    roughness: 0.22,
    clearcoat: 0.4,
    clearcoatRoughness: 0.14,
  })
  mesh(
    grid(32, 16, (u, v) => [...at(w * u, h * v, 0), u, v], true),
    enamel,
  )
  for (const dial of dials) {
    const [x, y, r, , , , kind] = dial
    const scope = kind === 'scope'
    const rise = scope ? 23 : 8
    for (const a of [-1, 1])
      for (const b of [-1, 1]) screw(x + a * (r * 0.78), y + b * (r * 0.78), r > 30 ? 2.45 : 1.75)
    // The paint runs over the chamfer onto the inner lip. A narrow bright
    // ring on the exposed edge simulates wear through to the underlying alloy.
    disk(c, x, y, r + 1.4, '#121315')
    disk(c, x, y, r, '#43433d')
    disk(c, x, y, r - 0.75, '#1c1e20')
    disk(c, x, y, r * 0.927, '#73756e')
    disk(c, x, y, r * 0.909, '#1b1d1c')
    disk(finish, x, y, r, '#80705e')
    disk(finish, x, y, r * 0.935, '#8268bc')
    disk(finish, x, y, r * 0.9, '#80a04e')
    face(c, dial, jet)
    const lip = [
      [0.855, 1.1],
      [0.876, rise - 1],
      [0.9, rise],
      [0.95, rise],
      [0.987, rise - 1.6],
      [1.003, -0.2],
    ]
    const segments = scope ? 48 : r > 28 ? 32 : 22
    const point = (u: number, scale: number, d: number): [number, number, number, number, number] => {
      const a = x + r * scale * Math.cos(tau * u),
        b = y + r * scale * Math.sin(tau * u)
      return [...at(a, b, d), a / w, b / h]
    }
    mesh(
      grid(segments, lip.length - 1, (u, v) => {
        const [radius, d] = lip[Math.round(v * (lip.length - 1))]
        return point(u, radius, d)
      }),
      enamel,
    )
    mesh(
      grid(segments, 3, (u, v) => point(u, 0.0001 + v * 0.872, 2.5 + (1 - v * v) * (scope ? 3 : 1.2))),
      glass,
    )
  }
  // Pigment, roughness and height share the same small nicks in the paint.
  const width = c.canvas.width,
    height = c.canvas.height
  const colour = c.getImageData(0, 0, width, height),
    mask = finish.getImageData(0, 0, width, height)
  for (let i = 0; i < colour.data.length; i += 4) {
    const grain = rand() - 0.5
    const worn = rand() < 0.0012
    const lift = worn ? 67 : grain * 12
    for (let j = 0; j < 3; j++) colour.data[i + j] += lift
    mask.data[i] += worn ? -38 : grain * 14
    mask.data[i + 1] += worn ? -62 : grain * 23
    if (worn) mask.data[i + 2] = 193
  }
  c.putImageData(colour, 0, 0)
  finish.putImageData(mask, 0, 0)
  assemble(result, parts)
  return result
}
