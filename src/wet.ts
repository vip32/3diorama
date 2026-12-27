import * as T from 'three'
import type { Settings } from './settings'

// Moisture is transient and independent of the age of the paint. Keep the
// overcast case damp, with the much heavier runoff reserved for a storm.
export function surfaceWater({ weather, wetness }: Pick<Settings, 'weather' | 'wetness'>) {
  return (weather === 3 ? 1 : weather === 2 ? 0.22 : 0) * wetness
}

// A sliding bead travels much more slowly than the free stream. Its short
// exposure streak is distinct from the longer trail it has already left.
export function beadTravel(speed: number, state: Pick<Settings, 'blur' | 'shutter'>) {
  return state.blur ? Math.min(0.04, (0.016 * speed) / state.shutter) : 0
}

// On some aircraft the fuselage sheet continues under the cockpit floor.
// Sample its shelter from the hood's actual rail before banking the model.
// Continuous hoods use a symmetric grid with U running from nose to tail.
const railSegments = 24
export function canopyRail(aircraft: T.Group) {
  const rail = new Float32Array(3 * (railSegments + 1))
  const hood = aircraft.getObjectByName('Perspex hood')
  if (!(hood instanceof T.Mesh)) return rail
  const { position, uv } = hood.geometry.attributes
  hood.updateWorldMatrix(true, false)
  const points: T.Vector3[] = []
  for (let i = 0; i < position.count; i++) {
    if (uv.getY(i) === 0)
      points.push(new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(hood.matrixWorld))
  }
  // The Chinook has separate panes set into openings in the metalwork.
  // With no continuous sill or skin beneath it, leave the skin exposed.
  if (!points.length) return rail
  const sample = new T.Vector3()
  for (let i = 0; i <= railSegments; i++) {
    const u = (i * (points.length - 1)) / railSegments
    sample.lerpVectors(points[Math.floor(u)], points[Math.ceil(u)], u % 1)
    sample.z = Math.abs(sample.z)
    sample.toArray(rail, i * 3)
  }
  return rail
}

// Both glazing and panels use metres with +X downstream. The slope of
// each bead redirects the existing reflection as the camera moves.
const waterShapes = `
uniform float wetFilm, travel;
vec3 dropSeed(vec2 cell){
  vec3 p=fract(cell.xyx*vec3(.1031,.103,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
}
// Return the lateral slopes of a rounded cap and its filtered coverage.
vec3 cap(vec2 d,float radius,float pixel){
  float width=min(.85,.55*pixel/radius);
  float area=(1.-smoothstep(1.-width,1.+width,length(d)))
    *(1.-smoothstep(.88,2.4,pixel/radius));
  return vec3(d*area,area);
}
vec3 beads(vec2 at,float pixel,float scale){
  vec2 stepSize=vec2(.016,.011)*scale;
  vec2 cell=at/stepSize;
  // Stagger the rows and bend them in longer streams. Leave intermittent
  // dry lanes rather than distributing one bright bead per visible cell.
  cell.y+=.62*sin(at.x*14.+.7*sin(at.y*31.))+.18*sin(at.x*59.+at.y*13.);
  cell.x+=fract(floor(cell.y)*.618034);
  vec3 seed=dropSeed(floor(cell));
  vec2 p=(fract(cell)-.5-(seed.xy-.5)*vec2(.42,.43))*stepSize;
  float band=sin(130.*at.y+.8*sin(19.*at.x))+sin(47.*at.y+4.*at.x);
  float r=scale*(.00057+.00176*seed.z*seed.z);
  float density=smoothstep(.15,.55,seed.z+.21*band+.18*(wetFilm-1.));
  return density*cap(p/(r*vec2(1.+.55*seed.y,1.)),r,pixel);
}
vec3 rivulets(vec2 at,float pixel,float movement){
  vec2 cell=at/vec2(.18,.024);
  cell.x+=fract(floor(cell.y)*.381966);
  vec3 seed=dropSeed(floor(cell));
  vec2 p=(fract(cell)-vec2(.52+.18*seed.x,.25+.5*seed.y))*vec2(.18,.024);
  float r=.00095+.00155*seed.z;
  // Wind pulls the head aft. The taper toward the nose wanders slightly
  // and breaks up where the drop ran out of water.
  float trail=.018+.073*seed.x;
  float t=clamp(-p.x/trail,0.,1.);
  p.y+=t*.0026*sin(8.*t+seed.y*14.);
  float width=r*mix(.63,.18,t);
  vec3 line=cap(vec2(0.,p.y/width),width,pixel)*smoothstep(0.,.09,t)*(1.-smoothstep(.5,1.,t));
  float smear=movement*seed.z;
  vec2 q=vec2(p.x-clamp(p.x,0.,smear),p.y);
  vec3 head=cap(q/(r*vec2(1.7,1.)),r,pixel)*(r/(r+.16*smear));
  return head+line*(1.-head.z);
}
`

export const wetGlass = `
uniform sampler2D transmitted;
varying vec2 flow;
${waterShapes}
`

export const panelWater = `
${waterShapes}
uniform vec3 rainRail[${railSegments + 1}];
float rainExposure(vec3 p){
  float start=rainRail[0].x,end=rainRail[${railSegments}].x;
  if(p.x<=start || p.x>=end)return 1.;
  float u=(p.x-start)*${railSegments}./(end-start);
  int i=min(int(u),${railSegments - 1});
  vec3 rail=mix(rainRail[i],rainRail[i+1],u-float(i));
  // Only shelter the crown inside the sill, leaving the belly exposed.
  return 1.-smoothstep(0.,.015,rail.z-abs(p.z))*smoothstep(-.14,-.07,p.y-rail.y);
}
vec3 panelDrops(vec2 at,vec2 footprint,float pooling){
  // Long threads survive foreshortening along the airflow. Filter them
  // by their width, and the round beads by the larger pixel dimension.
  float pixel=max(footprint.x,footprint.y);
  vec3 drops=beads(at,pixel,1.54);
  vec3 fine=beads(at+2.71,pixel,.73);
  drops+=fine*(1.-drops.z)*min(1.,.64*wetFilm);
  drops*=pooling;
  // The slipstream leaves a thin track behind each larger sliding drop.
  // Two lengths and a gentle crossflow break up parallel rows of trails.
  at.y+=.003*sin(10.*at.x+18.*at.y)+.001*sin(34.*at.x-29.*at.y);
  vec2 scale=vec2(.49,.57);
  float across=max(.12*footprint.x,footprint.y);
  vec3 runs=rivulets(at*scale,across*scale.y,travel*scale.x);
  vec3 small=rivulets(at+1.79,across,travel);
  runs+=small*(1.-runs.z)*pooling;
  return runs+drops*(1.-runs.z);
}
// Blend projections at curved shoulders and wing roots, then project
// the combined gradient onto the local tangent plane.
vec4 runoff(vec3 p,vec3 n,float pooling){
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec3 pixel=sqrt(dx*dx+dy*dy);
  vec3 w=smoothstep(.32,.85,abs(n));
  w/=w.x+w.y+w.z;
  vec3 side=vec3(0.),top=vec3(0.),edge=vec3(0.);
  if(w.z>0.)side=panelDrops(p.xy+sign(n.z)*.73,pixel.xy,pooling);
  if(w.y>0.)top=panelDrops(p.xz+sign(n.y)*1.23,pixel.xz,pooling);
  // On the leading edge the flow divides. Avoid stretching the streaks
  // all the way around the lip as the chord goes nearly vertical.
  if(w.x>0.)edge=beads(p.yz,max(pixel.y,pixel.z),1.25)*pooling;
  vec3 slope=w.z*vec3(side.xy,0.)+w.y*vec3(top.x,0.,top.y)+w.x*vec3(0.,edge.xy);
  slope-=n*dot(slope,n);
  return vec4(slope,dot(w,vec3(edge.z,top.z,side.z)));
}
`

// Use airframe coordinates across paint seams and raised wing fittings.
// The transport atlas is a flat orthographic quad with no physical pose.
export const wetPaint = `
#ifdef PANEL_SKIN
  float water=0.,beading=0.,dropRoughness=.12;
  if(wetFilm>0.){
    float coverage=.64;
    if(!isOrthographic){
      vec3 p=(cameraPosition-vViewPosition*mat3(viewMatrix))*flightRotation;
      vec3 outward=nonPerturbedNormal*mat3(viewMatrix);
      vec3 local=outward*flightRotation;
      float top=outward.y;
      float front=-local.x;
      float exposed=rainExposure(p);
      p.y+=.023*p.x;
      float patches=textureLod(cloudNoise,p*vec3(.29,1.3,1.3),0.).r;
      float streaks=textureLod(cloudNoise,p*vec3(.88,11.3,11.3),0.).r;
      float footprint=length(fwidth(p));
      float detail=1.-smoothstep(.002,.021,footprint);
      coverage=exposed*(.59+.31*top+.30*max(0.,front))
        *(.63+.63*patches+.41*detail*(streaks-.5));
      float pooling=smoothstep(.18,.61,streaks+.36*(patches-.5)+.1*(wetFilm-1.));
      vec4 drops=runoff(p,local,pooling);
      float amount=min(1.,wetFilm*coverage*1.45)*detail;
      beading=amount*drops.w;
      // Broaden glints on partially resolved caps. A single bright
      // sample should not cover an entire pixel as the camera recedes.
      dropRoughness+=.14*smoothstep(.0007,.005,footprint);
      // Limit only the slopes that would turn away from the viewer.
      vec3 eye=normalize(vViewPosition);
      vec3 slope=mat3(viewMatrix)*flightRotation*drops.xyz;
      float limit=.78*max(0.,dot(normal,eye))/max(.001,-dot(slope,eye));
      normal=normalize(normal+slope*min(.86*amount,limit));
    }
    water=clamp(wetFilm*coverage+beading,0.,1.);
    // A water film deepens diffuse pigment most on a dry, matt finish.
    // Bare aluminium still gets a narrower reflection, with little colour loss.
    diffuseColor.rgb*=1.-water*(1.-metalnessFactor)*(.19+.15*roughnessFactor);
    roughnessFactor=mix(roughnessFactor,max(.13,roughnessFactor*.59),water);
    roughnessFactor=mix(roughnessFactor,dropRoughness,beading);
  }
#endif
`
