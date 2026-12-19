import * as T from 'three'
import { paint, workshop } from './geometry'

// Artwork in panel coordinates, shared by the interactive aircraft and the GLB.
// The six central flight instruments are grouped on a raised black panel.
export function instruments(parent: T.Group) {
  const panel = new T.Group()
  panel.name = 'Instrument panel and reflector sight'
  parent.add(panel)
  const { mesh, rod, block, tube, oval } = workshop(panel)
  const black = paint('#151718', 0.52, 0.23),
    steel = paint('#91938c', 0.4, 0.74),
    liner = paint('#454b39', 0.53, 0.1)
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 768
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#18191b'
  ctx.fillRect(0, 0, 1536, 768)
  ctx.scale(3, 3)
  ctx.strokeStyle = '#444447'
  ctx.strokeRect(126, 17, 260, 184)
  ctx.fillStyle = '#292a2b'
  ctx.fillRect(127, 18, 258, 182)
  const gauges: [number, number, number, string, number][] = [
    [173, 66, 35, 'KNOTS', 0.37],
    [256, 66, 36, '', 0.04],
    [338, 66, 33, 'CLIMB', 0.17],
    [173, 153, 34, 'ALT', 0.63],
    [256, 153, 35, 'DIRECTION', 0.79],
    [338, 153, 34, 'TURN', 0.42],
    [80, 73, 28, 'OXYGEN', 0.13],
    [46, 144, 26, 'FUEL', 0.45],
    [100, 143, 21, 'VOLTS', 0.75],
    [429, 67, 26, 'RPM', 0.61],
    [479, 111, 21, 'BOOST', 0.29],
    [422, 134, 25, 'OIL', 0.74],
    [483, 174, 19, 'TEMP', 0.19],
    [420, 195, 18, 'FUEL', 0.41],
  ]
  function ring(r: number, color: string) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
  }
  for (const [x, y, r, label, value] of gauges) {
    ctx.save()
    ctx.translate(x, y)
    ring(r + 2, '#777872')
    ring(r + 1, '#111112')
    ring(r - 2, '#2c3030')
    ring(r - 3, '#0e0e0f')
    ctx.font = 'bold 5px sans-serif'
    ctx.textAlign = 'center'
    if (!label) {
      ctx.save()
      ctx.rotate(-0.16)
      ctx.fillStyle = '#52616d'
      ctx.beginPath()
      ctx.arc(0, 0, r - 4, Math.PI, 2 * Math.PI)
      ctx.fill()
      ctx.fillStyle = '#efebcb'
      ctx.fillRect(-r + 5, -1, 2 * r - 10, 2)
      ctx.restore()
    }
    for (let i = 0; i < 50; i++) {
      ctx.save()
      ctx.rotate(i * 0.113 - 2.77)
      ctx.fillStyle = i > 43 && label === 'RPM' ? '#b84033' : '#e5e0c3'
      ctx.fillRect(-0.65, 4 - r, 1.3, i % 5 === 0 ? 6 : 3)
      if (i % 5 === 0 && label) ctx.fillText(String(i / 5), 0, 16 - r)
      ctx.restore()
    }
    ctx.fillStyle = '#d5d3c7'
    ctx.fillText(label, 0, r * 0.31)
    ctx.rotate(5.54 * value - 2.77)
    ctx.fillRect(-1.15, 7 - r, 2.3, r - 1)
    ring(3, '#92907b')
    ctx.restore()
    const Y = 0.425 - y * 0.001,
      Z = 0.256 - x * 0.001
    mesh(new T.TorusGeometry((r + 1) * 0.001, 0.0027, 6, 32), black, [3.965, Y, Z]).rotation.y = Math.PI / 2
  }
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  map.colorSpace = T.SRGBColorSpace
  const face = new T.PlaneGeometry(0.512, 0.256)
  // V down, viewed from the seat along the negative X axis.
  const uv = face.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
  mesh(
    face,
    new T.MeshStandardMaterial({ map, roughness: 0.48, metalness: 0.18 }),
    [3.962, 0.297, 0],
  ).rotation.y = Math.PI / 2
  block([3.876, 0.292, 0], [0.17, 0.264, 0.516], black, 0.018)
  for (const s of [-1, 1]) {
    tube(
      [
        [3.918, 0.422, 0],
        [3.92, 0.427, s * 0.139],
        [3.94, 0.399, s * 0.218],
        [3.954, 0.319, s * 0.268],
      ],
      0.011,
      black,
    )
    for (let i = 0; i < 4; i++) {
      const z = s * (0.088 + i * 0.03)
      rod([3.963, 0.2, z], [3.974, 0.207, z], 0.0053, steel, 0.0031, 10)
      oval([3.976, 0.207, z], [0.005, 0.005, 0.006], black)
    }
    block([4.226, 0.202, s * 0.274], [0.432, 0.092, 0.041], liner)
    rod([4.055, 0.277, 0.268 * s], [4.418, 0.277, 0.27 * s], 0.006, black)
    tube(
      [
        [3.934, 0.288, 0.245 * s],
        [4.095, 0.272, 0.252 * s],
        [4.336, 0.24, 0.247 * s],
      ],
      0.0054,
      steel,
    )
    rod([3.915, 0.411, 0.043 * s], [3.948, 0.491, 0.047 * s], 0.007, liner)
  }
  // Spade grip and port throttle quadrant.
  rod([4.031, 0.126, 0], [4.061, 0.196, 0], 0.014, liner)
  mesh(new T.TorusGeometry(0.051, 0.008, 8, 36), black, [4.061, 0.229, 0]).rotation.y = Math.PI / 2
  block([4.063, 0.279, 0], [0.026, 0.018, 0.036], black)
  rod([4.074, 0.28, 0], [4.081, 0.28, 0], 0.007, paint('#a43216'))
  block([4.117, 0.181, 0.224], [0.15, 0.049, 0.043], black)
  rod([4.137, 0.167, 0.223], [4.087, 0.232, 0.221], 0.0055, steel)
  rod([4.087, 0.232, 0.22], [4.087, 0.232, 0.183], 0.011, black)
  block([3.925, 0.44, 0], [0.096, 0.084, 0.085], black)
  rod([3.924, 0.478, 0], [3.924, 0.488, 0], 0.033, steel)
  rod([3.924, 0.488, 0], [3.924, 0.49, 0], 0.029, paint('#4c6048', 0.16, 0.65))
  for (const s of [-1, 1]) rod([3.96, 0.475, 0.051 * s], [3.945, 0.58, 0.051 * s], 0.0035, black)
  block(
    [3.955, 0.532, 0],
    [0.005, 0.102, 0.107],
    new T.MeshPhysicalMaterial({
      transparent: true,
      opacity: 0.32,
      roughness: 0.11,
      metalness: 0.5,
      color: '#99bcad',
      depthWrite: false,
    }),
    0.002,
  ).rotation.z = 0.15
}
