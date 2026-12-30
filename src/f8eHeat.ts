import { sheet } from './paint'

// One developed sheet per circumference. The tint passes through grey-blue
// and brown oxide into the paler, scoured metal on the hot side of the flaps.
// Vary both the reflectivity and the colour, including the long gas streaks.
export function hotMetal(section: 'liner' | 'flap' | 'shroud') {
  const liner = section === 'liner',
    flap = section === 'flap'
  const length = liner ? 1.651 : flap ? 0.345 : 0.32
  const wrap = flap ? 2.36 : liner ? 2.92 : 3.14
  const count = flap ? 8 : 24
  const p = sheet(length, wrap, liner ? 252 : 416, 5720 + count + (liner ? 1 : 0))
  const { c, metal, random, rect, line } = p
  function tint(ctx: CanvasRenderingContext2D, colours: string[]) {
    const g = ctx.createLinearGradient(0, 0, length, 0)
    colours.forEach((value, i) => g.addColorStop(i / (colours.length - 1), value))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, length, wrap)
  }
  tint(
    c,
    liner
      ? ['#292928', '#47413e', '#504944', '#5a5147', '#625957']
      : flap
        ? ['#554c45', '#846956', '#afa08d', '#b2a292', '#8c7265', '#95877b']
        : ['#696263', '#5c5a62', '#5f5c5c', '#84695a', '#574d4a', '#847a72'],
  )
  tint(
    metal,
    liner
      ? ['#80be52', '#80a06a', '#808778']
      : flap
        ? ['#809678', '#807e88', '#809c6b', '#8062a6']
        : ['#805ab8', '#80669b', '#80769f', '#8057ba'],
  )
  for (let i = 0; i < count; i++) {
    const y = (wrap * i) / count
    rect(random() > 0.5 ? '#bcb7aa22' : '#23181221', 0, y, length, wrap / count)
    line('#231e1a51', 0, y, length, y, flap ? 0.011 : 0.004)
    line('#d8d6c333', 0, y + 0.006, length, y + 0.006, 0.003)
  }
  for (let i = 0; i < 1300; i++) {
    const x = random() * length,
      y = random() * wrap
    const l = length * (0.02 + random() ** 3 * 0.68)
    line(random() > 0.51 ? '#e1d6b92a' : '#140f1430', x, y, x + l, y + 0.0015, 0.0007 + 0.003 * random())
  }
  if (liner) {
    // Cooling perforations on both sides of each transverse overlap.
    for (let i = 0; i < 8; i++) {
      const x = 0.235 + 0.162 * i
      for (let j = 0; j < 144; j++) {
        const y = ((j + 0.5) * wrap) / 144
        p.disk('#141417', x - 0.017, y, 0.0041)
        p.disk('#100f12', x + 0.019, y + 0.009, 0.0041)
      }
    }
  }
  p.layer('exhaustSoot', () => {
    for (let i = 0; i < 550; i++) {
      const x = random() * length
      p.stain(
        x,
        random() * wrap,
        0.01 + random() ** 2 * length * 0.44,
        0.003 + 0.028 * random(),
        i % 4 ? '#211a1559' : '#c49b774f',
      )
    }
  })
  const m = p.finish(0.125)
  m.clearcoat = 0
  m.name = liner ? 'J57 perforated liner' : flap ? 'J57 nozzle flaps' : 'J57 outer heat shields'
  return m
}
