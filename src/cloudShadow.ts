import * as T from 'three'
import type { Settings } from './settings'

// One field in metres for the eye and the light. The low-frequency coverage
// and cross-wind distortion break up repetition of the 128³ cellular tile.
export const cloudField = `
precision highp sampler3D;
uniform sampler3D volume;
uniform float level, cloudDensity, cloudScale;
uniform int weather;
float deckBase(){return -361.+level*228.;}
float deckHeight(){return (weather>=2?268.:228.)+smoothstep(.7,1.,level)*36.;}
float field(vec3 loc,float h,bool detail){
  float profile=smoothstep(.02,.23,h)*(1.-smoothstep(.38,1.,h));
  if(profile<=0.)return 0.;
  float threshold=weather==1?.57:weather==2?.472:.495;
  vec3 p=loc/cloudScale+vec3(114.,0.,263.);
  p.xz+=vec2(29.,-11.)*h*h;
  float cover=texture(volume,vec3(p.xz*.00053,.32)).r-.5;
  p.xz+=vec2(-13.,17.)*cover;
  float d=texture(volume,p*vec3(.00134,.00152,.00134)).r-threshold+.18*cover-.45*(1.-profile);
  if(d<-.14)return 0.;
  d+=(texture(volume,p.zxy*.00546).r-.49)*.31;
  if(d<.19){
    d+=(texture(volume,p.yzx*.0259).r-.59)*.087;
    if(detail)d+=(texture(volume,p.xzy*.073).r-.55)*.067;
  }
  // Fade by world distance, so light and eye agree on the clear corridor.
  float t=length(loc);
  return smoothstep(-.011,.125,d)*profile*smoothstep(68.,201.,t)*(1.-smoothstep(598.,824.,t));
}
`

// A compact deep shadow map. RGB stores the nearest and farthest occupied
// distances from the sun and the extinction-weighted mean. Premultiplying
// by optical depth avoids interpolating empty texels into a false caster.
export const cloudTransmittance = `
uniform sampler2D deckMap;
uniform mat3 toDeck;
uniform float deckOpacity;
float cloudTau(vec3 point){
  if(deckOpacity==0.)return 0.;
  vec3 p=toDeck*point/1664.+.5;
  if(any(lessThan(p.xy,vec2(0.)))||any(greaterThan(p.xy,vec2(1.))))return 0.;
  vec4 sampleDepth=textureLod(deckMap,p.xy,0.);
  if(sampleDepth.a<.0001)return 0.;
  vec3 bounds=sampleDepth.rgb/sampleDepth.a;
  float t=clamp((p.z-bounds.x)/max(.004,bounds.y-bounds.x),0.,1.);
  float middle=clamp((bounds.z-bounds.x)/max(.004,bounds.y-bounds.x),.12,.88);
  float covered=t<middle?.5*t/middle:1.-.5*(1.-t)/(1.-middle);
  return 32.*sampleDepth.a*covered;
}
float cloudSun(vec3 point){return mix(1.,exp(-cloudTau(point)),deckOpacity);}
`

export function deckBasis(sun: T.Vector3) {
  const x = new T.Vector3(-sun.z, 0, sun.x).normalize()
  if (!x.lengthSq()) x.set(1, 0, 0)
  const y = new T.Vector3().crossVectors(x, sun)
  return new T.Matrix3().set(x.x, x.y, x.z, y.x, y.y, y.z, -sun.x, -sun.y, -sun.z)
}

export function cloudShadow(noise: T.Data3DTexture, software: boolean, half: boolean) {
  const size = software ? 160 : 512
  const map = new T.WebGLRenderTarget(size, size, {
    depthBuffer: false,
    type: half ? T.HalfFloatType : T.UnsignedByteType,
  })
  const shadow = {
    toDeck: { value: new T.Matrix3() },
    deckMap: { value: map.texture },
    deckOpacity: { value: 0 },
  }
  const field = {
    volume: { value: noise },
    level: { value: 0 },
    weather: { value: 0 },
    cloudScale: { value: 1 },
    cloudDensity: { value: 1 },
  }
  const scene = new T.Scene()
  const camera = new T.Camera()
  const material = new T.ShaderMaterial({
    uniforms: { ...field, toDeck: shadow.toDeck },
    vertexShader: `varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      ${cloudField}
      uniform mat3 toDeck;
      varying vec2 st;
      void main(){
        vec3 origin=vec3(st-.5,-.5)*1664.*toDeck;
        vec3 dir=vec3(0.,0.,1.)*toDeck;
        float start=max(0.,(origin.y-deckBase()-deckHeight())/max(.0001,-dir.y));
        float stop=min(1664.,(origin.y-deckBase())/max(.0001,-dir.y));
        gl_FragColor=vec4(0.);
        if(stop<=start)return;
        float ds=(stop-start)/${software ? 24 : 56}.;
        float front=1664.,back=0.,sum=0.,mean=0.;
        for(int i=0;i<${software ? 24 : 56};i++){
          float t=start+(float(i)+.5)*ds;
          vec3 point=origin+dir*t;
          float d=field(point,(point.y-deckBase())/deckHeight(),false);
          if(d<.002)continue;
          front=min(front,t-.5*ds);
          back=t+.5*ds;
          sum+=d;
          mean+=d*t;
        }
        if(sum>0.){
          float tau=min(1.,sum*ds*.112*cloudDensity/32.);
          gl_FragColor=vec4(vec3(front,back,mean/sum)/1664.,1.)*tau;
        }
      }`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  scene.add(quad)
  let previous = ''
  function render(renderer: T.WebGLRenderer, state: Settings, sun: T.Vector3) {
    const { weather, cloud, cloudScale, cloudDensity } = state
    field.level.value = cloud / 100
    field.weather.value = weather
    field.cloudScale.value = cloudScale
    field.cloudDensity.value = cloudDensity
    shadow.deckOpacity.value = weather && cloudDensity && sun.y > 0 ? T.MathUtils.smoothstep(cloud, 1, 32) : 0
    if (!shadow.deckOpacity.value) return
    const key = [weather, cloud, cloudScale, cloudDensity, ...sun.toArray()].join()
    if (key === previous) return
    previous = key
    shadow.toDeck.value.copy(deckBasis(sun))
    renderer.setRenderTarget(map)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
  }
  return { render, shadow, field }
}
