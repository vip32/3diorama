import { DataTexture, LinearFilter, LinearMipmapLinearFilter, type Texture } from 'three'

// Height differences measured in millimetres are lost in an 8-bit paint
// channel. Differentiate the sheet in metres, then pack the *slopes*.
// The low-frequency shape therefore survives zoom, mipmapping and decals.
const profiles = new WeakMap<Texture, DataTexture>()
export const slopeScale = 800
export const skinMap = (map: Texture) => profiles.get(map)
export function skin(width: number, height: number, nx: number, ny: number, seed: number) {
  const sx = nx / width,
    sy = ny / height
  let field: Float32Array | undefined
  let rough: Int8Array | undefined
  const heights = () => (field ??= new Float32Array(nx * ny))
  // Separate stream: changing the number of dents must never move a marking.
  let n = seed ^ 0x4ab35a1
  const random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
  const signed = () => random() * 2 - 1
  const start = (x: number, s: number) => Math.max(0, Math.ceil(x * s - 0.5))

  // A shallow displaced lip around a depressed centre. The profile and
  // its derivative vanish at the perimeter. Also used for flush fasteners.
  function dent(x: number, y: number, rx: number, ry: number, depth: number, skew = 0) {
    const f = heights(),
      span = rx + Math.abs(skew) * ry
    const right = Math.min(nx, start(x + span, sx)),
      bottom = Math.min(ny, start(y + ry, sy))
    for (let j = start(y - ry, sy); j < bottom; j++) {
      const dy = (j + 0.5) / sy - y,
        yy = (dy / ry) ** 2
      for (let i = start(x - span, sx); i < right; i++) {
        const d = (((i + 0.5) / sx - x - skew * dy) / rx) ** 2 + yy
        if (d < 1) f[j * nx + i] -= depth * (1 - d) ** 2 * (1 - 2.25 * d)
      }
    }
  }
  function fastener(x: number, y: number, r: number) {
    const radius = Math.max(0.012, 2.95 * r) * (0.93 + 0.2 * random())
    dent(x, y, radius, radius * (0.85 + 0.28 * random()), radius * (0.016 + 0.015 * random()))
  }
  function knocks(lead: (z: number) => number, from: number, to: number, count: number) {
    for (let k = 0; k < count; k++) {
      const z = from + random() * (to - from),
        x = lead(z) + 0.017 + 0.076 * random() ** 2
      const r = 0.013 + 0.035 * random() ** 2
      dent(x, z, r, r * (0.5 + random()), r * (0.012 + 0.025 * random()), signed() * 0.6)
    }
  }

  // A bay can follow a swept spar. Restrain the skin at both stringers
  // and frames. Skew the dishing and let some bays spring outwards.
  function bay(
    left: (z: number) => number,
    right: (z: number) => number,
    y: number,
    h: number,
    strength: number,
    fabric = false,
    cover = false,
  ) {
    const f = heights()
    rough ??= new Int8Array(nx * ny)
    const w = right(y + h * 0.5) - left(y + h * 0.5)
    const size = Math.min(0.33, w, h)
    if (size <= 0) return
    const bow = -size * strength * (fabric ? 0.015 : (random() < 0.18 ? -1 : 1) * (0.004 + 0.008 * random()))
    const lean = signed() * 0.006 * strength,
      twist = signed() * 0.005 * strength
    const cross = signed(),
      bias = signed(),
      crease = signed()
    const polish = Math.round(signed() * (cover ? 14 : 9) * strength)
    const lip = (cover ? 0.0005 : 0.00019) * signed() * strength
    // Short, oblique buckles run out into the frame. Their wavelength
    // follows the dimensions of each bay rather than the texture size.
    const phase = random() * Math.PI * 2
    const frequency = 5 + random() * 5,
      oblique = 2.6 * signed()
    const wrinkle = size * strength * (0.0007 + 0.0018 * random())
    const bottom = Math.min(ny, start(y + h, sy))
    for (let j = start(y, sy); j < bottom; j++) {
      const z = (j + 0.5) / sy,
        a = left(z),
        b = right(z),
        span = b - a
      const v = (2 * (z - y)) / h - 1,
        taper = 1 - v * v,
        edgeY = h * (1 - Math.abs(v)) * 0.5
      const end = Math.min(nx, start(b, sx))
      const shift = phase + v * oblique + v * v * crease
      const fold = wrinkle * (0.65 + 0.35 * Math.cos(4 * v + phase))
      const short = Math.sin(v * frequency + phase) * wrinkle * 0.6
      for (let i = start(a, sx); i < end; i++) {
        const u = (2 * ((i + 0.5) / sx - a)) / span - 1,
          index = j * nx + i
        const edge = Math.min(1, Math.min(edgeY, span * (1 - Math.abs(u)) * 0.5) / (cover ? 0.013 : 0.036))
        const fade = edge * edge * (3 - 2 * edge)
        const belly = (1 - u * u) * taper
        const dish = fabric
          ? bow * belly
          : bow * belly * (1 + 0.66 * cross * u * v + 0.47 * bias * u + 0.32 * crease * v * (1 - 3 * u * u))
        const stand = fabric ? 0 : fade * (lip + size * (lean * u + twist * v) * 0.5)
        const ripple = fabric ? 0 : belly * (fold * Math.sin(frequency * u + shift) + short * (1 - u * u))
        f[index] = (cover ? f[index] * (1 - fade) : f[index]) + dish + stand + ripple
        if (!fabric) rough[index] = polish * fade
      }
    }
  }
  // Scattered pressure marks just inboard of the edges. Vary both the
  // span and depth, including occasional shallow ridges beside a dent.
  function bruises(x: number, y: number, w: number, h: number, count: number) {
    for (let i = 0; i < count; i++) {
      const radius = 0.035 + 0.071 * random()
      const a = x + random() * w,
        b = y + random() * h
      const lean = signed() * 0.82
      const depth = radius * (0.008 + 0.015 * random())
      dent(a, b, radius * (1.15 + random()), radius, depth, lean)
      if (random() < 0.37) dent(a + 0.02, b + 0.52 * radius, radius, 0.41 * radius, -0.29 * depth, lean)
    }
  }
  function panels(xs: number[], ys: number[], strength = 1) {
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < ys.length; j++)
        bay(
          () => xs[i - 1],
          () => xs[i],
          ys[j - 1],
          ys[j] - ys[j - 1],
          strength,
        )
  }
  function ribs(
    lead: (z: number) => number,
    trail: (z: number) => number,
    ys: number[],
    strength = 1,
    fabric = false,
  ) {
    for (let j = 1; j < ys.length; j++) bay(lead, trail, ys[j - 1], ys[j] - ys[j - 1], strength, fabric)
  }
  function cover(x: number, y: number, w: number, h: number) {
    bay(
      () => x,
      () => x + w,
      y,
      h,
      1,
      false,
      true,
    )
    // Local tooling marks near a latch or a corner that gets pried up.
    if (w > 0.16 && h > 0.1)
      dent(
        x + w * (0.1 + 0.8 * random()),
        y + (random() > 0.5 ? h - 0.025 : 0.025),
        0.045,
        0.027,
        0.0009,
        signed(),
      )
  }
  function attach(map: Texture) {
    if (!field) return
    const data = new Uint8Array(nx * ny * 4)
    // Keep small variations readable through the broad, oxidised specular
    // lobe. This is the stock service finish, before the live relief slider.
    const gain = 1.48
    for (let j = 0, k = 0; j < ny; j++)
      for (let i = 0; i < nx; i++, k++) {
        const x = (field[i ? k - 1 : k] - field[i < nx - 1 ? k + 1 : k]) * sx * 0.5 * gain
        const y = (field[j ? k - nx : k] - field[j < ny - 1 ? k + nx : k]) * sy * 0.5 * gain
        data[4 * k] = Math.min(255, Math.max(0, 128 + Math.round(slopeScale * x)))
        data[4 * k + 1] = Math.min(255, Math.max(0, 128 + Math.round(slopeScale * y)))
        // Mips average E[slope²] alongside E[slope] for specular filtering.
        data[4 * k + 2] = Math.min(255, Math.round((x * x + y * y) * 16384))
        data[4 * k + 3] = 128 + (rough?.[k] ?? 0)
      }
    const texture = new DataTexture(data, nx, ny)
    texture.magFilter = LinearFilter
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = 4
    texture.needsUpdate = true
    profiles.set(map, texture)
    map.addEventListener('dispose', () => {
      texture.dispose()
      profiles.delete(map)
    })
    field = rough = undefined
  }
  return { fastener, panels, cover, ribs, knocks, dent, bruises, attach }
}

// Reconstruct the local U and V directions separately. The painted sheets
// have unequal physical extents and are mirrored on the opposite airframe.
export const skinResponse = `
#ifdef PANEL_SKIN
  vec4 sheet = texture2D(panelMap, vBumpMapUv)*255.;
  vec2 metalSlope = (sheet.xy-128.)/${slopeScale}.;
  float variance = max(0.,sheet.z/16384.-dot(metalSlope,metalSlope));
  vec3 dxSkin = dFdx(-vViewPosition), dySkin = dFdy(-vViewPosition);
  vec2 duSkin = dFdx(vBumpMapUv), dvSkin = dFdy(vBumpMapUv);
  vec3 uSkin = dxSkin*dvSkin.y-dySkin*duSkin.y;
  vec3 vSkin = dySkin*duSkin.x-dxSkin*dvSkin.x;
  vec3 relief = uSkin*inversesqrt(max(1.e-28,dot(uSkin,uSkin)))*metalSlope.x
              + vSkin*inversesqrt(max(1.e-28,dot(vSkin,vSkin)))*metalSlope.y;
  normal = normalize(normal + relief * panelStrength * faceDirection * sign(duSkin.x*dvSkin.y-duSkin.y*dvSkin.x));
  float polish = clamp(roughnessFactor+(sheet.a-128.)/255.*panelStrength,.08,1.);
  roughnessFactor = min(1.,pow(pow(polish,4.)+variance*panelStrength*panelStrength,.25));
#endif
`
