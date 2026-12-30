import * as T from 'three'
import type { Model, Propeller, Settings } from './models'
import { spinnerSides } from './geometry'
import { flights } from './plateFlight'
import { beadTravel, surfaceWater, wetGlass } from './wet'

// A still exposure integrates the blade silhouettes over a short shutter
// interval. The angle is spatial, never time driven. The GLB keeps solid blades.
function propellerDisc(prop: Propeller) {
  const scale = prop.radius / 1.644
  const mat = new T.ShaderMaterial({
    uniforms: {
      period: { value: (2 * Math.PI) / prop.blades },
      yellow: { value: prop.yellowTips ? 1 : 0 },
      navy: { value: prop.navyBands ? 1 : 0 },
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
      uniform float illumination,warmth,sweep,period,yellow,navy;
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
        // Match the A-1H's white, red and white blade tips in the exposure.
        if(navy>.5){
          float stripe=smoothstep(1.514,1.53,r)-smoothstep(1.576,1.592,r);
          vec3 bands=mix(vec3(.84,.83,.78),vec3(.54,.038,.019),stripe);
          paint=mix(paint,bands,smoothstep(1.453,1.469,r));
        }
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
function perspex(sky: T.Texture, probe: T.CubeCamera, wingSurface: number) {
  return new T.ShaderMaterial({
    uniforms: {
      canopy: { value: 1 },
      behind: { value: null },
      transmitted: { value: null },
      wetFilm: { value: 0 },
      travel: { value: 0 },
      offset: { value: new T.Vector2() },
      separate: { value: false },
      sky: { value: sky },
      exterior: { value: probe.renderTarget.texture },
      capturePoint: { value: probe.position },
      wingSurface: { value: wingSurface },
      weather: { value: 1 },
      sunlight: { value: new T.Color() },
      sunVector: { value: new T.Vector3() },
    },
    vertexShader: `
      varying vec3 N,viewRay,up;
      varying vec2 pane;
      varying vec2 flow;
      varying float heightAboveWing;
      uniform float wingSurface;

      void main(){
        up=modelMatrix[1].xyz;
        heightAboveWing=position.y-wingSurface;
        N=mat3(modelMatrix)*normal;pane=uv;
        // All hoods are unwrapped rail to rail along V. Allow a little
        // outward drift from the crown as water runs aft along +X.
        flow=vec2(position.x,(uv.y-.5)*(1.55-.14*uv.x));

        viewRay=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 N,viewRay,up;
      varying vec2 pane;
      varying float heightAboveWing;

      uniform sampler2D sky, behind;
      uniform samplerCube exterior;
      uniform vec2 offset;
      uniform bool separate;
      uniform int weather;
      uniform float canopy;
      uniform vec3 sunVector, sunlight, capturePoint;
      ${wetGlass}
      float hash(vec2 p){return fract(sin(dot(p,vec2(34.56,41.27)))*7325.11);}

      void main(){
        // For the cropped reflection layer, test against the resolved
        // depth of the frame, crew and fuselage in the full-size image.
        if(separate){
          float z=texelFetch(behind,ivec2(gl_FragCoord.xy+offset),0).r;
          if(gl_FragCoord.z>z)discard;
        }
        vec3 dry=normalize(N),n=dry;
        float water=0.,pixel=.001;
        if(wetFilm>0.){
          vec2 dx=dFdx(flow),dy=dFdy(flow);
          pixel=max(.00001,max(length(dx),length(dy)));
          vec3 drops=beads(flow,pixel,1.);
          vec3 fine=beads(flow+3.1,pixel,.44);
          drops+=fine*(1.-drops.z)*min(1.,.73*wetFilm);
          drops+=rivulets(flow,pixel,travel)*(1.-drops.z);
          float amount=(.81*min(1.,wetFilm)+.19*max(0.,wetFilm-1.))*min(1.,canopy);
          water=amount*drops.z;
          // Reconstruct the local directions on both port and starboard,
          // including the reversed UV winding of the jet canopies.
          vec3 u=dFdx(viewRay)*dy.y-dFdy(viewRay)*dx.y;
          vec3 v=dFdy(viewRay)*dx.x-dFdx(viewRay)*dy.x;
          vec3 slope=u*(drops.x*inversesqrt(max(dot(u,u),1.e-28)))
                    +v*(drops.y*inversesqrt(max(dot(v,v),1.e-28)));
          n=normalize(dry+.94*amount*slope*sign(dx.x*dy.y-dx.y*dy.x));
        }
        vec3 eye=normalize(viewRay);
        vec3 r=reflect(eye,n);
        // Unpolarised Fresnel response of a thin acrylic sheet in air.
        // Include internal bounces between its two parallel interfaces.
        float cosine=clamp(dot(n,-eye),0.,1.);
        const float ior=1.49;
        float inside=sqrt(1.-(1.-cosine*cosine)/(ior*ior));
        vec2 a=vec2(cosine,cosine*ior), b=vec2(inside*ior,inside);
        vec2 f=(a-b)/(a+b);
        vec2 reflectance=f*f/(1.+f*f);
        float fresnel=reflectance.x+reflectance.y;
        vec2 st=vec2(.5+atan(r.z,r.x)/6.2831853,.5+asin(clamp(r.y,-1.,1.))/3.14159265);
        // Intersect a downward ray with the wing plane, then look back
        // from the cube probe to that hit. Multiply through by the slope
        // so the direction tends continuously to r at the horizon.
        vec3 fromProbe=cameraPosition+viewRay-capturePoint;
        vec3 localRay=normalize(r*heightAboveWing+fromProbe*max(0.,-dot(r,up)));
        float footprint=length(fwidth(localRay))*float(textureSize(exterior,0).x);
        vec4 aircraft=textureLod(exterior,localRay,max(.35,log2(max(.01,footprint*.42))));
        vec3 environment=aircraft.rgb+(1.-aircraft.a)*texture2D(sky,st).rgb;
        // Suppress subpixel scratches in wide views. A clean edge can
        // still pick up a strong reflection at a grazing angle.
        float detail=1.-smoothstep(.001,.006,length(fwidth(pane)));
        float edge=min(pane.y,1.-pane.y);
        float dust=.085*exp(-155.*edge)+.016*detail*hash(floor(pane*1270.));
        float trace=abs(fract(18.*pane.y+.34*sin(22.*pane.x)+.33)-.5);
        float scratch=(1.-smoothstep(0.,.017,trace))*smoothstep(.92,.99,hash(floor(pane*vec2(19.,59.))));
        float scatter=dust+detail*scratch*.098+water*.125;
        float reflection=min(1.,canopy*(fresnel+scatter));
        float transmission=(1.-reflection)*exp(-.058*canopy/inside);
        float mu=clamp(dot(r,sunVector),0.,1.);
        float glint=pow(mu,9900.)*12.+pow(mu,1450.)*.64+pow(mu,116.)*.048;
        vec3 sun=sunlight*glint*(weather<2 ? 1. : .015);
        vec3 reflected=reflection*(environment*vec3(.94,.99,1.02)+sun*5.);
        // Bend the underlying image through the water-air interface. The
        // isolated pane reads the exposed film before the optical composite.
        // Never pull a nearer canopy frame into the bead.
        if(separate && water>0.){
          vec3 bend=refract(eye,n,.75)-refract(eye,dry,.75);
          vec2 size=vec2(textureSize(transmitted,0));
          vec2 shift=(mat3(viewMatrix)*bend).xy*min(.012/pixel,.012*size.x);
          vec2 spot=clamp(gl_FragCoord.xy+offset+shift,vec2(.5),size-.5);
          if(gl_FragCoord.z<=texelFetch(behind,ivec2(spot),0).r){
            float through=transmission*water;
            reflected+=through*textureLod(transmitted,spot/size,0.).rgb;
            transmission-=through;
          }
        }
        gl_FragColor=vec4(reflected,1.-transmission);
      }`,
    // Premultiplied reflection over either a clear layer or the live drag preview.
    depthWrite: false,
    transparent: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    toneMapped: false,
  })
}

// BMW 801 C/D handbook p. 42. A stationary photograph integrates the
// geared fan over the same shutter interval as the three propeller blades.
function fanExposure(blades: T.Object3D) {
  const film = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { sweep: { value: 0 }, illumination: { value: 1 } },
    vertexShader: `
      varying vec2 plane;
      void main(){
        plane=position.yz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 plane;
      uniform float sweep,illumination;
      // Integrated angular coverage of a periodic train of projected
      // blades. Include complete passages, even at long exposure times.
      float integrated(float angle,float pitch,float width){
        float x=angle+.5*width;
        return floor(x/pitch)*width+min(width,mod(x,pitch));
      }
      void main(){
        float pitch=6.28318530718/12.;
        float angle=atan(plane.y,plane.x);
        float chord=.075*cos(.6)+.010*sin(.6);
        float width=min(pitch,2.*asin(chord/(2.*length(plane))));
        float covered=integrated(angle+sweep,pitch,width)-integrated(angle-sweep,pitch,width);
        float alpha=clamp(covered/(2.*sweep),0.,1.);
        gl_FragColor=vec4(vec3(.029,.033,.031)*illumination,alpha);
      }`,
  })
  const annulus = new T.Mesh(new T.RingGeometry(0.13, 0.38, 96).rotateY(Math.PI / 2), film)
  annulus.name = 'Cooling fan exposure'
  annulus.position.x = 0.622
  // Exclude the transparent annulus from tap focus. The stopped vanes
  // remain part of the unmodified GLB and the opaque path-traced scene.
  annulus.raycast = () => {}
  blades.parent!.add(annulus)
  return (state: Settings, illumination: number) => {
    film.uniforms.sweep.value = (3.2 * state.rpm * Math.PI) / (60 * state.shutter)
    film.uniforms.illumination.value = illumination
    blades.visible = !state.blur
    annulus.visible = state.blur
  }
}

function propellerExposure(blades: T.Object3D, prop: Propeller) {
  // A local shaft frame pairs the blades and spinner even on a twin.
  const aircraft = blades.parent!
  const disc = propellerDisc(prop)
  // A reflected disc reverses the curvature of the blade sweep.
  if (blades.userData.counterRotating) disc.scale.z = -1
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

export function optics(aircraft: T.Group, sky: T.Texture, probe: T.CubeCamera, model: Model) {
  const { prop, wingSurface } = model
  const hood = aircraft.getObjectByName('Perspex hood') as T.Mesh
  const glass = perspex(sky, probe, wingSurface)
  hood.material = glass
  hood.renderOrder = 2
  const exposures: ReturnType<typeof propellerExposure>[] = []
  if (prop) {
    const rotors: T.Object3D[] = []
    aircraft.traverse((part) => {
      if (part.name === 'Propeller') rotors.push(part)
    })
    for (const blades of rotors) exposures.push(propellerExposure(blades, prop))
    const fan = aircraft.getObjectByName('BMW 801 cooling fan')
    if (fan) exposures.push(fanExposure(fan))
  }
  return (state: Settings, sun: T.Vector3, day: number, warmth: number, sunlight: T.Color) => {
    const { weather } = state
    const illumination = (0.08 + 0.92 * day) * (weather === 3 ? 0.74 : 1)
    for (const expose of exposures) expose(state, illumination, warmth)
    glass.uniforms.canopy.value = state.canopy
    glass.uniforms.wetFilm.value = surfaceWater(state)
    glass.uniforms.travel.value = beadTravel(flights[model.terrain].speed, state)
    glass.uniforms.sunlight.value.copy(sunlight)
    glass.uniforms.sunVector.value.copy(sun)
    glass.uniforms.weather.value = weather
  }
}
