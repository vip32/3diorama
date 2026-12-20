import * as T from 'three'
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
precision highp sampler3D;
uniform sampler3D volume;
uniform float level, sunlight, stepCount, cloudDensity, cloudScale;
uniform int weather;
uniform vec3 sunVector;
${skyDirection}

float profile(float height){
  return smoothstep(.02,.23,height)*(1.-smoothstep(.38,1.,height));
}
float shape(vec3 p){
  return texture(volume,p*vec3(.00134,.00152,.00134)).r;
}
float field(vec3 p,float h,float threshold){
  float n=shape(p);
  float d=n-threshold-.45*(1.-profile(h));
  if(d<-.14)return 0.;
  float fine=texture(volume,p.zxy*.00546).r;
  float small=texture(volume,p.yzx*.0259).r;
  // Fine, irregular erosion matters most on the translucent fringe.
  if(d<.15 && stepCount>32.){
    float edge=texture(volume,p.xzy*.073).r;
    d+=(edge-.55)*.067;
  }
  d+=(fine-.49)*.31+(small-.59)*.087;
  return smoothstep(-.011,.125,d)*profile(h);
}

void main(){
  vec3 dir=skyDirection();
  float base=-361.+level*228.;
  float thickness=(weather>=2?268.:228.)+smoothstep(.7,1.,level)*36.;
  // Keep the focus clear even if the viewer peers into the top of a cloud.
  float start=57.,stop=824.;
  if(dir.y>0.)stop=min(stop,(base+thickness-cameraPosition.y)/dir.y);
  else if(dir.y<0.) {
    start=max(start,(base+thickness-cameraPosition.y)/dir.y);
    stop=min(stop,(base-cameraPosition.y)/dir.y);
  }
  if(stop<=start||level<.004||weather==0){gl_FragColor=vec4(0.);return;}
  float delta=(stop-start)/stepCount;
  vec3 hash=fract(gl_FragCoord.xyx*.1031);
  hash+=dot(hash,hash.yzx+33.33);
  // Complementary offsets in each 2x2 quad give a stable spatial average.
  float jitter=.25*fract((hash.x+hash.y)*hash.z)+.5*mod(gl_FragCoord.x-.5,2.)+.25*mod(gl_FragCoord.y-.5,2.);
  float threshold=weather==1?.57:weather==2?.472:.495;
  float mu=max(0.,dot(dir,sunVector));
  float forward=pow(mu,9.)+.52*pow(mu,38.);
  vec3 color=vec3(0.);
  float trans=1.;
  vec3 dark=weather==3?vec3(.181,.248,.347):vec3(.245,.342,.473);
  vec3 bright=weather==3?vec3(.69,.75,.81):vec3(1.115,1.064,.987);
  for(int i=0;i<80;i++){
    if(float(i)>=stepCount||trans<.012)break;
    float t=start+(float(i)+jitter)*delta;
    vec3 loc=cameraPosition+dir*t;
    float h=(loc.y-base)/thickness;
    // Smaller lobes rise from the upper third of the bank. Project the
    // wind shear into the same sample space for both view and solar rays.
    vec3 p=loc/cloudScale+vec3(114.,0.,263.);
    p.xz+=vec2(29.,-11.)*h*h;
    float density=field(p,h,threshold);
    if(density<.001)continue;
    density*=smoothstep(68.,201.,t)*(1.-smoothstep(598.,824.,t));
    float a=1.-exp(-density*delta*.112*cloudDensity);
    // Approximate optical depth toward the sun. Rapid steps near the sample
    // retain small cast shadows, the wide last probe samples the larger bank.
    float occ=0.;
    for(int j=0;j<5;j++){
      float r=6.7*exp2(float(j));
      float ht=h+(sunVector.y*r)/thickness;
      vec3 q=p+sunVector*r/cloudScale;
      q.xz+=vec2(29.,-11.)*(ht*ht-h*h);
      occ+=max(shape(q)-threshold+.04-.45*(1.-profile(ht)),0.)*(.92+.40*float(j));
    }
    // Include broad multiple scattering along with the brighter forward lobe.
    float lightThrough=.73*exp(-3.2*occ)+.27*exp(-.77*occ);
    float rim=exp(-3.4*density)*forward*lightThrough;
    float diffuse=.013+.256*h+.766*lightThrough+.18*rim;
    float soft=.26+.53*h;
    float lighting=mix(soft,diffuse,sunlight);
    lighting+=.217*forward*lightThrough*sunlight;
    vec3 shade=mix(dark,bright,clamp(lighting,0.,1.));
    float depth= .32*(1.-exp(-.0014*t));
    shade=mix(shade,weather==3?vec3(.535,.61,.695):vec3(.839,.876,.937),depth);
    color+=shade*trans*a;
    trans*=1.-a;
  }
  gl_FragColor=vec4(color,1.-trans)*smoothstep(.01,.32,level);
}`

export function cloudVolume(software: boolean) {
  const noise = new T.Data3DTexture(embeddedBytes(noiseUrl), 128, 128, 128)
  noise.format = T.RedFormat
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.wrapS = noise.wrapT = noise.wrapR = T.RepeatWrapping
  noise.needsUpdate = true
  const scene = new T.Scene()
  const buffers = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false })
  const lighting = new T.WebGLRenderTarget(software ? 192 : 320, software ? 96 : 160, { depthBuffer: false })
  lighting.texture.wrapS = T.RepeatWrapping
  const material = new T.ShaderMaterial({
    uniforms: {
      volume: { value: noise },
      panorama: { value: false },
      weather: { value: 1 },
      level: { value: 0.62 },
      sunVector: { value: new T.Vector3() },
      invProj: { value: new T.Matrix4() },
      sunlight: { value: 0.9 },
      stepCount: { value: 40 },
      cloudDensity: { value: 1 },
      cloudScale: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: viewRay,
    fragmentShader: march,
    toneMapped: false,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  scene.add(quad)
  // Reuse a view until the ray directions, cloud deck, or lighting change.
  let previous = ''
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
    const pixels = photo
      ? software
        ? 900000
        : 2300000
      : interactive
        ? software
          ? 26000
          : 310000
        : software
          ? 234000
          : 960000
    const ratio = Math.min(1, Math.sqrt(pixels / (size.x * size.y)))
    const w = Math.round(size.x * ratio),
      h = Math.round(size.y * ratio)
    const steps = photo ? 76 : interactive ? 20 : software ? 42 : 60
    const key = [
      w,
      h,
      steps,
      cloudDensity,
      cloudScale,
      ...camera.matrixWorld.elements,
      ...camera.projectionMatrix.elements,
      weather,
      level,
      ...sun.toArray(),
    ].join()
    if (!panorama && key === previous) return
    if (!panorama) previous = key
    const u = material.uniforms
    u.stepCount.value = panorama ? 32 : steps
    u.panorama.value = panorama
    u.sunVector.value.copy(sun)
    u.sunlight.value = weather === 1 ? 1 : weather === 2 ? 0.37 : 0.64
    u.invProj.value.copy(camera.projectionMatrixInverse)
    u.cloudDensity.value = cloudDensity
    u.cloudScale.value = cloudScale
    u.level.value = level
    u.weather.value = weather
    if (!panorama) buffers.setSize(w, h)
    renderer.setRenderTarget(panorama ? lighting : buffers)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
  }
  return { render, map: buffers.texture, lighting: lighting.texture, noise }
}
