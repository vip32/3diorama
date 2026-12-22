import * as T from 'three'

// During exposure the camera translates by millimetres and the projection
// shears. Reproject from this sample's view space into the first one's.
// Packing colour and depth into one RGBA16F texel avoids a second sampler.
export function screenReflections(renderer: T.WebGLRenderer, software: boolean) {
  if (
    software ||
    renderer.capabilities.maxTextures < 16 ||
    !renderer.extensions.has('EXT_color_buffer_float')
  )
    return
  const image = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const uniforms = {
    reflectionFrame: { value: image.texture },
    reflectionClip: { value: new T.Matrix4() },
    reflectionPass: { value: 0 },
  }
  const first = new T.Matrix4()
  const snapshot = new T.ShaderMaterial({
    uniforms: {
      film: { value: null as T.Texture | null },
      depth: { value: null as T.Texture | null },
      inverseRange: { value: new T.Vector2() },
    },
    vertexShader: `varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      uniform sampler2D film,depth;
      uniform vec2 inverseRange;
      varying vec2 st;
      void main(){
        // Radiance and depth must come from the same foreground surface.
        // Leave the sky empty. Never sample through a filtered silhouette.
        ivec2 pixel=ivec2(st*vec2(textureSize(depth,0)));
        float z=texelFetch(depth,pixel,0).r;
        gl_FragColor=z>=1.?vec4(0.):vec4(texelFetch(film,pixel,0).rgb,1./mix(inverseRange.x,inverseRange.y,z));
      }`,
    toneMapped: false,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), snapshot)
  quad.frustumCulled = false
  const screen = new T.Camera()
  function capture(film: T.WebGLRenderTarget, camera: T.PerspectiveCamera) {
    first.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const ratio = Math.min(0.5, Math.sqrt(1000000 / (film.width * film.height)))
    image.setSize(Math.max(1, Math.round(ratio * film.width)), Math.max(1, Math.round(ratio * film.height)))
    snapshot.uniforms.inverseRange.value.set(1 / camera.near, 1 / camera.far)
    snapshot.uniforms.film.value = film.texture
    snapshot.uniforms.depth.value = film.depthTexture
    renderer.setRenderTarget(image)
    renderer.render(quad, screen)
    renderer.setRenderTarget(null)
  }
  function begin(index: number, camera: T.PerspectiveCamera) {
    uniforms.reflectionPass.value = index
    uniforms.reflectionClip.value.multiplyMatrices(first, camera.matrixWorld)
  }
  // The probe, instrument glass, orbit preview and path tracer must never
  // consume the last taking camera's image.
  function end() {
    uniforms.reflectionPass.value = 0
  }
  return { uniforms, capture, begin, end }
}

export type ScreenReflections = ReturnType<typeof screenReflections>

export const reflectionRay = `
#ifdef AIRFRAME_SSR
uniform sampler2D reflectionFrame;
uniform mat4 reflectionClip;
uniform float reflectionPass;
// The low-discrepancy sequence moves a GGX microfacet through the specular
// lobe. The first, unreflected image supplies one stable source of light.
vec3 reflectedRay(vec3 n,vec3 v,float roughness){
  vec3 p=fract(gl_FragCoord.xyx*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  vec2 u=fract((p.xx+p.yz)*p.zy+reflectionPass*vec2(.75487767,.56984029));
  vec3 x=normalize(cross(n,abs(n.z)<.999?vec3(0.,0.,1.):vec3(0.,1.,0.)));
  vec3 y=cross(n,x);
  float phi=6.2831853*u.x;
  float slope=roughness*roughness*sqrt(u.y/max(.0001,1.-u.y));
  vec3 halfVector=normalize(n+slope*(x*cos(phi)+y*sin(phi)));
  return reflect(-v,halfVector);
}
// March in metres. Only accept the first free-space to surface crossing,
// then bisect it. A large depth residual indicates an occluding foreground
// edge. It must not project a wing through the fuselage behind it.
vec4 panelReflection(vec3 origin,vec3 n,vec3 v,float roughness){
  if(reflectionPass<.5||roughness>=.63)return vec4(0.);
  vec3 dir=reflectedRay(n,v,roughness);
  if(dot(n,dir)<.03)return vec4(0.);
  vec4 a=reflectionClip*vec4(origin+.009*n,1.);
  vec4 b=reflectionClip*vec4(dir,0.);
  float last=0.,gap=0.;
  float t=.035;
  for(int i=0;i<17;i++){
    vec4 clip=a+t*b;
    if(clip.w<.04)break;
    vec2 uv=.5+.5*clip.xy/clip.w;
    float edge=.5-max(abs(uv.x-.5),abs(uv.y-.5));
    if(edge<=.003)break;
    vec4 hit=textureLod(reflectionFrame,uv,0.);
    float dz=hit.a==0.?100.:hit.a-clip.w;
    if(dz<0. && gap>.01){
      float nearT=last,farT=t;
      for(int j=0;j<4;j++){
        float mid=.5*(nearT+farT);
        vec4 m=a+mid*b;
        vec4 s=textureLod(reflectionFrame,.5+.5*m.xy/m.w,0.);
        if(s.a==0. || s.a>m.w)nearT=mid;
        else {farT=mid;hit=s;}
      }
      float error=a.w+farT*b.w-hit.a;
      float confidence=1.-smoothstep(.013,.04+.025*farT,error);
      confidence*=smoothstep(.004,.064,edge)*smoothstep(.05,.16,farT);
      confidence*=(1.-smoothstep(.32,.63,roughness))*(1.-smoothstep(3.,5.,farT));
      // Sun glitter in a single camera sample can be much brighter than
      // the same panel seen from the reflection direction.
      return vec4(min(hit.rgb,vec3(3.)),confidence);
    }
    last=t;
    gap=dz;
    t*=1.37;
  }
  return vec4(0.);
}
#endif
`

// Substitute incident radiance before Three evaluates Fresnel and energy
// compensation. A miss keeps the prefiltered dome, including its occlusion.
export const reflectionLight = `
#ifdef AIRFRAME_SSR
  vec4 localSpecular=panelReflection(geometryPosition,geometryNormal,geometryViewDir,material.roughness);
  localCoverage=.8*localSpecular.a;
  iblRadiance=mix(iblRadiance,localSpecular.rgb*envMapIntensity,localCoverage);
#endif
radiance += iblRadiance;`
