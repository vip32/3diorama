import * as T from 'three'
import { sunAngle, sunHeight } from './sunPath'

// Spherical atmospheric paths in kilometres. One set of optical coefficients
// for the direct solar illuminant on the aircraft and all three sky tables.
const rayleigh = new T.Vector3(0.005802, 0.013558, 0.0331)
const ozone = new T.Vector3(0.00065, 0.001881, 0.000085)
const radius = 6371
const top = radius + 80
export function solarTransmission(elevation: number, altitude: number, aerosol: number) {
  const r = radius + altitude
  const projected = r * elevation
  if (projected < 0 && r * r - projected * projected < radius * radius) return new T.Color(0, 0, 0)
  const distance = Math.sqrt(projected * projected + top * top - r * r) - projected
  let air = 0,
    dust = 0,
    oz = 0,
    last = 0
  for (let i = 1; i <= 24; i++) {
    const end = distance * (i / 24) ** 2
    const t = (last + end) * 0.5
    const h = Math.max(0, Math.sqrt(r * r + t * (t + 2 * projected)) - radius)
    air += (end - last) * Math.exp(-h / 8)
    dust += (end - last) * Math.exp(-h / 1.2)
    oz += (end - last) * Math.max(0, 1 - Math.abs(h - 25) / 15)
    last = end
  }
  const trans = (channel: 'x' | 'y' | 'z') =>
    Math.exp(-air * rayleigh[channel] - dust * aerosol - oz * ozone[channel])
  return new T.Color(trans('x'), trans('y'), trans('z'))
}

const atmosphere = `
varying vec2 st;
uniform float height, aerosol, altitude;
const float R=${radius}.;
const float top=${top}.;
const vec3 rayleigh=vec3(${rayleigh.toArray()});
const vec3 ozone=vec3(${ozone.toArray()});
float exitDistance(vec3 p,vec3 d){
  float a=dot(p,d);
  return -a+sqrt(a*a+top*top-dot(p,p));
}
vec3 density(vec3 p) {
  float h=max(0.,length(p)-R);
  return vec3(exp(-h*.125),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.));
}
vec3 optical(vec3 path) {
  return rayleigh*path.x+aerosol*path.y+ozone*path.z;
}
`

// Bias samples towards the horizon and the denser lower atmosphere.
const transmittance = `
${atmosphere}
void main(){
  float y=st.x*1.2-.2;
  vec3 sun=vec3(sqrt(max(0.,1.-y*y)),y,0.);
  vec3 point=vec3(0.,R+80.*st.y*st.y,0.);
  if(y<0. && point.y*point.y*(1.-y*y)<R*R){gl_FragColor=vec4(0.);return;}
  float end=exitDistance(point,sun);
  vec3 depth=vec3(0.);
  float last=0.;
  for(int j=1;j<=24;j++){
    float s=float(j)/24.;
    float t=end*s*s;
    depth+=density(point+sun*(t+last)*.5)*(t-last);
    last=t;
  }
  gl_FragColor=vec4(exp(-optical(depth)),1.);
}`

const lookup = `
uniform sampler2D solarLut;
vec2 coordinates(vec3 point,vec3 sun){
  float r=length(point);
  return vec2((dot(point,sun)/r+.2)/1.2,sqrt(max(0.,r-R)/80.));
}
vec3 toSun(vec3 point,vec3 sun){
  return textureLod(solarLut,coordinates(point,sun),0.).rgb;
}`

// Integrate isotropic scattering over the sphere; f is the fraction
// returned after one bounce. Sum the remaining geometric series L/(1-f).
const multiple = `
${atmosphere}
${lookup}
void main(){
  float y=st.x*1.2-.2;
  vec3 sun=vec3(sqrt(max(0.,1.-y*y)),y,0.);
  vec3 point=vec3(0.,R+80.*st.y*st.y,0.);
  vec3 L=vec3(0.),f=vec3(0.);
  for(int i=0;i<16;i++){
    float z=(float(i)+.5)/8.-1.;
    float a=2.399963*float(i);
    vec3 dir=vec3(sqrt(1.-z*z)*cos(a),z,sqrt(1.-z*z)*sin(a));
    float b=point.y*z,disc=b*b+R*R-point.y*point.y;
    bool ground=b<0.&&disc>0.;
    float end=ground?-b-sqrt(disc):exitDistance(point,dir);
    vec3 T=vec3(1.);
    float last=0.;
    for(int j=1;j<=10;j++){
      float t=end*pow(float(j)*.1,2.);
      vec3 p=point+dir*(t+last)*.5;
      vec3 path=density(p)*(t-last);
      vec3 tau=optical(path);
      vec3 tr=exp(-tau);
      vec3 source=T*(1.-tr)*(rayleigh*path.x+aerosol*.91*path.y)/max(tau,vec3(1.e-6));
      L+=source*toSun(p,sun);
      f+=source;
      T*=tr;
      last=t;
    }
    if(ground){
      vec3 p=point+dir*end;
      L+=T*toSun(p,sun)*max(0.,dot(normalize(p),sun))*.56;
    }
  }
  gl_FragColor=vec4(L/max(vec3(2.),16.-f),1.);
}`

const integrate = `
${atmosphere}
${lookup}
uniform sampler2D multipleLut;
void main(){
  float y=st.y*st.y*1.012-.012;
  float x=sqrt(max(0.,1.-y*y));
  float az=st.x*3.14159265;
  vec3 dir=vec3(x*cos(az),y,x*sin(az));
  vec3 sun=vec3(sqrt(1.-height*height),height,0.);
  vec3 eye=vec3(0.,R+altitude,0.);
  float end=exitDistance(eye,dir);
  vec3 tau=vec3(0.),air=vec3(0.),dust=vec3(0.),diffuse=vec3(0.);
  float last=0.;
  for(int i=1;i<=20;i++){
    float s=float(i)/20.;
    float t=end*s*s;
    vec3 loc=eye+dir*(t+last)*.5;
    vec3 segment=density(loc)*(t-last);
    vec3 eyeTrans=exp(-optical(tau+.5*segment));
    vec3 transmission=eyeTrans*toSun(loc,sun);
    air+=transmission*segment.x;
    dust+=transmission*segment.y;
    diffuse+=eyeTrans*textureLod(multipleLut,coordinates(loc,sun),0.).rgb*
             (segment.x*rayleigh+segment.y*aerosol*.91);
    tau+=segment;
    last=t;
  }
  float mu=dot(dir,sun);
  float g=.795;
  float molecular=.0596831*(1.+mu*mu);
  float particle=.1193662*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  vec3 result=(air*molecular*rayleigh+dust*particle*aerosol*.91+diffuse*.0795775)*vec3(16.8,17.4,18.3);
  gl_FragColor=vec4(sqrt(result/(1.+result)),1.);
}`

// Shared by the background and the curved Perspex reflections.
export const scatter = `
uniform sampler2D radiance;
uniform vec3 sunVector;
vec3 skylight(vec3 direction){
  float angle=acos(clamp(dot(normalize(direction.xz+1.e-7),normalize(sunVector.xz)),-1.,1.));
  vec2 uv=vec2(angle/3.14159265,sqrt(max(0.,direction.y+.012)/1.012));
  vec3 v=texture2D(radiance,uv).rgb;
  return v*v/max(vec3(.006),1.-v*v);
}`

export function daylight() {
  const camera = new T.Camera()
  const uniforms = { height: { value: 0 }, aerosol: { value: 0 }, altitude: { value: 1.6 } }
  function pass(w: number, h: number, fragmentShader: string, inputs: Record<string, T.IUniform>) {
    const target = new T.WebGLRenderTarget(w, h, { depthBuffer: false })
    const scene = new T.Scene()
    const shader = new T.ShaderMaterial({
      uniforms: { ...uniforms, ...inputs },
      vertexShader: `varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), shader)
    quad.frustumCulled = false
    scene.add(quad)
    return {
      value: target.texture,
      draw(renderer: T.WebGLRenderer) {
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
      },
    }
  }
  const solarLut = pass(256, 64, transmittance, {})
  const multipleLut = pass(32, 32, multiple, { solarLut })
  const sky = pass(256, 128, integrate, { solarLut, multipleLut })
  let dirty = true,
    medium = true
  function set(time: number, visibility: number, weather: number, azimuth: number, altitude = 1.6) {
    const hour = sunAngle(time)
    const height = sunHeight(time)
    const heading = hour - 1.255 + azimuth
    const radius = Math.sqrt(1 - height * height)
    const dir = new T.Vector3(radius * Math.sin(heading), height, -radius * Math.cos(heading))
    const aerosol = 0.0037 + (0.0041 + 0.15 * (1 - visibility / 50) ** 3) + weather * 0.0007
    if (aerosol !== uniforms.aerosol.value) medium = true
    if (height !== uniforms.height.value || altitude !== uniforms.altitude.value || medium) dirty = true
    uniforms.height.value = height
    uniforms.aerosol.value = aerosol
    uniforms.altitude.value = altitude
    const color = solarTransmission(height, altitude, aerosol)
    const power = T.MathUtils.smoothstep(height, -0.02, 0.04)
    // The local path spans at most a kilometre and is effectively a
    // homogeneous slab. Use the same extinction per metre across all layers.
    const extinction = 0.003912 / visibility
    const warm = 1 - T.MathUtils.smoothstep(height, 0.05, 0.69)
    const haze = new T.Color(0.56, 0.685, 0.813).lerp(
      new T.Color(0.855, 0.496, 0.284),
      warm * (weather >= 2 ? 0.29 : 1),
    )
    if (weather === 3) haze.setRGB(0.213, 0.284, 0.409)
    haze.multiplyScalar(0.1 + 0.9 * T.MathUtils.smoothstep(height, -0.14, 0.095))
    return { dir, color, power, haze, extinction }
  }
  function render(renderer: T.WebGLRenderer) {
    if (!dirty) return
    if (medium) {
      solarLut.draw(renderer)
      multipleLut.draw(renderer)
      medium = false
    }
    sky.draw(renderer)
    renderer.setRenderTarget(null)
    dirty = false
  }
  return { set, render, map: sky.value }
}
