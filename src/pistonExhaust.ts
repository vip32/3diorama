import * as T from 'three'
import { maxPorts, pistonEngine, pistonProfiles } from './pistonPower'
import { sunHeight } from './sunPath'

const vectors = () => Array.from({ length: maxPorts }, () => new T.Vector4())
const turn = 3.6 // distance in bore radii before the slipstream dominates
const spread = 0.108

// Index the screen bounds for each port separately. The four banks of a
// Bf 110 can occupy very small, widely separated areas in a full-aircraft view.
export function pistonExhaust() {
  const uniforms = {
    portCount: { value: 0 },
    portMouth: { value: vectors() },
    portAxis: { value: vectors() },
    portBounds: { value: vectors() },
    portSection: { value: Array.from({ length: maxPorts }, () => new T.Vector2()) },
    pistonGas: { value: new T.Vector4() },
  }
  const point = new T.Vector4()
  const axis = new T.Vector3()
  const station = new T.Vector3()
  function update(
    id: keyof typeof pistonProfiles,
    root: T.Object3D,
    clip: T.Matrix4,
    bounds: T.Vector4,
    time: number,
  ) {
    const engine = pistonEngine(root)
    if (!engine) return 0
    const { ports, power } = engine
    const { reach, smoke, light, phase } = pistonProfiles[id]
    const full = power === 'full',
      cruise = power === 'cruise'
    const strength = full ? 1 : cruise ? 0.26 : 0.63
    const length = reach * (0.44 + 0.56 * strength)
    // Keep daylight combustion faint. At twilight the exposure picks up
    // short, unequal flashes at individual ejectors, well inside the wake.
    const dusk = 1 - T.MathUtils.smoothstep(sunHeight(time), -0.07, 0.17)
    uniforms.pistonGas.value.set(
      length,
      smoke * strength ** 1.65,
      light * strength ** 2 * (0.055 + 0.53 * dusk),
      strength,
    )
    bounds.set(1, 1, 0, 0)
    for (const [i, port] of ports.entries()) {
      const { centre, radius, direction } = port
      axis.copy(direction)
      // Let the upward turbo discharge start clear of the horizontal
      // shield. Direct side ejectors already have a strong aft component.
      axis.x += 0.36
      axis.normalize()
      let inFront = false
      const rect = uniforms.portBounds.value[uniforms.portCount.value].set(1, 1, 0, 0)
      function include(r: number) {
        for (const dx of [-r, r])
          for (const dy of [-r, r])
            for (const dz of [-r, r]) {
              point.set(station.x + dx, station.y + dy, station.z + dz, 1).applyMatrix4(clip)
              if (point.w <= 0) {
                rect.set(0, 0, 1, 1)
                continue
              }
              inFront = true
              const x = T.MathUtils.clamp(0.5 + (0.5 * point.x) / point.w, 0, 1)
              const y = T.MathUtils.clamp(0.5 + (0.5 * point.y) / point.w, 0, 1)
              rect.x = Math.min(rect.x, x)
              rect.y = Math.min(rect.y, y)
              rect.z = Math.max(rect.z, x)
              rect.w = Math.max(rect.w, y)
            }
      }
      const stretch = Math.sqrt(port.aspect)
      const halfSpan = radius * Math.max(stretch, 1 / stretch)
      station.copy(centre)
      // Include the lip and the first section of the bore as well as gas.
      include(1.45 * halfSpan)
      station.addScaledVector(axis, turn * radius)
      include(1.4 * halfSpan)
      station.x += length
      station.y += axis.y * 0.15 * length
      station.z += axis.z * 0.15 * length
      include(1.4 * radius + spread * length)
      if (!inFront || rect.z <= rect.x || rect.w <= rect.y) continue
      bounds.x = Math.min(bounds.x, rect.x)
      bounds.y = Math.min(bounds.y, rect.y)
      bounds.z = Math.max(bounds.z, rect.z)
      bounds.w = Math.max(bounds.w, rect.w)
      const n = uniforms.portCount.value++
      uniforms.portMouth.value[n].set(centre.x, centre.y, centre.z, radius)
      uniforms.portSection.value[n].set(stretch, port.hub)
      // The seed belongs to this physical port even when the camera
      // moves another one out of the crop.
      // Separate the noise fields by 19 cells and distribute the pulse
      // phases (the fractional part) by the golden ratio.
      uniforms.portAxis.value[n].set(axis.x, axis.y, axis.z, 7 + phase + i * 19.618034)
    }
    return uniforms.portCount.value ? 0.00133 * strength : 0
  }
  return { uniforms, update }
}

// One depth-clipped ray through the hot core and the longer, entrained
// stream. Accumulate optical thickness and light before the film curve.
export const pistonShader = `
uniform int portCount;
uniform vec4 portMouth[${maxPorts}], portAxis[${maxPorts}], portBounds[${maxPorts}];
uniform vec2 portSection[${maxPorts}];
uniform vec4 pistonGas;

vec3 pistonFlow(vec2 uv,vec3 ray,float limit,out vec4 vapour){
  vec3 bend=vec3(0.);
  vapour=vec4(0.);
  for(int i=0;i<portCount;i++){
    vec4 box=portBounds[i];
    if(any(lessThan(uv,box.xy)) || any(greaterThan(uv,box.zw)))continue;
    vec3 origin=wakeEye-portMouth[i].xyz, axis=portAxis[i].xyz;
    float r=portMouth[i].w, seed=portAxis[i].w;
    vec3 up=normalize(vec3(-axis.y,axis.x,0.));
    mat3 frame=mat3(axis,up,cross(axis,up));
    // Match the narrow, flared mouths as well as the round pipes.
    // Normalize the ellipse without changing its area or ray parameter.
    float stretch=portSection[i].x, hub=portSection[i].y;
    vec3 scale=vec3(1.,1./stretch,stretch);
    vec3 o=(origin*frame)*scale, d=(ray*frame)*scale;
    float turn=${turn}*r;
    // A still catches the cylinders at different points in their cycles.
    bool turbine=hub>0.;
    float firing=smoothstep(.48,.98,fract(seed));
    if(!turbine && firing>0.){
      // Return a little light to the first visible surface of the bore
      // and rim. Test the actual depth so it cannot wash over the cowl.
      vec3 surface=(o+d*limit)/r;
      float rim=1.-smoothstep(.88,1.43,length(surface.yz));
      rim*=1.-smoothstep(.08,1.1,abs(surface.x));
      vapour.rgb+=pistonGas.z*firing*firing*rim*vec3(.029,.039,.084);
    }
    vec2 t=gasInterval(o,d,limit,r,turn,.105);
    if(t.y>t.x){
      vec3 stepRay=d*((t.y-t.x)/4.);
      vec3 first=o+d*t.x;
      vec3 light=vec3(0.);
      float mass=0.;
      for(int j=0;j<4;j++){
        vec3 p=(first+stepRay*(float(j)+.5))/r;
        float u=p.x/${turn};
        float roll=eddy(p*vec3(1.3,2.4,2.4)+seed)-.5;
        float radial=length(p.yz)/(1.+.105*p.x)+.33*roll;
        // The turbine's raised cap blocks the centre of its outlet.
        // Mixing fills the gap downstream. No direct flame through the wheel.
        float annulus=smoothstep(hub-.08,hub+.055,length(p.yz)+1.4*u);
        float stream=turbine ? annulus*(1.-smoothstep(.82,1.,radial)) : 1.-smoothstep(.26,1.,radial);
        if(!turbine){
          // A narrow, broken tongue survives downstream of the blue
          // root only on the few cylinders caught discharging hot gas.
          float ripple=eddy(p*vec3(2.6,6.,6.)-seed)-.5;
          float mixing=roll+.48*ripple;
          float reach=(.14+.86*firing)*(.38+.62*pistonGas.w);
          float age=u/reach;
          float edge=radial+.55*age+.39*mixing;
          float tongue=(1.-smoothstep(.43,1.,edge))*(1.-smoothstep(.4,1.,age));
          float hot=tongue*(.027+1.23*firing*firing)*(.92-.82*mixing);
          light+=hot*mix(vec3(.25,.42,1.),vec3(1.,.33,.066),smoothstep(.07,.55,u-.21*mixing));
        }
        mass+=stream*(1.-smoothstep(.56,1.,u));
      }
      float thickness=length(stepRay/scale)/r;
      vapour+=vec4(pistonGas.z*light,pistonGas.y*.44*mass)*thickness;
      vec3 q=(first+stepRay*2.)/r;
      bend+=frame*densityGradient(q+seed)*(.24*mass*min(1.,thickness));
    }
    // Disturb the cowl and wing behind each stack. An upward or downward
    // stream bends aft, keeping a little of its original lateral velocity.
    o=origin-axis*turn;
    d=ray;
    vec2 drift=.15*axis.yz;
    o.yz-=drift*o.x;
    d.yz-=drift*d.x;
    float extent=pistonGas.x;
    t=gasInterval(o,d,limit,1.4*r,extent,${spread});
    if(t.y<=t.x)continue;
    float mid=.5*(t.x+t.y);
    vec3 p=o+d*mid;
    float width=1.4*r+${spread}*p.x;
    vec3 q=p*vec3(.69,1.7,1.7)/(1.65*r+.044*p.x)+seed;
    float streak=eddy(q)+.45*eddy(q*2.7)-.725;
    float radial=length(p.yz)/width+.22*streak;
    float fade=(1.-smoothstep(.18,1.,p.x/extent))*smoothstep(0.,r,p.x);
    float amount=fade*(1.-smoothstep(.22,.99,radial))*min(2.4,(t.y-t.x)*length(ray)/width);
    vapour.a+=pistonGas.y*amount*(.84+.92*streak)*r/width;
    float separation=sqrt(clamp(3.*(1.-mid/limit),0.,1.));
    float footprint=2.*mid*pixel.y/(width*wakeLens.y);
    vec3 g=densityGradient(q)+.44*densityGradient(2.7*q+5.);
    bend+=g*amount*separation*(1.-smoothstep(.2,.82,footprint));
  }
  return bend;
}
`
