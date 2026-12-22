import * as T from 'three'

function radicalInverse(i: number, base: number) {
  let x = 0
  for (let scale = 1 / base; i; scale /= base) {
    x += (i % base) * scale
    i = Math.floor(i / base)
  }
  return x
}

// Opposite pairs give an exactly centred pupil and solar disc even if an
// exposure stops early. Each dimension has its own low-discrepancy sequence.
export function exposureSample(index: number, count: number, last = index + 1 === count) {
  const pair = 1 + Math.floor(index / 2)
  const sign = index % 2 ? -1 : 1
  const angle = 2 * Math.PI * radicalInverse(pair, 5)
  const r = sign * Math.sqrt(radicalInverse(pair, 7))
  const sun = new T.Vector2(Math.cos(angle), Math.sin(angle)).multiplyScalar(r)
  // Sample an eight-bladed aperture as eight equal-area triangles.
  const sector = 8 * ((pair * 0.618033988749895) % 1)
  const a = (Math.floor(sector) * Math.PI) / 4
  const b = a + Math.PI / 4
  const aperture = new T.Vector2(Math.cos(a), Math.sin(a))
    .lerp(new T.Vector2(Math.cos(b), Math.sin(b)), sector % 1)
    .multiplyScalar(sign * Math.sqrt((pair * 0.754877666246693) % 1))
  return {
    index,
    count,
    last,
    aperture,
    // At infinity the off-axis projection already shifts the scene along
    // the aperture vector. A perpendicular shift adds blur without undoing it.
    plate: new T.Vector2(-aperture.y, aperture.x),
    sun,
    pixel: new T.Vector2(radicalInverse(pair, 2) - 0.5, radicalInverse(pair, 3) - 0.5).multiplyScalar(sign),
    shutter: sign * (((pair * 0.414213562373095) % 1) - 0.5),
    cloud: radicalInverse(index + 1, 2),
    contact: Math.PI * ((0.38196601125 * index) % 1),
  }
}

export type ExposureSample = ReturnType<typeof exposureSample>

// The camera translates in the pupil plane. Off-axis projection exactly
// compensates for that translation at the chosen focus depth. Preserve the
// existing crop, including asymmetric offsets from the controls panel.
export function sampleCamera(
  camera: T.PerspectiveCamera,
  sample: ExposureSample,
  width: number,
  height: number,
  focus: number,
  focalMM: number,
  fStop: number,
  software: boolean,
) {
  const eye = camera.clone()
  const e = eye.projectionMatrix.elements
  const f = focalMM / 1000
  const distance = Math.max(focus, f + 0.12)
  const pupil = ((f / (2 * fStop)) * distance) / (distance - f)
  // Extremely close focus can put the background hundreds of pixels out
  // of focus. Bound the displacement to the area resolved by this exposure
  // and let the residual depth-aware filter handle the rest.
  const limit = Math.min(0.019 * height, software ? 1 : 3 * Math.sqrt(sample.count))
  const radius = Math.min(pupil, (2 * distance * limit) / (e[5] * height))
  const x = sample.aperture.x * radius,
    y = sample.aperture.y * radius
  eye.translateX(x)
  eye.translateY(y)
  e[8] -= (e[0] * x) / distance + (2 * sample.pixel.x) / width
  e[9] -= (e[5] * y) / distance + (2 * sample.pixel.y) / height
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  eye.updateMatrixWorld()
  return { eye, residual: pupil ? Math.sqrt(Math.max(1 / sample.count, 1 - (radius / pupil) ** 2)) : 0 }
}

// Convert the existing filter setting back to a resolution-independent
// angle. The solar radius is the lower bound even with softness at zero.
export function sunCone(radius: number, size: number) {
  return T.MathUtils.degToRad(0.27 + (0.065 * radius * 2048) / size)
}

// Tighten the shadow map around visible receivers. Casters outside the
// taking camera remain in the light frustum along the full sun ray.
export function sampleSun(
  sun: T.DirectionalLight,
  sample: ExposureSample,
  camera: T.PerspectiveCamera,
  outline: T.Vector3[],
  pose: T.Quaternion,
) {
  const shadow = sun.shadow,
    map = shadow.camera
  const { left, right, top, bottom } = map
  const { radius, normalBias } = shadow
  const center = sun.position.clone()
  const direction = center.clone().normalize()
  const u = new T.Vector3()
    .crossVectors(direction, Math.abs(direction.y) > 0.99 ? new T.Vector3(1, 0, 0) : map.up)
    .normalize()
  const v = new T.Vector3().crossVectors(direction, u)
  const scale = center.length() * Math.tan(sunCone(radius, shadow.mapSize.x))
  sun.position.addScaledVector(u, sample.sun.x * scale).addScaledVector(v, sample.sun.y * scale)
  sun.updateMatrixWorld()
  shadow.updateMatrices(sun)

  const visible = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
  const box = new T.Box3()
  const point = new T.Vector3()
  let hits = 0
  for (const local of outline) {
    point.copy(local).applyQuaternion(pose)
    if (!visible.containsPoint(point)) continue
    box.expandByPoint(point.applyMatrix4(map.matrixWorldInverse))
    hits++
  }
  if (hits > 8) {
    const middle = box.getCenter(new T.Vector3())
    const span = box.getSize(new T.Vector3())
    // Margin for sparse sampling, and for grazing edges at the near clip.
    const side = Math.max(0.45, 0.55 * Math.max(span.x, span.y) + 0.18)
    if (side < 0.95 * right) {
      map.left = middle.x - side
      map.right = middle.x + side
      map.bottom = middle.y - side
      map.top = middle.y + side
      map.updateProjectionMatrix()
    }
  }
  shadow.radius = 1
  shadow.normalBias = (1.9 * (map.right - map.left)) / shadow.mapSize.x
  return () => {
    sun.position.copy(center)
    sun.updateMatrixWorld()
    Object.assign(map, { left, right, top, bottom })
    map.updateProjectionMatrix()
    Object.assign(shadow, { radius, normalBias })
    shadow.updateMatrices(sun)
  }
}
