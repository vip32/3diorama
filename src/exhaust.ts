import * as T from 'three'
import { isJet, jetOutlet, jetProfiles } from './jetPower'
import type { AircraftId } from './settings'

// Model-space outlet centres in metres, before the factory's origin offset.
// Side stacks use the merged flow at the last pipe on each bank.
// On the Lightning the outlets sit on top of the booms, pointing up.
// A zero half-spacing denotes a single central nozzle. The downstream
// lengths, spreading rates and angular deflections are appearance estimates.
const wakes: Record<
  AircraftId,
  [x: number, y: number, halfSpacing: number, radius: number, length: number, spread: number, angle: number]
> = {
  f4: [13.815, -0.213, 0.612, 0.415, 12.8, 0.09, 0.0027],
  uh1h: [6.097, 2.348, 0, 0.273, 2.25, 0.108, 0.0012],
  ah1g: [6.82, 1.976, 0, 0.242, 2.1, 0.108, 0.0012],
  ch47a: [13.69, 3.54, 1.345, 0.267, 2.4, 0.103, 0.0012],
  f105d: [19.634, 0, 0, 0.433, 9.1, 0.098, 0.003],
  f8e: [16.01, 0.2135, 0, 0.445, 8.2, 0.091, 0.0028],
  f5a: [14.308, 0, 0.308, 0.237, 6, 0.09, 0.0022],
  a1h: [1.86, 0.072, 0.738, 0.097, 2.43, 0.153, 0.0011],
  mig21: [13.02, 0.005, 0, 0.432, 7.8, 0.095, 0.0029],
  // Outer fishtail stacks turn upwards over the two wings.
  bf110: [2.839, 0.062, 2.84, 0.057, 1.65, 0.119, 0.00094],
  p38: [5.465, 0.52, 96 * 0.0254, 0.113, 2.28, 0.13, 0.0011],
  p51: [2.115, 0.075, 0.49, 0.052, 1.68, 0.119, 0.00095],
  hurricane: [1.875, 0.088, 0.554, 0.058, 1.61, 0.12, 0.001],
  spitfire: [1.852, 0.094, 0.472, 0.06, 1.65, 0.12, 0.001],
  bf109: [1.714, -0.058, 0.44, 0.05, 1.56, 0.12, 0.00097],
  fw190: [1.96, -0.575, 0.429, 0.045, 1.58, 0.128, 0.00097],
  il2: [2.239, 0.179, 0.613, 0.073, 1.89, 0.12, 0.0011],
  stuka: [2.17, -0.141, 0.584, 0.067, 1.91, 0.12, 0.001],
}

export type Airframe = { id: AircraftId; root: T.Object3D }

export function exhaust() {
  const uniforms = {
    wakeBounds: { value: new T.Vector4() },
    wakeEye: { value: new T.Vector3() },
    wakeRotation: { value: new T.Matrix3() },
    wakeLens: { value: new T.Vector4() },
    wakeCone: { value: new T.Vector4() },
    wakeAngle: { value: 0 },
    jetGas: { value: new T.Vector4() },
    jetTint: { value: new T.Vector3() },
    wakeSplay: { value: 0 },
  }
  const local = new T.Matrix4()
  const clip = new T.Matrix4()
  const point = new T.Vector4()
  function update(camera: T.PerspectiveCamera, aircraft: Airframe, strength: number) {
    uniforms.wakeAngle.value = 0
    const gas = uniforms.jetGas.value.set(0, 0, 0, 0)
    const { id, root } = aircraft
    const engine = jetOutlet(root)
    if (!engine && strength <= 0) return
    const [lip, axis, separation, coldRadius, length, spread, angle] = wakes[id]
    // The moving iris may be recessed inside a stationary outer shroud.
    const x = engine?.outlet.end ?? lip
    const y = engine?.outlet.y ?? axis
    const spacing = engine ? Math.abs(engine.outlet.z) : separation
    const radius = engine ? engine.outlet[engine.power] : coldRadius
    const power = engine?.power
    const heat = power === 'afterburner' ? 1.65 : power === 'military' ? 1.18 : engine ? 0.62 : 1
    // The short side stacks eject outboard before the slipstream draws
    // the hot gas aft. Parallel cones would run inside the wider cowling.
    // The Lightning’s two wakes follow the boom axes in the slipstream.
    const splay = spacing === 0 || id === 'f4' || id === 'f5a' || id === 'p38' || id === 'ch47a' ? 0 : 0.095
    root.updateWorldMatrix(true, false)
    local.copy(root.matrixWorld).invert().multiply(camera.matrixWorld)
    clip.copy(local).invert().premultiply(camera.projectionMatrix)
    // Conservative bounds of both tapered volumes on this aperture sample.
    // The full ray calculation runs only in the rectangle behind the engines.
    let inFront = false,
      left = 1,
      right = 0,
      top = 0,
      bottom = 1
    for (const distance of [0, length]) {
      const r = radius + spread * distance
      for (const up of [-r, r])
        for (const side of [-1, 1]) {
          point.set(x + distance, y + up, side * (spacing + distance * splay + r), 1).applyMatrix4(clip)
          // A camera may be inside the plume. Retain the whole sensor when
          // the bounding volume crosses the eye plane.
          if (point.w <= 0) {
            left = bottom = 0
            right = top = 1
            continue
          }
          inFront = true
          const u = T.MathUtils.clamp(0.5 + (0.5 * point.x) / point.w, 0, 1),
            v = T.MathUtils.clamp(0.5 + (0.5 * point.y) / point.w, 0, 1)
          left = Math.min(left, u)
          right = Math.max(right, u)
          bottom = Math.min(bottom, v)
          top = Math.max(top, v)
        }
    }
    if (!inFront || right <= left || top <= bottom) return
    uniforms.wakeBounds.value.set(left, bottom, right, top)
    const m = camera.projectionMatrix.elements
    uniforms.wakeLens.value.set(m[0], m[5], m[8], m[9])
    uniforms.wakeRotation.value.setFromMatrix4(local)
    const eye = uniforms.wakeEye.value.setFromMatrixPosition(local)
    eye.x -= x
    eye.y -= y
    uniforms.wakeCone.value.set(spacing, radius, length, spread)
    uniforms.wakeSplay.value = splay
    uniforms.wakeAngle.value = angle * strength * heat
    if (engine && isJet(id)) {
      const profile = jetProfiles[id]
      const lit = power === 'afterburner',
        dry = power === 'military'
      uniforms.jetTint.value.fromArray(profile.tint)
      gas.set(
        profile.smoke * (lit ? 0.04 : dry ? 1 : 0.26),
        x - profile.holder,
        lit ? profile.length : 0,
        lit ? 1 : dry ? 0.021 : 0,
      )
    }
  }
  return { uniforms, update }
}

// Refract the current linear exposure, before integrating aperture samples.
// A frozen density field in aircraft coordinates follows bank and dive.
export const exhaustShader = `
uniform vec4 wakeBounds, wakeLens, wakeCone;
uniform vec3 wakeEye;
// Extinction, flameholder depth, luminous stream length, chamber brightness.
uniform vec4 jetGas;
uniform vec3 jetTint;
uniform mat3 wakeRotation;
uniform float wakeAngle, wakeSplay;

// Trilinear value noise with an analytic gradient. The gradient deflects
// light across a density boundary, leaving uniform regions undistorted.
vec4 wakeCorners(vec3 p){
  vec4 v=fract((dot(p,vec3(1.,57.,113.))+vec4(0.,1.,57.,58.))*.1031);
  v*=v+33.33;
  return fract(v*(v+v));
}
vec3 densityGradient(vec3 p){
  vec3 cell=floor(p), f=fract(p);
  vec3 s=f*f*(3.-2.*f);
  vec4 a=wakeCorners(cell), b=wakeCorners(cell+vec3(0.,0.,1.));
  vec4 v=mix(a,b,s.z);
  vec2 dz=mix(b.xz-a.xz,b.yw-a.yw,s.x);
  return 6.*f*(1.-f)*vec3(mix(v.y-v.x,v.w-v.z,s.y),
    mix(v.z-v.x,v.w-v.y,s.x),mix(dz.x,dz.y,s.y));
}

vec2 gasInterval(vec3 origin,vec3 ray,float limit,float radius,float extent,float spread){
  // Clip against both end planes and the first visible surface. Ray
  // parameters are camera depths in metres, not radial distances.
  float dx=abs(ray.x)<1.e-7 ? 1.e-7 : ray.x;
  vec2 ends=(vec2(0.,extent)-origin.x)/dx;
  float lo=max(zNear,min(ends.x,ends.y)), hi=min(limit,max(ends.x,ends.y));
  if(hi<=lo)return vec2(0.);
  vec3 a=origin+ray*lo, b=origin+ray*hi;
  // Divide by the local cone radius. The projected line crosses a unit
  // circle, even looking straight along the jet. Undo that perspective
  // division to recover the visible chord and its midpoint.
  float ra=radius+spread*a.x, rb=radius+spread*b.x;
  vec2 p=a.yz/ra, d=b.yz/rb-p;
  float dd=max(dot(d,d),1.e-12);
  float center=-dot(p,d)/dd;
  vec2 closest=p+d*center;
  float span=1.-dot(closest,closest);
  if(span<=0.)return vec2(0.);
  float halfChord=sqrt(span/dd);
  vec2 uv=clamp(center+vec2(-halfChord,halfChord),0.,1.);
  if(uv.x>=uv.y)return vec2(0.);
  return mix(vec2(lo),vec2(hi),uv*ra/mix(vec2(rb),vec2(ra),uv));
}

vec3 plume(vec3 origin,vec3 ray,float limit,float side,float seed){
  float radius=wakeCone.y, extent=wakeCone.z, spread=wakeCone.w;
  float splay=side*wakeSplay;
  origin.z-=side*wakeCone.x+splay*origin.x;
  ray.z-=splay*ray.x;
  vec2 t=gasInterval(origin,ray,limit,radius,extent,spread);
  if(t.y<=t.x)return vec3(0.);
  float depthHere=.5*(t.x+t.y);
  vec3 at=origin+ray*depthHere;
  float r=radius+spread*at.x;
  float lengthInGas=(t.y-t.x)*length(ray);
  float density=smoothstep(0.,.9,lengthInGas/r)*(1.-smoothstep(.42,1.,length(at.yz)/r));
  density*=smoothstep(0.,radius,at.x)*(1.-smoothstep(.08,1.,at.x/extent));
  // Refraction moves a nearby subject much less than the ground at infinity.
  float separation=max(0.,1.-depthHere/limit);
  // Keep the short turbulent boundary layer legible against the cowl.
  // The clipped chord above still vanishes at the visible surface.
  if(wakeSplay>0.)separation=sqrt(min(1.,3.*separation));
  density*=limit>.999*zFar ? 1. : separation;
  if(density<.001)return vec3(0.);
  float scale=1./(.052+.19*radius+.024*at.x);
  float footprint=2.*depthHere*pixel.y*scale/wakeLens.y;
  vec3 q=at*vec3(.62,1.,1.)*scale+vec3(seed,13.,8.);
  vec3 g=densityGradient(q);
  g+=.59*(1.-smoothstep(.14,.55,footprint))*densityGradient(2.76*q.zxy+12.37).yzx;
  g.x=g.x*.62-splay*g.z;
  return g*density*(1.-smoothstep(.36,1.,footprint));
}

vec3 wakeRay(vec2 uv){
  return vec3((uv*2.-1.+wakeLens.zw)/wakeLens.xy,-1.);
}

bool outsideWake(vec2 uv){
  return any(lessThan(uv,wakeBounds.xy)) || any(greaterThan(uv,wakeBounds.zw));
}

vec2 refractedUV(vec2 uv,float z){
  if(wakeAngle<=0. || outsideWake(uv))return uv;
  vec3 eyeRay=wakeRay(uv);
  vec3 ray=wakeRotation*eyeRay;
  float limit=1./z, spacing=wakeCone.x;
  vec3 g=plume(wakeEye,ray,limit,1.,7.);
  if(spacing>0.)g+=plume(wakeEye,ray,limit,-1.,29.);
  vec3 bend=g*wakeRotation;
  vec2 shift=(bend.xy+bend.z*eyeRay.xy)*(.5*wakeAngle)*wakeLens.xy;
  if(dot(shift,shift)<1.e-15)return uv;
  vec2 target=uv+shift;
  if(any(lessThan(target,vec2(0.))) || any(greaterThan(target,vec2(1.))))return uv;
  // Reject foreground pixels in the displaced bilinear footprint. A wing
  // or nearby tail crossing the plume must not smear onto the landscape.
  ivec2 tap=ivec2(floor(target/pixel-.5)), last=textureSize(depth,0)-1;
  float nearest=1.;
  for(int j=0;j<2;j++)for(int i=0;i<2;i++)
    nearest=min(nearest,texelFetch(depth,clamp(tap+ivec2(i,j),ivec2(0),last),0).r);
  return mix(1./zNear,1./zFar,nearest)>z+.002 ? uv : target;
}

// A stationary, aircraft-space field. The view and aperture can move
// through the gas without changing the engine or the instant photographed.
float eddy(vec3 p){
  vec3 cell=floor(p), f=fract(p);
  vec3 s=f*f*(3.-2.*f);
  vec4 v=mix(wakeCorners(cell),wakeCorners(cell+vec3(0.,0.,1.)),s.z);
  return mix(mix(v.x,v.y,s.x),mix(v.z,v.w,s.x),s.y);
}

// The dry J79 leaves a particularly conspicuous pair of carbon trails.
// Approximate the optical thickness over the visible chord of each wake.
float soot(vec3 o,vec3 ray,float limit,float seed){
  vec2 t=gasInterval(o,ray,limit,wakeCone.y,wakeCone.z,wakeCone.w);
  if(t.y<=t.x)return 0.;
  vec3 p=o+ray*(.5*(t.x+t.y));
  float r=wakeCone.y+wakeCone.w*p.x;
  vec3 q=p*vec3(.78,2.,2.)/wakeCone.y+seed;
  float streak=eddy(q)+.48*eddy(q*2.7);
  float core=1.-smoothstep(.2,.98,length(p.yz)/r+.14*(streak-.7));
  float fade=smoothstep(0.,1.4*wakeCone.y,p.x)*(1.-smoothstep(.22,1.,p.x/wakeCone.z));
  return jetGas.x*core*fade*(.42+.88*streak)*min(3.,(t.y-t.x)*length(ray)*wakeCone.y/(r*r));
}

// Look through the moving throat to the first real surface. Intervening
// flame gutters, centrebodies and stays break up the brighter chamber.
// Reflected light on the liner falls away towards the cooler lip.
vec3 chamber(vec3 o,vec3 ray,float limit,float seed){
  float radius=wakeCone.y;
  vec3 hit=o+ray*limit;
  float d=-hit.x;
  if(o.x<=0. || ray.x>=0. || d<-.012 || d>jetGas.y+.5)return vec3(0.);
  float throat=length(o.yz-ray.yz*(o.x/ray.x))/radius;
  float opening=1.-smoothstep(.985,1.04,throat);
  if(opening<=0.)return vec3(0.);
  vec3 p=hit/radius;
  float r=length(p.yz);
  float depth=clamp(d/jetGas.y,0.,1.);
  float hot=smoothstep(.043,.106,d-jetGas.y)*(1.-smoothstep(.77,1.02,r));
  float swirl=eddy(p*vec3(2.,5.,5.)+seed)+.32*eddy(p*13.-seed);
  float metal=.037+.26*depth*depth+.11*smoothstep(.92,1.,depth);
  float fire=hot*(.7+2.55*swirl)*(.12+.88*smoothstep(.075,.38,r));
  return opening*jetGas.w*(vec3(1.,.232,.057)*metal*(.61+.62*swirl)
    +(jetTint+vec3(0.,.11,.1)*swirl)*fire);
}

// Integrate emission over a depth-clipped volume outside the nozzle. The
// expanding and contracting shock cells weaken as the shear layer spreads.
vec3 reheat(vec3 o,vec3 ray,float limit,float seed){
  float radius=wakeCone.y, extent=jetGas.z;
  vec2 t=gasInterval(o,ray,limit,radius,extent,.032);
  if(t.y<=t.x)return vec3(0.);
  vec3 first=o+ray*t.x, stepRay=ray*((t.y-t.x)/12.);
  vec2 energy=vec2(0.);
  for(int i=0;i<12;i++){
    vec3 p=(first+stepRay*(float(i)+.5))/radius;
    float u=p.x*radius/extent;
    float roll=eddy(p*vec3(1.7,5.,5.)+seed)-.5;
    float r=length(p.yz)+(.085+.34*u)*roll;
    // A continuous shear layer around a brighter train of compressions.
    // The compressed core pinches between the progressively shorter cells.
    float phase=p.x*(.47+.086*u)+.055*roll+.0007*seed;
    float cell=abs(2.*fract(phase)-1.);
    float edge=.875-.12*cell-.12*u;
    float gas=1.-smoothstep(edge-.29-.16*u,edge+.09+.22*u,r);
    float core=1.-smoothstep(.20,.49,r+.47*cell+.065*roll);
    float stream=1.-smoothstep(.14,.66,r+.08*cell);
    float fade=(1.-smoothstep(.07,1.,u))*(1.+.69*roll);
    energy+=fade*vec2(gas*(1.-.72*u),(.24*stream+.76*core)*(1.-u));
  }
  // Limit veiling on axial shots, where the hot column fills the frame.
  vec2 light=1.-exp(-energy*length(stepRay)/radius*.72);
  float axial=abs(ray.x)/length(ray);
  float veil=1.-.72*smoothstep(.55,1.,axial);
  return veil*(jetTint*vec3(.46,.29,.45)*light.x
    +mix(jetTint,vec3(1.,.63,.43),.48)*1.52*light.y);
}

vec3 exhaustLight(vec3 color,vec2 uv,float z){
  if(jetGas.y<=0. || outsideWake(uv))return color;
  vec3 ray=wakeRotation*wakeRay(uv);
  float limit=1./z;
  float smoke=0.;
  vec3 emission=vec3(0.);
  for(int i=0;i<2;i++){
    if(i==1 && wakeCone.x==0.)break;
    float seed=i==0 ? 13. : 59.;
    vec3 o=wakeEye;
    o.z+=i==0 ? -wakeCone.x : wakeCone.x;
    smoke+=soot(o,ray,limit,seed);
    if(jetGas.w>0.)emission+=chamber(o,ray,limit,seed);
    if(jetGas.z>0.)emission+=reheat(o,ray,limit,seed);
  }
  return mix(vec3(.019,.017,.016),color,exp(-smoke))+emission;
}
`
