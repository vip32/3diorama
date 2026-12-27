import { lacquer, enamel } from './uh1hPaint'
import { deposit, runback } from './weathering'

type Sheet = ReturnType<typeof lacquer>
const ink = '#20211e'
const chalk = '#e9e5d8'
const red = '#b2432e'

// The boom, pylon, 42° gearbox and overlapping drive fairings share the
// side elevation. Carry the soot, fasteners and colours across their joins.
export function tailUV(x: number, y: number): [number, number] {
  return [(x - 6.5) / 6.4, (3.25 - y) / 2.45]
}

// Fit the 237 and the light patch below it to Bob Forringer's D Troop
// formation photo. The split in the cavalry guidon and the warmer hue
// above the white are clearer on Jack Nemeyer's 217, 224 and 237 prints.
function markings(p: Sheet, s: number, identified: boolean) {
  const { c, text, path } = p
  c.save()
  c.translate(1.345, 1.828)
  c.rotate(-0.057)
  text('UNITED STATES ARMY', 0, 0.081, 0.158, ink, 0.899, s < 0)
  c.restore()

  // The arrow points towards the rotor on both sides. Only the text flips.
  path(red, 'M3.714 1.493l.572 -.033 -.003 -.035 .118 .079 -.107 .093 -.003 -.033 -.571 .035Z')
  c.save()
  c.translate(4.015, 1.528)
  c.rotate(-0.057)
  text('DANGER', 0, 0.028, 0.061, '#381f1c', 0.978, s < 0)
  c.restore()

  if (!identified) return
  // Small red-over-white cavalry guidon below the large tactical number.
  path('#28251dcf', 'M5.043 1.01H5.410L5.318 1.105L5.410 1.20H5.043Z')
  path('#9f3426', 'M5.053 1.02H5.387L5.303 1.105H5.053Z')
  path(chalk, 'M5.053 1.105H5.303L5.387 1.19H5.053Z')
  c.save()
  c.translate(5.435, 0.845)
  c.scale(s, 1)
  c.font = 'bold 100px Arial, sans-serif'
  c.textAlign = 'center'
  c.scale(0.00245, 0.00277)
  c.lineWidth = 7
  c.strokeStyle = '#242218'
  c.strokeText('237', 0, 34)
  c.fillStyle = chalk
  c.fillText('237', 0, 34)
  c.restore()
}

export function boomPaint(s: number, identified = true) {
  const p = lacquer(6.4, 2.45, 410, 16237 + s)
  const { joint, rivets, rect, line, profile, wear, random } = p
  const frames = [0.107, 0.55, 0.99, 1.43, 1.87, 2.31, 2.75, 3.19, 3.63, 4.07, 4.51, 4.94]
  const top = (x: number) => 1.358 - 0.017 * (x - 0.07)
  const bottom = (x: number) => 2.322 - 0.129 * (x - 0.07)
  // Shrinking bays between frames and rows of flush rivets at the longerons.
  profile.panels(frames, [1.34, 1.59, 1.83, 2.065, 2.32], 0.65)
  for (const [i, x] of frames.entries()) {
    if (i % 3 === 0 || i === frames.length - 1) joint(x, top(x), x, bottom(x), 0.003)
    else rivets(x, top(x), x, bottom(x), 0.033, 0.0035)
  }
  for (const k of [0.09, 0.27, 0.71, 0.89]) {
    const v = (x: number) => top(x) * (1 - k) + bottom(x) * k
    rivets(0.13, v(0.13), 4.94, v(4.94), 0.038, 0.0037)
  }
  for (const x of [0.204, 1.614, 3.024, 4.434]) {
    joint(x, top(x) - 0.141, x, top(x) + 0.018)
    rivets(x + 0.03, top(x) - 0.135, x + 0.03, top(x), 0.045)
    runback(p, x, top(x) - 0.043, 0.29, 0.041)
  }
  joint(0.07, top(0.07) + 0.012, 4.61, top(4.61) + 0.012)
  for (let i = 0; i < 38; i++) {
    const x = 0.187 + i * 0.115
    rect('#28291f', x, top(x) - 0.024, 0.043, 0.012)
    line('#91927e', x + 0.005, top(x) - 0.019, x + 0.039, top(x) - 0.021)
    if (i % 3 === 0) wear(x, top(x) - 0.025, 0.65)
  }
  joint(4.701, 1.162, 5.866, 0.182)
  joint(5.799, 0.243, 6.28, 0.245)
  joint(5.03, 1.326, 5.531, 1.312)
  rivets(4.946, 1.06, 5.819, 0.335, 0.041)
  rivets(5.354, 1.42, 6.241, 0.348, 0.037)
  rivets(5.516, 1.287, 6.22, 0.424, 0.037)
  for (let i = 0; i < 4; i++) {
    const x = 4.965 + i * 0.248,
      y = 0.921 - i * 0.207
    rivets(x, y, x + 0.376, y + 0.28, 0.04, 0.0035)
  }
  profile.bruises(4.83, 0.84, 0.77, 0.58, 8)
  for (const [x, y] of [
    [4.01, 1.673],
    [4.481, 1.646],
    [3.015, 1.694],
  ]) {
    p.disk('#272820', x, y, 0.054)
    p.disk('#67684e', x, y, 0.048)
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3
      p.disk('#20241f', x + 0.041 * Math.sin(t), y + 0.041 * Math.cos(t), 0.0035)
      wear(x + random() * 0.03, y + 0.02, 0.58)
    }
    runback(p, x + 0.03, y, 0.264, 0.044)
  }
  markings(p, s, identified)
  // T53 exhaust plume hugs the drive covers. The tailcone and fin
  // leading edge weather in the same aircraft coordinates as the boom.
  deposit(
    p,
    s,
    [
      [6.545, 1.18, 0.116, 0],
      [6.985, 1.193, 0.235, 0.41],
      [8.52, 1.18, 0.345, 0.32],
      [10.82, 1.145, 0.37, 0.37],
      [11.235, 1.106, 0.382, 0.34],
      [11.946, 0.964, 0.437, 0.137],
      [12.69, 0.89, 0.468, 0],
    ],
    { offset: 6.5, colour: [33, 30, 26] },
  )
  deposit(
    p,
    s,
    [
      [6.54, 2.29, 0.126, 0],
      [6.79, 2.228, 0.205, 0.196],
      [9.47, 1.888, 0.171, 0.155],
      [11.62, 1.623, 0.122, 0],
    ],
    { kind: 'grime', offset: 6.5, colour: [111, 75, 47] },
  )
  for (let i = 0; i < 46; i++) {
    const x = 4.423 + random() * 1.34
    wear(x, 1.123 - (x - 4.454) * 0.82 + random() * 0.034, 0.59)
  }
  return enamel(p, s > 0 ? 'Port boom, pylon and drive cover' : 'Starboard boom, pylon and drive cover')
}

export function elevatorPaint(upper: boolean) {
  const p = lacquer(0.84, 1.45, 510, 68237 + Number(upper), upper ? '#c87632' : undefined)
  const ribs = [0.28, 0.435, 0.665, 0.895, 1.125, 1.355, 1.403]
  p.profile.ribs(
    () => 0.15,
    () => 0.772,
    ribs,
    0.67,
    true,
  )
  p.joint(0.167, 0.249, 0.167, 1.404)
  p.joint(0.751, 0.246, 0.751, 1.416)
  p.joint(0.04, 1.394, 0.789, 1.394)
  for (const z of ribs) {
    p.rivets(0.065, z, 0.181, z, 0.029, 0.0037)
    p.line('#3d312126', 0.179, z, 0.749, z, 0.012)
    p.line('#e2c47c4d', 0.179, z + 0.005, 0.749, z + 0.005, 0.003)
  }
  for (let i = 0; i < 84; i++) p.wear(0.027 + 0.04 * p.random(), 0.288 + 1.12 * p.random(), 0.72)
  return enamel(p, upper ? 'Elevator identification paint' : 'Elevator underside')
}
