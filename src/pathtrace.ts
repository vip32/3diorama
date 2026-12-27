import * as T from 'three'
import { FloatVertexAttributeTexture, MeshBVH, MeshBVHUniformStruct } from 'three-mesh-bvh'
import BuildTree from 'three-mesh-bvh/src/workers/generateMeshBVH.worker.js?worker&inline'
import { pathLight, resolvePath } from './pathLight'
import { traceGeometry } from './traceGeometry'
import { shadowResponse } from './shadows'
import type { Settings } from './settings'

// Vite folds the module worker into the standalone file. Transfer disposable
// arrays, never the positions or indices used by the interactive airframe.
async function tree(position: Float32Array, index: Uint32Array, signal: AbortSignal) {
  const worker = new BuildTree()
  let abort: () => void = () => {}
  try {
    return await new Promise<MeshBVH>((resolve, reject) => {
      abort = () => reject(signal.reason)
      signal.addEventListener('abort', abort, { once: true })
      worker.onerror = (e) => reject(Error(e.message))
      worker.onmessage = ({ data }) => {
        if (data.type === 'ready') return
        if (data.error) return reject(data.error)
        try {
          const g = new T.BufferGeometry()
          g.setAttribute('position', new T.BufferAttribute(data.position, 3))
          resolve(MeshBVH.deserialize(data.serialized, g))
        } catch (e) {
          reject(e)
        }
      }
      worker.postMessage({ position, index, options: { targetLeafSize: 6, maxDepth: 46 } }, [
        position.buffer,
        index.buffer,
      ])
    })
  } finally {
    signal.removeEventListener('abort', abort)
    worker.terminate()
  }
}

// Rasterise the exact first intersection. Keep the project's shader patches
// through the physical paint response, before lights, AO, haze or film.
// The same shader bakes compact transport maps for reflected and bounced rays.
function materialPass(source: T.MeshStandardMaterial) {
  const m = source.clone()
  m.vertexColors = false
  m.defines = { ...source.defines }
  m.customProgramCacheKey = () => 'path-surface:' + source.customProgramCacheKey()
  m.onBeforeCompile = (shader, renderer) => {
    const stop = '// end of path surface'
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      stop + '\n#include <lights_fragment_begin>',
    )
    source.onBeforeCompile(shader, renderer)
    const cut = shader.fragmentShader.indexOf(stop)
    if (cut < 0) throw Error('Missing physical surface shader')
    shader.fragmentShader = `
      layout(location=1) out vec4 normalRoughness;
      layout(location=2) out vec4 extras;
      ${shader.fragmentShader.slice(0, cut)}
      gl_FragColor=vec4(sqrt(max(diffuseColor.rgb,vec3(0.))),metalnessFactor);
      normalRoughness=vec4(normalize(normal*mat3(viewMatrix)),material.roughness);
      #ifdef CREW_SKIN
        // Tag the primary hit in the length of the half-float normal.
        // Leave the unsigned bounce atlas's roughness/colour intact.
        normalRoughness.xyz *= .98;
      #endif
      extras=vec4(totalEmissiveRadiance,0.);
      #ifdef USE_CLEARCOAT
        extras.a=material.clearcoat;
      #endif
    }`
  }
  return m
}

export async function pathTracer(
  renderer: T.WebGLRenderer,
  bank: T.Group,
  sun: T.DirectionalLight,
  dome: T.Texture,
  state: Settings,
  signal: AbortSignal,
  shadow: Record<string, T.IUniform>,
  noise: T.Data3DTexture,
  moving?: ReadonlySet<T.Mesh>,
) {
  signal.throwIfAborted()
  // A single acceleration structure covers the entire exposure. Moving
  // rotor assemblies join the final depth-tested shutter pass below.
  const data = traceGeometry(bank, renderer.capabilities.maxTextureSize, moving)
  const acceleration = await tree(data.position, data.index, signal)
  signal.throwIfAborted()
  const bvh = new MeshBVHUniformStruct()
  const atNormal = new FloatVertexAttributeTexture(),
    atUV = new FloatVertexAttributeTexture()
  bvh.updateFrom(acceleration)
  atNormal.updateFrom(new T.BufferAttribute(data.normals, 3))
  atUV.updateFrom(new T.BufferAttribute(data.uv, 2))

  const atlas = new T.WebGLRenderTarget(data.width, data.height, { count: 3, depthBuffer: false })
  const surface = new T.WebGLRenderTarget(1, 1, {
    count: 3,
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  // Only the perturbed normal needs signed floating-point precision.
  surface.textures[0].type = surface.textures[2].type = T.UnsignedByteType
  const materials = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>()
  for (const source of data.cells.keys()) materials.set(source, materialPass(source))
  const opaque = new T.Scene()
  for (const mesh of data.meshes) {
    const copy = new T.Mesh(mesh.geometry, materials.get(mesh.material))
    copy.matrixAutoUpdate = false
    copy.matrix.copy(mesh.matrixWorld)
    opaque.add(copy)
  }

  const plane = new T.PlaneGeometry(2, 2)
  function bake() {
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2)
    camera.position.z = 1
    const saved = renderer.getRenderTarget()
    const { autoClear } = renderer
    renderer.autoClear = false
    try {
      for (const [source, cell] of data.cells) {
        atlas.viewport.copy(cell)
        renderer.setRenderTarget(atlas)
        const quad = new T.Mesh(plane, materials.get(source))
        renderer.render(quad, camera)
      }
    } finally {
      renderer.autoClear = autoClear
      renderer.setRenderTarget(saved)
    }
  }
  const response = shadowResponse(state, 2048, renderer.capabilities.maxTextureSize)
  const uniforms = {
    ...shadow,
    tileOrigin: { value: new T.Vector2() },
    bvh: { value: bvh },
    atUV: { value: atUV },
    atNormal: { value: atNormal },
    dome: { value: dome },
    envStrength: { value: 1 },
    sampleNo: { value: 0 },
    distanceMap: { value: surface.depthTexture },
    cloudNoise: { value: noise },
    veilScale: { value: state.cloudScale },
    surface0: { value: surface.textures[0] },
    surface1: { value: surface.textures[1] },
    surface2: { value: surface.textures[2] },
    atlas0: { value: atlas.textures[0] },
    atlas1: { value: atlas.textures[1] },
    atlas2: { value: atlas.textures[2] },
    sunlight: { value: new T.Color() },
    sunDir: { value: new T.Vector3() },
    invProjection: { value: new T.Matrix4() },
    fogLight: { value: new T.Color() },
    fogDensity: { value: 0 },
    castStrength: { value: response.intensity },
    deckStrength: { value: response.cloud },
  }
  const trace = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: pathLight,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  // The detailed cabin has many nested surfaces in a close portrait.
  // Limit rays per draw without reducing the photo resolution or sample count.
  const size = [...materials.keys()].some((m) => m.defines?.CREW_SKIN) ? 192 : 384
  const tile = new T.WebGLRenderTarget(size + 2, size + 2, {
    count: 2,
    type: T.HalfFloatType,
    depthBuffer: false,
  })
  const resolve = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms: {
        tileOrigin: uniforms.tileOrigin,
        distanceMap: uniforms.distanceMap,
        surface0: uniforms.surface0,
        surface1: uniforms.surface1,
        keyLight: { value: tile.textures[0] },
        scattered: { value: tile.textures[1] },
      },
      vertexShader: trace.material.vertexShader,
      fragmentShader: resolvePath,
      depthFunc: T.AlwaysDepth,
      toneMapped: false,
    }),
  )
  trace.frustumCulled = resolve.frustumCulled = false

  // Keep the backdrop, shutter and thin perspex passes common to both types
  // of photograph. Ray-traced depth also clips the separate glazing pass.
  function render(scene: T.Scene, camera: T.PerspectiveCamera, film: T.WebGLRenderTarget, index: number) {
    signal.throwIfAborted()
    const { autoClear } = renderer
    const shadows = renderer.shadowMap.enabled
    const mipmaps = film.texture.generateMipmaps
    const scenery = scene.children.filter((child) => child instanceof T.Mesh && child.visible)
    const previous = renderer.getRenderTarget()
    try {
      renderer.shadowMap.enabled = false
      surface.setSize(film.width, film.height)
      renderer.setRenderTarget(surface)
      renderer.render(opaque, camera)

      film.texture.generateMipmaps = false
      renderer.setRenderTarget(film)
      bank.visible = false
      renderer.render(scene, camera)
      bank.visible = true
      renderer.autoClear = false

      uniforms.sampleNo.value = index
      uniforms.envStrength.value = scene.environmentIntensity
      uniforms.sunlight.value.copy(sun.color).multiplyScalar(sun.intensity)
      uniforms.sunDir.value.copy(sun.position).normalize()
      uniforms.invProjection.value.copy(camera.projectionMatrixInverse)
      uniforms.fogDensity.value = scene.fog instanceof T.FogExp2 ? scene.fog.density : 0
      if (scene.fog) uniforms.fogLight.value.copy(scene.fog.color)

      // Bound the duration of a single GPU draw even in a full-frame closeup.
      film.scissorTest = true
      for (let y = 0; y < film.height; y += size)
        for (let x = 0; x < film.width; x += size) {
          const w = Math.min(film.width - x, size),
            h = Math.min(film.height - y, size)
          // The extra border keeps the guided filter continuous across tiles.
          uniforms.tileOrigin.value.set(x - 1, y - 1)
          tile.viewport.set(0, 0, w + 2, h + 2)
          renderer.setRenderTarget(tile)
          renderer.render(trace, camera)
          film.scissor.set(x, y, w, h)
          renderer.setRenderTarget(film)
          renderer.render(resolve, camera)
        }
      film.scissorTest = false
      film.texture.generateMipmaps = mipmaps
      renderer.setRenderTarget(film)
      for (const source of materials.keys()) source.visible = false
      for (const mesh of scenery) mesh.visible = false
      renderer.render(scene, camera)
    } finally {
      for (const mesh of scenery) mesh.visible = true
      for (const source of materials.keys()) source.visible = true
      bank.visible = true
      film.scissorTest = false
      film.texture.generateMipmaps = mipmaps
      renderer.shadowMap.enabled = shadows
      renderer.autoClear = autoClear
      renderer.setRenderTarget(previous)
    }
  }
  function dispose() {
    for (const m of materials.values()) m.dispose()
    resolve.material.dispose()
    tile.dispose()
    trace.material.dispose()
    plane.dispose()
    atlas.dispose()
    surface.dispose()
    bvh.dispose()
    atNormal.dispose()
    atUV.dispose()
  }
  try {
    bake()
    return { render, dispose }
  } catch (e) {
    dispose()
    throw e
  }
}
