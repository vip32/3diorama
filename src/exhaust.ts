import * as T from 'three'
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
  f4: [13.815, -0.213, 0.612, 0.415, 8.6, 0.09, 0.0027],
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
    wakeSplay: { value: 0 },
  }
  const local = new T.Matrix4()
  const clip = new T.Matrix4()
  const point = new T.Vector4()
  function update(camera: T.PerspectiveCamera, aircraft: Airframe, strength: number) {
    uniforms.wakeAngle.value = 0
    if (strength <= 0) return
    const { id, root } = aircraft
    const [x, y, spacing, radius, length, spread, angle] = wakes[id]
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
    uniforms.wakeAngle.value = angle * strength
  }
  return { uniforms, update }
}

// Refract the current linear exposure, before integrating aperture samples.
// A frozen density field in aircraft coordinates follows bank and dive.
export const exhaustShader = `
uniform vec4 wakeBounds, wakeLens, wakeCone;
uniform vec3 wakeEye;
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

vec3 plume(vec3 origin,vec3 ray,float limit,float side,float seed){
  float radius=wakeCone.y, extent=wakeCone.z, spread=wakeCone.w;
  float splay=side*wakeSplay;
  origin.z-=side*wakeCone.x+splay*origin.x;
  ray.z-=splay*ray.x;
  // Clip against both end planes and the first visible surface. Ray
  // parameters are camera depths in metres, not radial distances.
  float dx=abs(ray.x)<1.e-7 ? 1.e-7 : ray.x;
  vec2 ends=(vec2(0.,extent)-origin.x)/dx;
  float lo=max(zNear,min(ends.x,ends.y)), hi=min(limit,max(ends.x,ends.y));
  if(hi<=lo)return vec3(0.);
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
  if(span<=0.)return vec3(0.);
  float halfChord=sqrt(span/dd);
  vec2 uv=clamp(center+vec2(-halfChord,halfChord),0.,1.);
  if(uv.x>=uv.y)return vec3(0.);
  vec2 t=mix(vec2(lo),vec2(hi),uv*ra/mix(vec2(rb),vec2(ra),uv));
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

vec2 refractedUV(vec2 uv,float z){
  if(wakeAngle<=0. || any(lessThan(uv,wakeBounds.xy)) || any(greaterThan(uv,wakeBounds.zw)))return uv;
  vec3 eyeRay=vec3((uv*2.-1.+wakeLens.zw)/wakeLens.xy,-1.);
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
`
