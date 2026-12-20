import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const spinnerSides = 84
export type P = [number, number, number]
type Sample = (u: number, v: number) => [number, number, number, number, number]

// Each generator supplies both 3D position and texture coordinates.
export function grid(n: number, m: number, sample: Sample, reverse = false) {
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const [x, y, z, s, t] = sample(i / n, j / m)
      pos.push(x, y, z)
      uv.push(s, t)
      if (i < n && j < m) {
        const a = i * (m + 1) + j,
          b = a + m + 1
        if (reverse) index.push(a, a + 1, b, b, a + 1, b + 1)
        else index.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  // At a collapsed wingtip the last triangle can have zero area.
  const norm = geo.getAttribute('normal')
  for (let i = 0; i < norm.count; i++) {
    if (!norm.getX(i) && !norm.getY(i) && !norm.getZ(i)) {
      const j = i > m ? i - m - 1 : i + m + 1
      norm.setXYZ(i, norm.getX(j), norm.getY(j), norm.getZ(j))
    }
  }
  return geo
}

// Monotonic cubic interpolation through closely spaced airframe sections.
export function section(rows: number[][], x: number) {
  let i = 1
  while (i < rows.length - 1 && x > rows[i][0]) i++
  const a = rows[i - 1],
    b = rows[i],
    len = b[0] - a[0],
    t = T.MathUtils.clamp((x - a[0]) / len, 0, 1)
  return a.slice(1).map((v, j) => {
    const slope = (l: number, r: number) => (rows[r][j + 1] - rows[l][j + 1]) / (rows[r][0] - rows[l][0])
    const k = slope(i - 1, i)
    const tangent = (s: number) => (s * k <= 0 ? 0 : (2 * s * k) / (s + k))
    const l = i === 1 ? k : tangent(slope(i - 2, i - 1))
    const r = i === rows.length - 1 ? k : tangent(slope(i, i + 1))
    return v + len * t * (l + t * (3 * k - 2 * l - r + t * (l + r - 2 * k)))
  })
}

export const paint = (color: string, roughness = 0.54, metalness = 0.25) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })

export function workshop(parent: T.Group) {
  function mesh(geo: T.BufferGeometry, mat: T.Material, at: P = [0, 0, 0]) {
    const object = new T.Mesh(geo, mat)
    object.position.set(...at)
    object.castShadow = !mat.transparent
    object.receiveShadow = true
    parent.add(object)
    return object
  }
  function block(at: P, size: P, mat: T.Material, r = 0.013) {
    return mesh(new RoundedBoxGeometry(...size, 2, r), mat, at)
  }
  const unitSphere = new T.SphereGeometry(1, 28, 18)
  function oval(at: P, size: P, mat: T.Material) {
    const object = mesh(unitSphere, mat, at)
    object.scale.set(...size)
    return object
  }
  // Carry the wing's paint across a raised blister, including any streak
  // behind its opening. Each blister needs its own UVs on the shared sphere.
  function fairing(at: P, size: P, mat: T.Material, [origin, chord, span]: P) {
    const part = oval(at, size, mat)
    part.geometry = unitSphere.clone()
    const { position, uv } = part.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = at[0] + position.getX(i) * size[0]
      const z = at[2] + position.getZ(i) * size[2]
      uv.setXY(i, (x - origin) / chord, Math.abs(z) / span)
    }
    return part
  }
  function rod(a: P, b: P, r: number, m: T.Material, r2 = r, sides = 16) {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a))
    const object = mesh(new T.CylinderGeometry(r2, r, dir.length(), sides), m)
    object.position.set(...a).addScaledVector(dir, 0.5)
    object.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
    return object
  }
  function tube(points: P[], radius: number, m: T.Material) {
    return mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        Math.max(14, points.length * 2),
        radius,
        9,
        false,
      ),
      m,
    )
  }
  return { mesh, block, oval, fairing, rod, tube }
}

export function canopyFrames(parent: T.Group, green: T.Material, black: T.Material, steel: T.Material) {
  const { mesh, oval } = workshop(parent)
  const tau = 2 * Math.PI
  const signed = (x: number, k: number) => Math.sign(x) * Math.abs(x) ** k
  // Glazing bars are flat extrusions with recessed rubber seals. Align each
  // local frame with the contour of the hood to wrap the shoulder of a pane.
  return function strut(p: P[], r: number, m = green) {
    const points = p.map((q) => new T.Vector3(...q))
    const frames = points.map((point, i) => {
      const tangent = points[Math.min(i + 1, points.length - 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize()
      const outward = new T.Vector3(0, Math.max(0, point.y - 0.765), point.z)
      const side = new T.Vector3().crossVectors(tangent, outward).normalize()
      const normal = new T.Vector3().crossVectors(side, tangent)
      return { point, side, normal }
    })
    function rail(width: number, height: number, depth: number, material: T.Material) {
      mesh(
        grid(p.length - 1, 12, (u, v) => {
          const { point, side, normal } = frames[Math.round(u * (p.length - 1))]
          const q = point
            .clone()
            .addScaledVector(side, width * signed(Math.cos(tau * v), 0.34))
            .addScaledVector(normal, depth + height * signed(Math.sin(tau * v), 0.34))
          return [q.x, q.y, q.z, u, v]
        }),
        material,
      )
    }
    rail(r + 0.003, 0.007, 0, black)
    rail(r, 0.005, 0.009, m)
    if (r > 0.018)
      for (let i = 1; i < points.length - 1; i += 3) {
        const { point, normal } = frames[i]
        const q = point.clone().addScaledVector(normal, 0.014)
        oval([q.x, q.y, q.z], [0.004, 0.004, 0.004], steel)
      }
  }
}
