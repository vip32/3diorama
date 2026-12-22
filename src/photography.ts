import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { GTAOShader, generateMagicSquareNoise } from 'three/addons/shaders/GTAOShader.js'

// These passes read the resolved, linear negative. They depend on the scene
// and projection, so exposure, focus and intensity edits can reuse the result.
export function contactPass(depth: T.DepthTexture) {
  const target = new T.WebGLRenderTarget(1, 1, {
    format: T.RedFormat,
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const uniforms = T.UniformsUtils.clone(GTAOShader.uniforms)
  const rotation = { value: 0 }
  uniforms.tNoise.value = generateMagicSquareNoise()
  uniforms.tDepth.value = depth
  // Limit the search to nearby fittings. The baked hemisphere already
  // handles the broader loss of skylight around the wing roots.
  uniforms.radius.value = 0.19
  uniforms.thickness.value = 0.2
  uniforms.distanceExponent.value = 1.65
  uniforms.distanceFallOff.value = 0.8
  const quad = new FullScreenQuad(
    new T.ShaderMaterial({
      ...GTAOShader,
      uniforms: { ...uniforms, rotation },
      fragmentShader:
        'uniform float rotation;\n' +
        GTAOShader.fragmentShader.replace('float angle = float(i)', 'float angle = rotation + float(i)'),
      defines: { ...GTAOShader.defines, NORMAL_VECTOR_TYPE: 0 },
      depthTest: false,
      depthWrite: false,
    }),
  )
  function render(
    renderer: T.WebGLRenderer,
    camera: T.PerspectiveCamera,
    w: number,
    h: number,
    angle = 0,
    full = false,
  ) {
    rotation.value = angle
    target.setSize(full ? w : Math.ceil(w / 2), full ? h : Math.ceil(h / 2))
    uniforms.resolution.value.set(target.width, target.height)
    uniforms.cameraProjectionMatrix.value.copy(camera.projectionMatrix)
    uniforms.cameraProjectionMatrixInverse.value.copy(camera.projectionMatrixInverse)
    uniforms.cameraNear.value = camera.near
    uniforms.cameraFar.value = camera.far
    renderer.setRenderTarget(target)
    quad.render(renderer)
  }
  return { texture: target.texture, render }
}

// Crop the reflection layer to the projected canopy. A wide shot usually
// needs only a few thousand pixels, even for a 4K photograph.
export function paneBounds(hood: T.Mesh, camera: T.Camera, w: number, h: number) {
  if (!hood.geometry.boundingBox) hood.geometry.computeBoundingBox()
  const transform = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  transform.multiply(hood.matrixWorld)
  const bounds = new T.Box3()
  const point = new T.Vector4()
  const { min, max } = hood.geometry.boundingBox!
  for (const x of [min.x, max.x])
    for (const y of [min.y, max.y])
      for (const z of [min.z, max.z]) {
        point.set(x, y, z, 1).applyMatrix4(transform)
        // The cockpit cameras can be inside the box. Projection across
        // the eye plane is unbounded, so use the entire sensor in that case.
        if (point.w <= 0) return new T.Vector4(0, 0, w, h)
        bounds.expandByPoint(
          new T.Vector3(((1 + point.x / point.w) * w) / 2, ((1 + point.y / point.w) * h) / 2, 0),
        )
      }
  const x = T.MathUtils.clamp(Math.floor(bounds.min.x) - 1, 0, w)
  const y = T.MathUtils.clamp(Math.floor(bounds.min.y) - 1, 0, h)
  return new T.Vector4(
    x,
    y,
    Math.max(0, Math.min(w, Math.ceil(bounds.max.x) + 1) - x),
    Math.max(0, Math.min(h, Math.ceil(bounds.max.y) + 1) - y),
  )
}

export type Hood = T.Mesh<T.BufferGeometry, T.ShaderMaterial>

export function glazingPass(film: T.WebGLRenderTarget) {
  const pane = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type: film.texture.type })
  const uniforms = {
    paneBounds: { value: new T.Vector4(0, 0, 0, 0) },
    reflection: { value: pane.texture },
  }
  function render(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, hood: Hood) {
    const rect = uniforms.paneBounds.value.copy(paneBounds(hood, camera, film.width, film.height))
    if (!rect.z || !rect.w) return
    // Use multisampling on the rim while the cropped buffer is small.
    // Avoid allocating a second full multisample target for a close portrait.
    const samples = rect.z * rect.w <= 1500000 ? film.samples : 0
    if (pane.samples !== samples) {
      pane.dispose()
      pane.samples = samples
    }
    pane.setSize(rect.z, rect.w)
    pane.viewport.set(-rect.x, -rect.y, film.width, film.height)
    const glass = hood.material.uniforms
    const alpha = renderer.getClearAlpha()
    try {
      glass.behind.value = film.depthTexture
      glass.transmitted.value = film.texture
      glass.offset.value.set(rect.x, rect.y)
      glass.separate.value = true
      renderer.setRenderTarget(pane)
      renderer.setClearAlpha(0)
      renderer.render(hood, camera)
    } finally {
      renderer.setClearAlpha(alpha)
      glass.separate.value = false
      glass.behind.value = null
      glass.transmitted.value = null
    }
  }
  return { uniforms, render }
}

export const compositePane = `
uniform vec4 paneBounds;
uniform sampler2D reflection;
vec3 glazed(vec3 color,vec2 pixelCenter){
  vec2 at=pixelCenter-paneBounds.xy;
  if(any(lessThan(at,vec2(0.))) || any(greaterThanEqual(at,paneBounds.zw)))return color;
  vec4 pane=texelFetch(reflection,ivec2(at),0);
  return pane.rgb+color*(1.-pane.a);
}
`

// Gather all the pixels in each 4x4 footprint before building the blur
// pyramid. Even an isolated glint on a screw head can contribute to it.
export function highlightPass(negative: T.Texture, glazing: ReturnType<typeof glazingPass>) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: negative.type,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const source = { value: negative }
  const quad = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: {
        ...glazing.uniforms,
        source,
        knee: { value: negative.type === T.HalfFloatType ? 0.82 : 0.65 },
      },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
        ${compositePane}
        uniform sampler2D source;
        uniform float knee;
        void main(){
          ivec2 start=ivec2(gl_FragCoord.xy)*4;
          ivec2 last=textureSize(source,0)-1;
          vec3 sum=vec3(0.);
          for(int y=0;y<4;y++)for(int x=0;x<4;x++){
            ivec2 p=min(last,start+ivec2(x,y));
            vec3 c=glazed(texelFetch(source,p,0).rgb,vec2(p)+.5);
            float peak=max(max(c.r,c.g),c.b);
            // Give every channel the same gain to preserve a warm sun glint.
            float bright=smoothstep(.55*knee,1.45*knee,peak);
            sum+=c*(bright*min(1.,18./max(peak,.001)));
          }
          gl_FragColor=vec4(sum/16.,1.);
        }`,
      depthTest: false,
      depthWrite: false,
    }),
  )
  function render(renderer: T.WebGLRenderer, w: number, h: number, image = negative) {
    source.value = image
    target.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
    renderer.setRenderTarget(target)
    quad.render(renderer)
  }
  return { texture: target.texture, render }
}
