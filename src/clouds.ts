import * as T from 'three'
import { cloudField, cloudShadow, cloudTransmittance } from './cloudShadow'
import { scatter } from './daylight'
import type { Settings } from './settings'
import noiseUrl from '../assets/billows.bin?inline'

export const viewRay = `
  uniform mat4 invProj;
  varying vec3 ray;
  varying vec2 st;
  void main(){
    gl_Position=vec4(position.xy,1.,1.);
    st=position.xy*.5+.5;
    ray=(invProj*gl_Position).xyz*mat3(viewMatrix);
  }`

export function embeddedBytes(uri: string) {
  return Uint8Array.from(atob(uri.split(',')[1]), (c) => c.charCodeAt(0))
}

// The same rays drive the directional sky and the lighting panorama.
export const skyDirection = `
uniform bool panorama;
varying vec2 st;
varying vec3 ray;
vec3 skyDirection(){
 if(!panorama)return normalize(ray);
 vec2 angle=(st-.5)*vec2(6.283185307,3.141592654);
 return vec3(cos(angle.x)*cos(angle.y),sin(angle.y),sin(angle.x)*cos(angle.y));
}
`

const march = `
${cloudField}
${cloudTransmittance}
${skyDirection}
${scatter}
uniform float stepCount, rayOffset, extinction;
uniform bool detail;
uniform vec3 sunlight, hazeColor, travel, groundLight;
float phase(float mu,float g){
  return (1.-g*g)*pow(max(.0001,1.+g*g-2.*g*mu),-1.5);
}
// Each higher order scatters through smaller optical depths with a
// broader phase function. Retain the backlit fringe without clipping HDR.
vec3 cloudLight(float mu,float tau,float density,float h,vec3 sky){
  float g=.67,weight=.62,total=0.;
  float powder=1.-.39*exp(-density*4.);
  for(int j=0;j<3;j++){
    float scatter=.79*phase(mu,g)+.21*phase(mu,-.34*g);
    total+=weight*exp(-tau)*mix(.74,scatter,.26);
    tau*=.28;
    g*=.49;
    weight*=.49;
  }
  float key=weather==1?1.:weather==2?.29:.21;
  vec3 diffuse=mix(groundLight,sky,smoothstep(.02,.84,h));
  return diffuse+sunlight*(key*total*powder*(.66+.48*h));
}
void main(){
  vec3 dir=skyDirection();
  vec3 eye=cameraPosition+travel;
  float base=deckBase(),thickness=deckHeight();
  float start=0.,stop=920.;
  if(dir.y>0.){
    start=max(0.,(base-eye.y)/dir.y);
    stop=min(stop,(base+thickness-eye.y)/dir.y);
  }else if(dir.y<0.) {
    start=max(0.,(base+thickness-eye.y)/dir.y);
    stop=min(stop,(base-eye.y)/dir.y);
  }
  if(stop<=start||level<.004||weather==0||cloudDensity<=0.){gl_FragColor=vec4(0.);return;}
  float delta=(stop-start)/stepCount;
  vec3 hash=fract(gl_FragCoord.xyx*.1031);
  hash+=dot(hash,hash.yzx+33.33);
  float jitter=fract(rayOffset+.25*fract((hash.x+hash.y)*hash.z)+.5*mod(gl_FragCoord.x-.5,2.)+.25*mod(gl_FragCoord.y-.5,2.));
  float mu=dot(dir,sunVector);
  vec3 ambient=skylight(vec3(.6,.8,0.))*.16+groundLight*1.45;
  vec3 color=vec3(0.);
  float trans=1.;
  for(int i=0;i<80;i++){
    if(float(i)>=stepCount||trans<.008)break;
    float t=start+(float(i)+jitter)*delta;
    vec3 loc=eye+dir*t;
    float h=(loc.y-base)/thickness;
    float density=field(loc,h,detail);
    if(density<.001)continue;
    float a=1.-exp(-density*delta*.112*cloudDensity);
    vec3 shade=cloudLight(mu,cloudTau(loc),density,h,ambient);
    shade=mix(hazeColor,shade,exp(-extinction*t));
    color+=shade*trans*a;
    trans*=1.-a;
  }
  gl_FragColor=vec4(color,1.-trans)*smoothstep(.01,.32,level);
}`

export function cloudVolume(software: boolean, half: boolean, sky: T.Texture) {
  const noise = new T.Data3DTexture(embeddedBytes(noiseUrl), 128, 128, 128)
  noise.format = T.RedFormat
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.wrapS = noise.wrapT = noise.wrapR = T.RepeatWrapping
  noise.needsUpdate = true
  const scene = new T.Scene()
  const options = {
    depthBuffer: false,
    stencilBuffer: false,
    type: half ? T.HalfFloatType : T.UnsignedByteType,
  }
  const buffers = new T.WebGLRenderTarget(1, 1, options)
  const lighting = new T.WebGLRenderTarget(software ? 192 : 320, software ? 96 : 160, options)
  lighting.texture.wrapS = T.RepeatWrapping
  const deck = cloudShadow(noise, software, half)
  const shared = {
    ...deck.shadow,
    travel: { value: new T.Vector3() },
    hazeColor: { value: new T.Color() },
    extinction: { value: 0 },
    sunlight: { value: new T.Color() },
    sunVector: { value: new T.Vector3() },
    radiance: { value: sky },
  }
  const uniforms = {
    ...shared,
    ...deck.field,
    panorama: { value: false },
    invProj: { value: new T.Matrix4() },
    stepCount: { value: 40 },
    rayOffset: { value: 0 },
    detail: { value: false },
    groundLight: { value: new T.Color() },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: viewRay,
    fragmentShader: march,
    toneMapped: false,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  scene.add(quad)
  let previous = '',
    count = 1,
    shutter = 0,
    cloud = 0
  const velocity = new T.Vector3()
  function sample(_index: number, n: number, time: number, offset: number) {
    count = n
    shutter = time
    cloud = offset
  }
  function render(
    renderer: T.WebGLRenderer,
    camera: T.PerspectiveCamera,
    state: Settings,
    sun: T.Vector3,
    interactive: boolean,
    photo: boolean,
    panorama = false,
  ) {
    const { weather, cloudDensity, cloudScale } = state
    const level = state.cloud / 100
    camera.updateMatrixWorld()
    const size = renderer.getDrawingBufferSize(new T.Vector2())
    const refining = !panorama && !interactive && count > 1
    const pixels = photo
      ? software
        ? 900000
        : refining
          ? 8500000
          : 2300000
      : interactive
        ? software
          ? 26000
          : 310000
        : software
          ? 234000
          : refining
            ? 3200000
            : 960000
    const ratio = Math.min(1, Math.sqrt(pixels / (size.x * size.y)))
    const w = Math.max(1, Math.round(size.x * ratio)),
      h = Math.max(1, Math.round(size.y * ratio))
    const steps =
      refining && count >= 8 ? (photo ? 38 : 26) : photo ? 76 : interactive ? 20 : software ? 42 : 60
    uniforms.rayOffset.value = refining ? cloud : 0
    shared.travel.value.copy(velocity).multiplyScalar(refining && state.blur ? shutter / state.shutter : 0)
    const key = [
      w,
      h,
      steps,
      cloudDensity,
      cloudScale,
      weather,
      level,
      state.visibility,
      state.haze,
      state.time,
      ...uniforms.groundLight.value.toArray(),
      ...shared.sunlight.value.toArray(),
      ...shared.travel.value.toArray(),
      uniforms.rayOffset.value,
      ...camera.matrixWorld.elements,
      ...camera.projectionMatrix.elements,
      ...sun.toArray(),
    ].join()
    if (!panorama && key === previous) return
    if (!panorama) previous = key
    uniforms.stepCount.value = panorama ? 32 : steps
    uniforms.detail.value = !panorama && !interactive
    uniforms.panorama.value = panorama
    uniforms.invProj.value.copy(camera.projectionMatrixInverse)
    if (!panorama) buffers.setSize(w, h)
    renderer.setRenderTarget(panorama ? lighting : buffers)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
  }
  return {
    render,
    sample,
    shared,
    velocity,
    shadow: deck.shadow,
    prepare: deck.render,
    ground: uniforms.groundLight.value,
    map: buffers.texture,
    lighting: lighting.texture,
    noise,
  }
}
