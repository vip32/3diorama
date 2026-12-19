import * as T from 'three'

// Single scattering along spherical atmospheric paths (kilometres). Cache
// radiance by elevation and relative solar azimuth, independent of the camera.
// Quadratic spacing keeps the densest samples at the optical horizon.
const integrate = `
varying vec2 st;
uniform float height, aerosol;
const float R=6371.;
const float top=6451.;
const vec3 rayleigh=vec3(.005802,.013558,.0331);
const vec3 ozone=vec3(.00065,.001881,.000085);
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
vec3 toSun(vec3 point,vec3 sun){
  float a=dot(point,sun);
  if(a<0. && dot(point,point)-a*a<R*R)return vec3(0.);
  float end=exitDistance(point,sun);
  vec3 depth=vec3(0.);
  float last=0.;
  for(int j=1;j<=8;j++){
    float s=float(j)/8.;
    float t=end*s*s;
    depth+=density(point+sun*(t+last)*.5)*(t-last);
    last=t;
  }
  return exp(-optical(depth));
}
void main(){
  float y=st.y*st.y*1.012-.012;
  float x=sqrt(max(0.,1.-y*y));
  float az=st.x*3.14159265;
  vec3 dir=vec3(x*cos(az),y,x*sin(az));
  vec3 sun=vec3(sqrt(1.-height*height),height,0.);
  vec3 eye=vec3(0.,R+1.6,0.);
  float end=exitDistance(eye,dir);
  vec3 tau=vec3(0.),air=vec3(0.),dust=vec3(0.);
  float last=0.;
  for(int i=1;i<=16;i++){
    float s=float(i)/16.;
    float t=end*s*s;
    vec3 loc=eye+dir*(t+last)*.5;
    vec3 segment=density(loc)*(t-last);
    vec3 transmission=exp(-optical(tau+.5*segment))*toSun(loc,sun);
    air+=transmission*segment.x;
    dust+=transmission*segment.y;
    tau+=segment;
    last=t;
  }
  float mu=dot(dir,sun);
  float g=.795;
  float molecular=.0596831*(1.+mu*mu);
  float particle=.1193662*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  vec3 result=(air*molecular*rayleigh+dust*particle*aerosol*.91)*vec3(16.8,17.4,18.3);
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
  const target = new T.WebGLRenderTarget(192, 96, { depthBuffer: false })
  const scene = new T.Scene()
  const camera = new T.Camera()
  const uniforms = { height: { value: 0 }, aerosol: { value: 0 } }
  const shader = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: integrate,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), shader)
  quad.frustumCulled = false
  scene.add(quad)
  let dirty = true
  function set(time: number, visibility: number, weather: number, azimuth: number) {
    const hour = (((time - 12.79) / 7.17) * Math.PI) / 2
    const height = 0.883 * Math.cos(hour)
    const heading = hour - 1.255 + azimuth
    const radius = Math.sqrt(1 - height * height)
    const dir = new T.Vector3(radius * Math.sin(heading), height, -radius * Math.cos(heading))
    const aerosol = 0.0037 + (0.0041 + 0.15 * (1 - visibility / 50) ** 3) + weather * 0.0007
    if (height !== uniforms.height.value || aerosol !== uniforms.aerosol.value) dirty = true
    uniforms.height.value = height
    uniforms.aerosol.value = aerosol
    // Approximate solar transmittance for the direct light on the metalwork.
    const airMass = 1 / (Math.max(0, height) + 0.028)
    const attenuation = Math.exp(-0.32 * aerosol * airMass)
    const color = new T.Color(
      1.04 * Math.exp(-0.039 * airMass),
      1.03 * Math.exp(-0.094 * airMass),
      Math.exp(-0.188 * airMass),
    )
    const power = attenuation * T.MathUtils.smoothstep(height, -0.02, 0.04)
    return { dir, color, power }
  }
  function render(renderer: T.WebGLRenderer) {
    if (!dirty) return
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    dirty = false
  }
  return { set, render, map: target.texture }
}
