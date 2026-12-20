import * as T from 'three'
import type { Propeller, Settings } from './models'
import { spinnerSides } from './geometry'

// A still exposure integrates the blade silhouettes over a short shutter
// interval. The angle is spatial, never time driven. The GLB keeps solid blades.
function propellerDisc(prop: Propeller) {
  const scale = prop.radius / 1.644
  const mat = new T.ShaderMaterial({
    uniforms: {
      period: { value: (2 * Math.PI) / prop.blades },
      yellow: { value: prop.yellowTips ? 1 : 0 },
      size: { value: scale },
      sweep: { value: 0.29 },
      illumination: { value: 1 },
      warmth: { value: 0 },
    },
    vertexShader: `
      uniform float size;
      varying vec3 entry,localEye;
      void main(){
        entry=position/size;
        // The spinner's frame is rigid, so its inverse rotation is its transpose.
        localEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)/size;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 entry,localEye;
      uniform float illumination,warmth,sweep,period,yellow;
      vec4 shutter(vec2 plane){
        float r=length(plane);
        if(r>1.65||r<.28)return vec4(0.);
        float halfWidth=mix(.073,.135,smoothstep(.35,.91,r))*(1.-.49*smoothstep(1.13,1.66,r));
        halfWidth*=sqrt(1.-smoothstep(1.578,1.644,r));
        float w=asin(halfWidth/r);
        float a=atan(plane.y,plane.x);
        float blade=abs(mod(a-.485-.028*sin((r-.32)*2.65)+.5*period,period)-.5*period);
        // Angular coverage of a blade, including the next blade when
        // the shutter stays open for more than one blade spacing.
        float arc=clamp(sweep+w-blade,0.,min(2.*sweep,2.*w));
        arc+=clamp(sweep+w+blade-period,0.,min(2.*sweep,2.*w));
        float alpha=min(1.,arc/(2.*sweep));
        alpha+=.57*(1.-smoothstep(.306,.365,r));
        float tip=yellow*smoothstep(1.53,1.549,r);
        vec3 paint=mix(vec3(.016,.018,.02)+.028*pow(max(0.,cos(a*2.-.74)),4.),vec3(.98,.56,.03),tip);
        paint*=illumination*mix(vec3(1.),vec3(1.1,.89,.76),warmth);
        alpha=min(alpha,1.);
        return vec4(paint*alpha,alpha);
      }
      void main(){
        // Sample through a thin volume in side views. A flat disc would
        // vanish as soon as the photographer looks along the blade tips.
        vec3 dir=normalize(entry-localEye);
        vec4 color=vec4(0.);
        if(abs(dir.x)>.27){
          color=shutter(entry.yz-dir.yz*entry.x/dir.x);
        }else{
          vec3 farPlane=(sign(dir)*vec3(.068,1.65,1.65)-entry)/(dir+1.e-7);
          float chord=min(farPlane.x,min(farPlane.y,farPlane.z));
          for(int i=0;i<16;i++){
            vec3 p=entry+dir*(float(i)+.5)*chord/16.;
            float halfDepth=mix(.066,.03,smoothstep(.72,1.65,length(p.yz)));
            float falloff=1.-smoothstep(.72,1.,abs(p.x)/halfDepth);
            color+=shutter(p.yz)*falloff/(16.*1.72*halfDepth);
          }
          // Compute transmittance through the overlap of near and far
          // arcs. Avoid a solid dark stripe in an edge-on photograph.
          float coverage=1.-exp(-color.a*min(.42,chord*.82));
          color*=coverage/max(color.a,.0001);
        }
        if(color.a<.0005)discard;
        gl_FragColor=vec4(color.rgb/color.a,min(1.,color.a));
      }`,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
  })
  const mesh = new T.Mesh(new T.BoxGeometry(0.136 * scale, 3.3 * scale, 3.3 * scale), mat)
  mesh.position.x = prop.x
  mesh.name = 'Propeller exposure'
  return mesh
}

// A thin transparent canopy needs strong sky reflections at grazing angles,
// while remaining almost clear when photographed head-on.
function perspex(sky: T.Texture, exterior: T.CubeTexture) {
  return new T.ShaderMaterial({
    uniforms: {
      canopy: { value: 1 },
      sky: { value: sky },
      exterior: { value: exterior },
      weather: { value: 1 },
      illumination: { value: 1 },
      warmth: { value: 0 },
      sunVector: { value: new T.Vector3() },
    },
    vertexShader: `
      varying vec3 N,viewRay;varying vec2 pane;

      void main(){
        N=mat3(modelMatrix)*normal;pane=uv;

        viewRay=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 N,viewRay;varying vec2 pane;

      uniform sampler2D sky; uniform samplerCube exterior;
      uniform int weather;
      uniform float illumination,warmth,canopy;
      uniform vec3 sunVector;
      float hash(vec2 p){return fract(sin(dot(p,vec2(34.56,41.27)))*7325.11);}

      void main(){
        vec3 n=normalize(N);
        vec3 eye=normalize(viewRay);
        vec3 r=reflect(eye,n);
        float grazing=pow(1.-clamp(dot(n,-eye),0.,1.),5.);
        vec2 st=vec2(.5+atan(r.z,r.x)/6.2831853,.5+asin(clamp(r.y,-1.,1.))/3.14159265);
        vec4 aircraft=textureLod(exterior,r,.44);
        vec3 environment=aircraft.rgb+(1.-aircraft.a)*texture2D(sky,st).rgb;
        float mu=max(0.,dot(r,sunVector));
        float highlight=pow(mu,9900.)*14.+pow(mu,1450.)*.83+pow(mu,116.)*.133;
        highlight*=weather<2?smoothstep(0.,.094,sunVector.y):.025;
        float edge=min(pane.y,1.-pane.y);
        float dust=.198*exp(-155.*edge)+.036*hash(floor(pane*1270.));
        float shine=.097+.851*grazing+.013*max(0.,r.y)+dust;
        float trace=abs(fract(18.*pane.y+.34*sin(22.*pane.x)+.33)-.5);
        float scratch=(1.-smoothstep(.0,.017,trace))*smoothstep(.92,.99,hash(floor(pane*vec2(19.,59.))));
        float seal=exp(-250.*edge)+exp(-265.*abs(pane.x-.358))+exp(-228.*abs(pane.x-.75));
        shine+=scratch*.14+.31*seal;
        vec3 color=environment*vec3(.84,.966,1.04)+illumination*vec3(.006,.013,.017);
        gl_FragColor=vec4(color+vec3(1.,.91,.73)*highlight,clamp((shine+.74*highlight)*canopy,0.,.986));
      }`,
    // The thin glass still defines an optical surface for the depth pass.
    depthWrite: true,
    transparent: true,
    toneMapped: false,
  })
}

function propellerExposure(aircraft: T.Group, prop: Propeller) {
  const blades = aircraft.getObjectByName('Propeller')!
  const disc = propellerDisc(prop)
  aircraft.add(disc)
  // Contact patches of the parked blades average out during an exposure.
  const spinner = aircraft.getObjectByName('Spinner') as T.Mesh
  const contacts = spinner.geometry.getAttribute('color')
  const averaged = contacts.clone()
  const samples = spinnerSides + 1
  for (let i = 0; i < contacts.count; i += samples) {
    let sum = 0
    for (let j = 0; j < samples; j++) sum += contacts.getX(i + j)
    const grey = sum / samples
    for (let j = 0; j < samples; j++) averaged.setXYZ(i + j, grey, grey, grey)
  }
  return (state: Settings, illumination: number, warmth: number) => {
    const { blur } = state
    disc.material.uniforms.illumination.value = illumination
    disc.material.uniforms.warmth.value = warmth
    disc.material.uniforms.sweep.value = ((state.rpm / 60) * Math.PI) / state.shutter
    spinner.geometry.setAttribute('color', blur ? averaged : contacts)
    blades.visible = !blur
    disc.visible = blur
  }
}

export function optics(aircraft: T.Group, sky: T.Texture, exterior: T.CubeTexture, prop?: Propeller) {
  const hood = aircraft.getObjectByName('Perspex hood') as T.Mesh
  const glass = perspex(sky, exterior)
  hood.material = glass
  hood.renderOrder = 2
  const expose = prop && propellerExposure(aircraft, prop)
  return (state: Settings, sun: T.Vector3, day: number, warmth: number) => {
    const { weather } = state
    const illumination = (0.08 + 0.92 * day) * (weather === 3 ? 0.74 : 1)
    expose?.(state, illumination, warmth)
    glass.uniforms.canopy.value = state.canopy
    glass.uniforms.illumination.value = illumination
    glass.uniforms.warmth.value = warmth
    glass.uniforms.sunVector.value.copy(sun)
    glass.uniforms.weather.value = weather
  }
}
