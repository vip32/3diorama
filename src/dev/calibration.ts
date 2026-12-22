import * as T from 'three'

type Query = { label: string; query: WebGLQuery }
export type Measure = <R>(label: string, draw: () => R) => R
export const direct: Measure = (_, draw) => draw()

// Poll only completed GPU work. A disjoint event invalidates every pending
// result. Limit outstanding queries even while a control is being dragged.
function gpuTiming(renderer: T.WebGLRenderer, output: HTMLElement): Measure {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  if (!ext) {
    output.textContent = 'GPU timings unavailable on this device.'
    return direct
  }
  output.textContent = 'Waiting for a frame…'
  const queue: Query[] = []
  const times = new Map<string, number>()
  let queued = 0
  function read() {
    queued = 0
    const invalid = gl.isContextLost() || gl.getParameter(ext.GPU_DISJOINT_EXT)
    while (queue.length) {
      const { query, label } = queue[0]
      if (!invalid && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) break
      if (!invalid) {
        const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) * 1e-6
        times.set(label, ms)
      }
      gl.deleteQuery(query)
      queue.shift()
    }
    if (times.size)
      output.textContent = Array.from(times, ([label, ms]) => label + ' ' + ms.toFixed(2) + ' ms').join('\n')
    if (queue.length) queued = requestAnimationFrame(read)
  }
  function finish(query: WebGLQuery, label: string) {
    gl.endQuery(ext.TIME_ELAPSED_EXT)
    queue.push({ label, query })
    if (!queued) queued = requestAnimationFrame(read)
  }
  const measure: Measure = (label, draw) => {
    if (queue.length >= 64) return draw()
    const query = gl.createQuery()
    if (!query) return draw()
    const map = renderer.shadowMap
    const renderShadow = map.render
    // Three submits its shadow draw inside renderer.render. Split that
    // query at the end of the actual pass without rendering it twice.
    let shadow = label === 'Geometry' && map.needsUpdate ? gl.createQuery() : null
    if (shadow)
      map.render = (...args) => {
        renderShadow.apply(map, args)
        if (!shadow) return
        finish(shadow, 'Shadows')
        shadow = null
        gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
      }
    gl.beginQuery(ext.TIME_ELAPSED_EXT, shadow ?? query)
    try {
      return draw()
    } finally {
      map.render = renderShadow
      finish(shadow ?? query, label)
      if (shadow) gl.deleteQuery(query)
    }
  }
  return measure
}

export function calibration(renderer: T.WebGLRenderer, scene: T.Scene, invalidate: () => void) {
  const output = document.createElement('div')
  output.className = 'gpu-times'
  const measure = gpuTiming(renderer, output)
  const geometry = new T.SphereGeometry(1, 48, 32)
  const balls = [
    new T.MeshStandardMaterial({ color: new T.Color(0.18, 0.18, 0.18), roughness: 1 }),
    new T.MeshStandardMaterial({ color: new T.Color(0.92, 0.92, 0.92), metalness: 1, roughness: 0.045 }),
  ].map((material) => new T.Mesh(geometry, material))
  const references = new T.Group()
  references.visible = false
  references.add(...balls)
  scene.add(references)
  let enabled = false
  function show(next: boolean) {
    if (enabled === next) return
    enabled = next
    invalidate()
  }
  function place(camera: T.PerspectiveCamera, depth: number, visible: boolean) {
    references.visible = visible && enabled
    if (!references.visible) return
    // Keep an identical size on the sensor, including asymmetric crops.
    const m = camera.projectionMatrix.elements
    const z = Math.max(camera.near + 0.15, depth)
    const radius = (0.094 * z) / Math.max(m[0], m[5])
    balls.forEach((ball, i) => {
      ball.position.set(((m[8] - 0.82) * z) / m[0] + 2.4 * radius * i, ((m[9] + 0.64) * z) / m[5], -z)
      camera.localToWorld(ball.position)
      ball.scale.setScalar(radius)
    })
  }
  return { output, measure, place, show, references }
}
