import { screenReflections } from './reflections'
import { calibration as createCalibration, direct } from './dev/calibration'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Model, RotorExposure, Settings } from './models'
import type { CameraOffset } from './variations'
import type { BeforePass } from './dev/comparison'
import { lens, type TraceSample } from './lens'
import { exposureSample, sampleCamera, sampleSun, type ExposureSample } from './settle'
import type { Hood } from './photography'
import { plateLooks } from './plateLooks'
import { terrainDetail } from './terrain'
import { flights, velocity } from './plateFlight'
import { cloudTransmittance } from './cloudShadow'
import { daylight, scatter } from './daylight'
import { optics } from './optics'
import { viewRay, skyDirection, cloudVolume, embeddedBytes } from './clouds'
import { crewSession, stationsFor, type CrewStation, type CrewPose, type CrewPreset } from './crew'
import { aircraftCrew } from './crewPortrait'
import { isJet, jetOutlet, setJetPower, type JetPower } from './jetPower'
import { mountLoadouts } from './loadouts'
import { suspendedLoads, hangLoads } from './ch47aCargo'
import { aircraftFinish, buildFinish, weatheringLevels } from './finish'
import { aircraftShadows, highCloud, shadowResponse } from './shadows'
import salient from '../assets/salient.png'
import kursk from '../assets/kursk.png'
import aerial from '../assets/steppe.png'
import valley from '../assets/vietnam.webp'
import jungle from '../assets/jungle.webp'
import delta from '../assets/delta.webp'
import paddies from '../assets/paddies.webp'
import barbarossa from '../assets/barbarossa.webp'
import strips from '../assets/fields.webp'
import kanal from '../assets/kanal.webp'
import boulonnais from '../assets/boulonnais.webp'
import oslofjord from '../assets/oslofjord.webp'
import fjordwater from '../assets/fjordwater.webp'
import rhine from '../assets/rhine.webp'
import polders from '../assets/polders.webp'
import weser from '../assets/weser.webp'
import geest from '../assets/geest.webp'
import dongnai from '../assets/dongnai.webp'
import lowlands from '../assets/lowlands.webp'
import tonkin from '../assets/tonkin.webp'
import offshore from '../assets/offshore.webp'
import karst from '../assets/karst.webp'
import uplands from '../assets/uplands.webp'
import tayninh from '../assets/tayninh.webp'
import vamco from '../assets/vamco.webp'
import riverplots from '../assets/riverplots.webp'
import coral from '../assets/coral.webp'
import grassland from '../assets/grassland.webp'
import irrigation from '../assets/irrigation.webp'
import yankee from '../assets/yankee.webp'
import swell from '../assets/swell.webp'
import dunkirk from '../assets/dunkirk.webp'
import flotilla from '../assets/flotilla.webp'
import river from '../assets/stalingrad.png'
import streets from '../assets/volga.png'
import channel from '../assets/channel.png'
import nadir from '../assets/nadir.png'
import weather from '../assets/weather.png'

const maps = import.meta.glob<string>('../assets/*.bin', { eager: true, query: '?inline', import: 'default' })
const { degToRad } = T.MathUtils
// This backdrop samples distant sky plates by view direction. The low and high
// elevations fade out instead of sampling an adjacent row of the weather atlas.
const skyShader = `
uniform sampler2D clouds, atlas, nadir, volumeLayer, landscape, overhead, nearField;
uniform bool winter, steppe, tropical, muddyRiver;
uniform bool infrared, reconnaissance;
${skyDirection}
uniform float level, clarity, warmth, hazeStrength, plateRotation;
uniform vec3 travel, hazeColor, plateSun, plateShade;
uniform vec2 softFocus;
uniform float heightAGL, extinction, plateMid, plateWhite, groundShadow;
${cloudTransmittance}
uniform vec3 skyTint, cloudTint;
${highCloud}
uniform int weather;
${scatter}
uniform vec3 sunlight;
uniform mat4 invProj;

// Expand the baked sky plates into scene-referred values before combining
// them with the computed radiance, haze and cloud transmittance.
vec3 expandPlate(vec3 c){
  vec3 c2=clamp(c*c,0.,1.16);
  // Keep the relative exposure of the commissioned plates. Align the
  // shoulder gently, preserving bright snow and low-key woodland.
  float shoulder=clamp(.65/plateWhite,.85,1.15);
  return .73*c2+.86*shoulder*c2*c2*c2*c2;
}
// Only the ground plates have a vegetation response. Estimate it from
// excess green in the source RGB, before the weather and sun colour the
// scene. Dry fields and masonry give a much weaker return than foliage.
vec3 infraredPlate(vec3 c,float elevation){
  float excess=2.*c.g-c.r-c.b;
  float foliage=smoothstep(.017,.154,excess)*smoothstep(-.175,-.012,c.g-c.r);
  vec3 leaves=vec3(1.13*sqrt(max(0.,c.g)),.78*c.r,.97*c.g);
  vec3 result=mix(c,leaves,foliage);
  // Both blue coastal water and the muddy, sky-reflecting rivers and
  // paddies absorb near IR. Keep the brightest sun glints and clouds.
  float water=smoothstep(.038,.16,c.b-c.r);
  if(muddyRiver){
    // Keep this response gradual across changes in brightness. A hard
    // cut at river luminance leaves black contours on smoke and sand.
    float silt=(.62+.38*smoothstep(.12,.58,c.g))*(1.-smoothstep(.012,.255,abs(c.r-c.g)));
    silt*=1.-smoothstep(.025,.205,c.g-c.b);
    water=max(water,silt);
  }
  water*=(1.-smoothstep(-.008,.105,excess))*(1.-smoothstep(.79,.995,c.g));
  result*=mix(vec3(1.),vec3(.27,.39,.53),water);
  return mix(c,result,smoothstep(.019,.14,-elevation));
}
// Overlap both pairs of margins to keep a consistent terrain scale in
// steep views without a discontinuity at the edge of the aerial plate.
vec3 tiledAerial(vec2 position){
  vec2 p=fract(position)*.94;
  vec2 w=smoothstep(vec2(0.),vec2(.06),p);
  vec2 dx=.94*dFdx(position),dy=.94*dFdy(position);
  vec3 row=mix(textureGrad(overhead,p+vec2(.94,0.),dx,dy).rgb,
               textureGrad(overhead,p,dx,dy).rgb,w.x);
  vec3 other=mix(textureGrad(overhead,p+.94,dx,dy).rgb,
                 textureGrad(overhead,p+vec2(0.,.94),dx,dy).rgb,w.x);
  return mix(other,row,w.y);
}
void main(){
  vec3 rayDir=skyDirection();
  // Track the aircraft through the exposure. Camera translation gives
  // the ground a parallax shift proportional to inverse slant distance.
  vec3 dir=normalize(rayDir+travel*max(0.,-rayDir.y)/heightAGL);
  if(!panorama)dir=normalize(dir+vec3(softFocus,0.)*mat3(viewMatrix));
  float ca=cos(plateRotation),sa=sin(plateRotation);
  dir.xz=mat2(ca,-sa,sa,ca)*dir.xz;
  // Overlap the two edges of the horizon plate and blend into a separate
  // nadir projection as the camera looks down. No polar texture pinching.
  float heading=atan(-dir.x,-dir.z)+.66;
  float elevation=asin(clamp(dir.y,-1.,1.));
  // Use the unwrapped ray footprint across sector and azimuth seams.
  float pitch=max(length(dFdx(dir)),length(dFdy(dir)));
  float groundMip=log2(max(1.,pitch*float(textureSize(landscape,0).x)
    *(steppe?1.14:winter?.99:.85)));
  // Vary magnification with azimuth to soften repeated cloud patterns.
  float u=fract(.568-(heading*4.+.55*sin(heading*3.)+.15*sin(heading*7.))/6.2831853);
  float h=(weather==1?.392:.483)-elevation*1.325;
  float rise=level-.56;
  h+=rise*(weather==0?.025:.091);
  float v=clamp(h,.01,.986);
  float band=weather==0?0.:float(weather-1);
  float blend=smoothstep(.02,.16,u);
  vec2 texcoord=vec2(u*.858,1.-(band+v)/3.);
  float atlasMip=log2(max(1.,pitch*.55*float(textureSize(atlas,0).x)));
  vec3 color=mix(textureLod(atlas,texcoord+vec2(.858,0.),atlasMip).rgb,textureLod(atlas,texcoord,atlasMip).rgb,blend);
  // Process the clear English Channel plates before adding the baked clouds.
  bool surveyIR=infrared && !panorama;
  bool surveyChannel=surveyIR && !winter && !steppe && !tropical && weather<2;
  if(surveyChannel)color=infraredPlate(color,elevation);
  vec2 uv=vec2(u*.858,1.-v);
  float cloudMip=log2(max(1.,pitch*.55*float(textureSize(clouds,0).x)));
  vec3 cloudColor=mix(textureLod(clouds,uv+vec2(.858,0.),cloudMip).rgb,textureLod(clouds,uv,cloudMip).rgb,blend);
  if(weather==1)color=mix(color,cloudColor,.62+.38*smoothstep(.04,.44,level));
  if(weather==0)color=mix(color,cloudColor,.87*smoothstep(.57,1.,level));
  // Zenith and nadir are separate from the horizon. A soft shoulder prevents
  // the top or bottom row of pixels being stretched across the sky.
  vec3 top=weather==3?vec3(.091,.141,.201):weather==2?vec3(.56,.61,.695):vec3(.065,.265,.524);
  color=mix(color,top,smoothstep(.0,.196,.196-h));
  // Apply a smaller displacement to the distant, downward-facing terrain.
  vec2 lookDown=(dir.xz+cameraPosition.xz*max(0.,-dir.y)/1650.)/(1.-min(dir.y,0.));
  vec2 groundUV=lookDown*vec2(.58,.29)*1.03+vec2(.5,.25);
  groundUV=clamp(groundUV,vec2(.001,.002),vec2(.999,.498));
  vec3 ground=texture2D(nadir,groundUV).rgb;
  vec3 fields=texture2D(nadir,groundUV+vec2(0.,.5)).rgb;
  if(surveyChannel)fields=infraredPlate(fields,elevation);
  if(weather==0)ground=mix(fields,ground,smoothstep(.57,1.,level));
  if(weather==2)ground=ground*.86+vec3(.08,.091,.11);
  if(weather==3)ground=ground*vec3(.37,.45,.52);
  color=mix(color,ground,smoothstep(.82,.984,h));
  if(winter){
    // Project the Volga panorama in azimuth, overlapping the two margins.
    // Blend to the independent vertical aerial at steep angles. Both maps
    // are sampled again for indirect lighting and canopy reflections.
    float turn=heading+.183;
    float pos=fract(.493-(turn*7.+.24*sin(turn*3.))/6.2831853);
    float t=.127-elevation*1.32;
    vec2 xy=vec2(pos*.89,clamp(1.-t,.002,.998));
    vec3 river=mix(textureLod(landscape,xy+vec2(.89,0.),groundMip).rgb,
                   textureLod(landscape,xy,groundMip).rgb,smoothstep(.0,.1235,pos));
    vec3 down=texture2D(overhead,.5+lookDown*.777).rgb;
    vec3 cityscape=mix(river,down,smoothstep(.469,.659,-elevation));
    cityscape=mix(cityscape,vec3(.594,.653,.721),smoothstep(.046,.124,elevation));
    if(weather==2)cityscape*=vec3(.853,.9,.962);
    if(weather==3)cityscape*=vec3(.43,.544,.667);
    color=mix(cityscape,color,smoothstep(.045,.127,elevation));
  }
  if(steppe){
    // Alternate distant and close sectors around the aircraft. Both plates
    // have a distinct horizon, so register them before blending their edges.
    float sector=mod(.55-(heading+.04)*8./6.2831853,2.);
    float x=fract(sector)*.9;
    float depth=max(0.,-elevation);
    vec2 farUV=vec2(x,.978+1.91*elevation);
    vec2 nearUV=vec2(x,.897+1.74*elevation);
    float edge=smoothstep(.0,.1,x);
    vec3 wide=textureLod(landscape,farUV+vec2(sector<1.?0.:.9,0.),groundMip).rgb;
    vec3 close=textureLod(nearField,nearUV+vec2(sector<1.?.9:0.,0.),groundMip).rgb;
    vec3 battle=mix(wide,close,sector<1.?1.-edge:edge);
    vec3 down=tiledAerial(.532+lookDown*1.71);
    battle=mix(battle,down,smoothstep(.435,.51,depth));
    if(surveyIR)battle=infraredPlate(battle,elevation);
    if(weather==2)battle*=vec3(.813,.874,.942);
    if(weather==3)battle*=vec3(.40,.498,.634);
    float dust=.045*exp(-depth*4.75);
    battle=mix(battle,vec3(.811,.74,.651),dust);
    color=mix(battle,color,smoothstep(.003,.052,elevation));
  }
  if(tropical){
    // Keep the distant ridges level through an orbit. Crossfade the two
    // tree-lined margins, then project the independent vertical aerial below.
    float turn=heading+.07;
    float x=fract(.455+(turn*6.+.16*sin(3.*turn))/6.2831853)*.89;
    vec2 uv=vec2(x,clamp(.952+1.85*elevation,.002,.998));
    vec3 valley=mix(textureLod(landscape,uv+vec2(.89,0.),groundMip).rgb,
                    textureLod(landscape,uv,groundMip).rgb,smoothstep(.0,.11,x));
    vec3 jungle=tiledAerial(.53+lookDown*2.15);
    vec3 terrain=mix(valley,jungle,smoothstep(.445,.514,-elevation));
    if(surveyIR)terrain=infraredPlate(terrain,elevation);
    if(weather==2)terrain*=vec3(.82,.88,.94);
    if(weather==3)terrain*=vec3(.47,.54,.67);
    color=mix(terrain,color,smoothstep(.001,.043,elevation));
  }
  dir=rayDir;
  elevation=asin(clamp(dir.y,-1.,1.));
  vec3 clearSky=skylight(dir);
  float toward=max(dot(dir,sunVector),0.);
  float sunAltitude=sunVector.y;
  float dayMix=smoothstep(-.122,.13,sunAltitude);
  vec3 sunTint=mix(vec3(1.,.51,.225),vec3(1.,.963,.89),smoothstep(.01,.56,sunAltitude));
  float horizon=exp(-abs(elevation)*5.5);
  float lum=dot(color,vec3(.299,.587,.114));
  float warm=warmth*(.46+.54*toward);
  // Adapt clipped, display-referred plates using measured neutral patches.
  // Limit the correction since some low-chroma candidates are still foliage.
  vec3 source=mix(plateShade,plateSun,smoothstep(plateMid*.72,plateWhite,lum));
  vec3 direct=sunlight/max(.15,dot(sunlight,vec3(.299,.587,.114)));
  vec3 highlight=mix(vec3(1.),direct,.65)*(1.+.12*warm);
  vec3 shade=mix(vec3(.91,.967,1.056),vec3(.672,.746,.933),warm);
  vec3 plate=expandPlate(color)*mix(shade,highlight,smoothstep(.35,.91,lum))/mix(vec3(1.),source,.55);
  // Over short slant paths the very same cumulus can shade the
  // photographed ground. Fade before the local bank ends.
  if(groundShadow>0. && dir.y<-.01){
    float distanceAGL=heightAGL/(-dir.y);
    float projected=1.-smoothstep(530.,810.,distanceAGL);
    if(projected>0.)plate*=mix(1.,cloudSun(dir*distanceAGL+travel),.38*groundShadow*projected);
  }
  plate+=vec3(.25,.06,.012)*horizon*warm*lum;
  float sundown=smoothstep(-.14,.095,sunAltitude);
  plate*=mix(vec3(.049,.079,.186),vec3(1.),sundown);
  // Distant cloud tops and wisps remain silhouetted against the open sky.
  float openAir=weather==1?smoothstep(.014,.135,elevation):smoothstep(-.064,.07,elevation);
  if(winter)openAir=smoothstep(.025,.135,elevation);
  if(weather>=2)openAir*=.053;
  float wisps=(1.-smoothstep(.04,.31,color.b-color.r))*smoothstep(.45,.82,lum);
  openAir*=1.-.39*wisps*(1.-smoothstep(.13,.25,elevation));
  // Reduce the high sky exposure, preserving the solar aureole.
  vec3 sky=clearSky*mix(vec3(.64,.74,.905),vec3(.322,.543,.72),smoothstep(.012,.235,dir.y)*(.95-.62*pow(toward,42.)))+vec3(.014,.028,.04)*(.21+.79*dayMix);
  sky+=vec3(.045,.079,.095)*sundown*smoothstep(.04,.44,dir.y);
  sky+=.095*exp(-abs(elevation)*7.)*sunTint*sundown;
  sky+=vec3(.5,.144,.039)*exp(-abs(elevation-.019)*7.2)*warm*sundown;
  // A fine veil of high cirrus, projected onto a layer well above the flight.
  // Curl and shear the two noise octaves to break up the low cumulus skyline.
  if(dir.y>0. && weather<2){
    float veil=smoothstep(.48,.84,highCloud(cameraPosition,dir));
    veil*=smoothstep(.005,.111,dir.y)*(weather==0?.087:.31);
    sky=mix(sky,vec3(.814,.884,.942)*highlight*(.08+sundown),veil);
  }
  vec3 haze=hazeColor;
  // Reduce the short-wave veil along ground sightlines. Keep full
  // extinction at the horizon, in the lighting panorama and in clouds.
  float pathScale=1.;
  if(!panorama && (reconnaissance || infrared))
    pathScale-=(reconnaissance?.66:.43)*smoothstep(.0,.13,-dir.y);
  // Distant plates already carry clear-day atmospheric perspective.
  // Only add the excess path over the reference 50 km visibility.
  float optical=exp(-pathScale*max(0.,extinction-hazeStrength*.003912/50.)*
                    min(12000.,heightAGL/max(.08,abs(dir.y)+.079)));
  if(weather==0) {
    // At shallow depression angles the path to the coast is many times
    // longer than the aircraft's height above sea level.
    float airPath=.043*hazeStrength*pathScale/max(.021,-dir.y);
    plate=mix(plate,haze,(1.-exp(-airPath))*.73);
    plate=mix(plate,vec3(dot(plate,vec3(.3,.59,.11))),.105);
  }
  color=mix(plate,sky,openAir);
  color=mix(haze,color,optical)*skyTint;
  if(weather<2){
    float disc=smoothstep(.999984,.999992,toward);
    float limb=smoothstep(-.011,.019,elevation);
    color+=sunlight*limb*optical*((panorama?0.:disc*78.)+3.*pow(toward,2500.)+.63*pow(toward,208.)+.24*pow(toward,44.));
  }
  vec2 stepUV=1./vec2(textureSize(volumeLayer,0));
  vec4 bank=vec4(0.);
  for(int x=-1;x<=1;x++){
    for(int y=-1;y<=1;y++){
      float k=float((x==0?2:1)*(y==0?2:1))*.0625;
      bank+=texture2D(volumeLayer,st+stepUV*vec2(x,y)*(panorama?.73:.84))*k;
    }
  }
  // Volumetric clouds already hold premultiplied, linear radiance.
  color=color*(1.-bank.a)+bank.rgb*cloudTint;
  gl_FragColor=vec4(color,panorama ? 1. : 0.);
}`

function atmosphere(
  texture: T.Texture,
  atlas: T.Texture,
  ground: T.Texture,
  volume: ReturnType<typeof cloudVolume>,
) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...volume.shared,
      clouds: { value: texture },
      panorama: { value: false },
      volumeLayer: { value: volume.map },
      atlas: { value: atlas },
      nadir: { value: ground },
      winter: { value: false },
      steppe: { value: false },
      tropical: { value: false },
      muddyRiver: { value: false },
      infrared: { value: false },
      reconnaissance: { value: false },
      plateRotation: { value: 0 },
      softFocus: { value: new T.Vector2() },
      heightAGL: { value: 1 },
      plateSun: { value: new T.Vector3() },
      plateShade: { value: new T.Vector3() },
      plateMid: { value: 0.4 },
      plateWhite: { value: 0.7 },
      groundShadow: { value: 0 },
      landscape: { value: null as T.Texture | null },
      overhead: { value: null as T.Texture | null },
      nearField: { value: null as T.Texture | null },
      invProj: { value: new T.Matrix4() },
      cloudNoise: { value: volume.noise },
      veilScale: { value: 1 },
      warmth: { value: 0 },
      weather: { value: 1 },
      level: { value: 0.56 },
      clarity: { value: 1 },
      hazeStrength: { value: 1 },
      skyTint: { value: new T.Color() },
      cloudTint: { value: new T.Color() },
    },
    vertexShader: viewRay,
    fragmentShader: skyShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  const background = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  background.frustumCulled = false
  background.renderOrder = -100
  return background
}

export async function makeScene(
  canvas: HTMLCanvasElement,
  state: Settings,
  model: Model,
  onOrbit: () => void,
  progress: {
    scenery(done: number, total: number): void
    beforeBuild(): Promise<void>
    refining?(done: number, total: number): void
  },
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const gl = renderer.getContext()
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    !!debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.04, 180)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = false
  controls.minDistance = 2
  controls.maxDistance = 88
  const sun = new T.DirectionalLight(0xffe6c6, 3)
  const autoSize = software ? 1024 : 2048
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -6, right: 6, bottom: -6, top: 6, near: 1, far: 41 })
  sun.shadow.camera.updateProjectionMatrix()
  const fill = new T.HemisphereLight(0xdde8ff, 0xd4cabc, 1.4)
  const rim = new T.DirectionalLight(0xc8dfff, 0.65)
  rim.position.set(2.7, 3.9, -3.2)
  scene.add(sun, fill, rim)
  for (const light of [sun, fill, rim]) light.layers.enable(1)
  const manager = new T.LoadingManager()
  manager.onProgress = (_, done, total) => progress.scenery(done, total)
  const loader = new T.TextureLoader(manager)
  const [
    clouds,
    atlas,
    ground,
    city,
    streetsMap,
    distant,
    close,
    fields,
    ridges,
    forest,
    plain,
    paddyMap,
    russia,
    stripMap,
    coast,
    hedges,
    norwegianCoast,
    fjordSurface,
    lowerRhine,
    meadows,
    lowerSaxony,
    farmland,
    beach,
    boats,
    fieldsSouth,
    rice,
    gulf,
    openSea,
    headland,
    patrolSea,
    limestone,
    highForest,
    blackVirginMountain,
    ricePlots,
    riverBend,
    riversideFields,
    rubberTrees,
    clearing,
  ] = await Promise.all([
    loader.loadAsync(channel),
    loader.loadAsync(weather),
    loader.loadAsync(nadir),
    loader.loadAsync(river),
    loader.loadAsync(streets),
    loader.loadAsync(salient),
    loader.loadAsync(kursk),
    loader.loadAsync(aerial),
    loader.loadAsync(valley),
    loader.loadAsync(jungle),
    loader.loadAsync(delta),
    loader.loadAsync(paddies),
    loader.loadAsync(barbarossa),
    loader.loadAsync(strips),
    loader.loadAsync(kanal),
    loader.loadAsync(boulonnais),
    loader.loadAsync(oslofjord),
    loader.loadAsync(fjordwater),
    loader.loadAsync(rhine),
    loader.loadAsync(polders),
    loader.loadAsync(weser),
    loader.loadAsync(geest),
    loader.loadAsync(dunkirk),
    loader.loadAsync(flotilla),
    loader.loadAsync(dongnai),
    loader.loadAsync(lowlands),
    loader.loadAsync(tonkin),
    loader.loadAsync(offshore),
    loader.loadAsync(yankee),
    loader.loadAsync(swell),
    loader.loadAsync(karst),
    loader.loadAsync(uplands),
    loader.loadAsync(tayninh),
    loader.loadAsync(irrigation),
    loader.loadAsync(vamco),
    loader.loadAsync(riverplots),
    loader.loadAsync(coral),
    loader.loadAsync(grassland),
  ])
  // A single panorama with a tiled vertical aerial beneath it.
  const plates = {
    jungle: [ridges, forest],
    delta: [plain, paddyMap],
    barbarossa: [russia, stripMap],
    kanal: [coast, hedges],
    oslofjord: [norwegianCoast, fjordSurface],
    rhine: [lowerRhine, meadows],
    weser: [lowerSaxony, farmland],
    dunkirk: [beach, boats],
    dongnai: [fieldsSouth, rice],
    tonkin: [gulf, openSea],
    yankee: [headland, patrolSea],
    karst: [limestone, highForest],
    tayninh: [blackVirginMountain, ricePlots],
    vamco: [riverBend, riversideFields],
    coral: [rubberTrees, clearing],
  }
  const air = daylight()
  const volume = cloudVolume(software, renderer.extensions.has('EXT_color_buffer_float'), air.map)
  const reflected = screenReflections(renderer, software)
  const shadows = aircraftShadows(volume.noise, true, volume.shadow, reflected)
  const calibration = createCalibration(renderer, scene, invalidate)
  const develop = lens(
    renderer,
    software,
    () => model.terrain,
    reflected,
    () => ({
      id: model.id,
      root: bank.children[0],
    }),
  )
  const sky = atmosphere(clouds, atlas, ground, volume)
  const uniforms = sky.material.uniforms
  const bank = new T.Group()
  scene.add(sky, bank)
  // Rebuild incident light at the airframe, independent of the taking
  // camera. Exclude the solar disc because the directional light supplies it.
  // Three prefilters the panorama for the different paint roughnesses.
  const span = software ? 512 : 1024
  const type = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
  const dome = new T.WebGLRenderTarget(span, span / 2, { type, depthBuffer: false, wrapS: T.RepeatWrapping })
  dome.texture.mapping = T.EquirectangularReflectionMapping
  scene.environment = dome.texture
  const domeScene = new T.Scene(),
    eye = new T.PerspectiveCamera()
  const screen = new T.Mesh(sky.geometry, sky.material)
  screen.frustumCulled = false
  domeScene.add(screen)
  // Photograph the exterior from the hood so its reflections include the
  // real wings, roundels and nose. A near clip excludes the interior.
  const shell = new T.WebGLCubeRenderTarget(software ? 128 : 256, {
    type,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const probe = new T.CubeCamera(0.77, 13, shell)
  let canopy: Hood
  const savedCrew = new Map<string, ReturnType<typeof crewSession>>()
  let crew: ReturnType<typeof crewSession>
  let stations: ReturnType<typeof aircraftCrew> | undefined
  let portraitStation: CrewStation | undefined
  let pilot: T.Object3D
  let applyLoadout: ReturnType<typeof mountLoadouts>
  let loadoutIndex = 0
  let lifts: T.Object3D[] = []
  let verticalLoad = true
  const finish = aircraftFinish()
  let rotorExposure: RotorExposure | undefined
  let setOptics: ReturnType<typeof optics>
  let skyKey = '',
    shellKey = ''
  // Include all tunable inputs to each cached pass. During a drag, the
  // direct view refreshes even while the two reflection maps are deferred.
  function skyInputs(state: Settings) {
    return [
      state.cloudDensity,
      state.cloudScale,
      state.cloudShadows,
      state.haze,
      state.cloudTint,
      state.skyTint,
      state.sunTint,
      state.sunlight,
    ].join()
  }
  function lightInputs(state: Settings) {
    return [
      state.fill,
      state.fillTint,
      state.rim,
      state.reflections,
      state.shadows,
      state.softness,
      state.ambientOcclusion,
      state.shadowBias,
      state.shadowTint,
      state.shadowResolution,
      state.cloudShadows,
      state.weatherCoupling,
      state.rpm,
      state.panelRelief,
      state.wetness,
      state.bouncedLight,
      ...weatheringLevels(state),
    ].join()
  }
  function reflections(state: Settings, drag: boolean) {
    const skyState = [
      model.terrain,
      skyInputs(state),
      state.weather,
      state.time,
      state.azimuth,
      state.cloud,
      state.visibility,
    ].join()
    const planeState = [
      model.id,
      skyState,
      lightInputs(state),
      state.dive,
      state.bank,
      state.blur,
      state.shutter,
    ].join()
    if (drag && skyKey) return
    if (skyState !== skyKey) {
      volume.render(renderer, eye, state, uniforms.sunVector.value, false, false, true)
      uniforms.panorama.value = true
      uniforms.volumeLayer.value = volume.lighting
      renderer.setRenderTarget(dome)
      renderer.render(domeScene, eye)
      renderer.setRenderTarget(null)
      uniforms.panorama.value = false
      uniforms.volumeLayer.value = volume.map
      dome.texture.needsPMREMUpdate = true
      skyKey = skyState
    }
    if (planeState !== shellKey) {
      probe.position.set(...model.probe).applyQuaternion(bank.quaternion)
      const alpha = renderer.getClearAlpha()
      try {
        renderer.setClearAlpha(0)
        sky.visible = canopy.visible = false
        shadows.exteriorProbe.value = true
        probe.update(renderer, scene)
      } finally {
        shadows.exteriorProbe.value = false
        sky.visible = canopy.visible = true
        renderer.setClearAlpha(alpha)
      }
      shellKey = planeState
    }
  }
  let width = 1,
    height = 1,
    inset = 0,
    vertical = 0,
    queued = 0
  const focusPoint = new T.Vector3()
  let focusFrame: T.Object3D | undefined
  function visible(part: T.Object3D | null, excluded?: T.Object3D): boolean {
    return !part || (part !== excluded && part.visible && visible(part.parent, excluded))
  }
  function pickRay(x: number, y: number) {
    camera.updateMatrixWorld()
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(x, y), camera)
    // Raycaster distances are radial. Clip against the same plane used for the photograph.
    ray.near = camera.near / ray.ray.direction.dot(camera.getWorldDirection(new T.Vector3()))
    return ray
  }
  function focus(x: number, y: number) {
    const hit = pickRay(x, y)
      .intersectObject(bank)
      .find((h) => visible(h.object) && h.object.name !== 'Propeller exposure' && h.object !== canopy)
    if (!hit) return false
    focusFrame = lifts.find((lift) => lift.getObjectById(hit.object.id)) ?? bank
    focusPoint.copy(focusFrame.worldToLocal(hit.point))
    invalidate()
    return true
  }
  let initial = true
  let pixelRatio = 1,
    restoreTimer = 0
  let lastBlur = false
  let lastTime = -1,
    lastAzimuth = -400,
    lastBank = -100,
    lastDive = -100
  // On software WebGL, prioritise interaction latency. Always resolve the
  // final frame at display resolution, and photos at the requested size.
  function interactive() {
    const scale = Math.min(pixelRatio, Math.sqrt((software ? 176000 : 1750000) / (width * height)))
    if (renderer.getPixelRatio() !== scale) renderer.setDrawingBufferSize(width, height, scale)
    clearTimeout(restoreTimer)
    restoreTimer = window.setTimeout(() => {
      restoreTimer = 0
      renderer.setDrawingBufferSize(width, height, pixelRatio)
      invalidate()
    }, 285)
  }
  let before: BeforePass | undefined
  let shadowView = false
  function draw(photo = false, sample?: ExposureSample, trace?: TraceSample) {
    camera.updateMatrixWorld()
    const at = focusFrame ? focusFrame.localToWorld(focusPoint.clone()) : controls.target.clone()
    const focusDepth = -at.applyMatrix4(camera.matrixWorldInverse).z
    const tuning = !photo && !document.body.classList.contains('hud-hidden')
    const inspect = tuning && shadowView
    if (before && tuning) {
      // Render both images in this frame, without changing the controls,
      // camera, model pose or live settings for the reference pass.
      before(
        canvas,
        camera,
        focusDepth,
        !!restoreTimer,
        (saved) => {
          try {
            appearance(saved)
            render(saved, focusDepth, false, inspect)
          } finally {
            appearance(state)
          }
        },
        inspect,
      )
    }
    render(state, focusDepth, photo, inspect, sample, trace)
  }
  function render(
    state: Settings,
    focusDepth: number,
    photo: boolean,
    inspect: boolean,
    sample?: ExposureSample,
    trace?: TraceSample,
  ) {
    volume.prepare(renderer, state, uniforms.sunVector.value)
    const measure = calibration?.output.offsetWidth ? calibration.measure : direct
    volume.sample(sample?.index ?? 0, sample?.count ?? 1, sample?.shutter ?? 0, sample?.cloud ?? 0)
    if (!inspect) {
      measure('Sky', () => air.render(renderer))
      measure('Reflections', () => reflections(state, !!restoreTimer))
    }
    calibration?.place(
      camera,
      focusDepth,
      !inspect && !photo && !document.body.classList.contains('hud-hidden'),
    )
    // Survey stocks affect the camera background only. Invalidate the
    // negative when crossing these modes, leaving the light probes cached.
    uniforms.infrared.value = !inspect && state.film === 'infrared'
    uniforms.reconnaissance.value = !inspect && state.film === 'recon'
    const lighting = [
      calibration?.references.visible,
      uniforms.infrared.value,
      uniforms.reconnaissance.value,
      model.id,
      loadoutIndex,
      jetOutlet(bank.children[0])?.power,
      verticalLoad,
      skyKey,
      shellKey,
      skyInputs(state),
      lightInputs(state),
      state.canopy,
      state.azimuth,
      state.shutter,
      state.weather,
      state.time,
      state.cloud,
      state.visibility,
      state.bank,
      state.dive,
      state.blur,
    ].join()
    if (!inspect) {
      const { eye: view, residual } = sample
        ? sampleCamera(
            camera,
            sample,
            canvas.width,
            canvas.height,
            focusDepth,
            state.lens,
            state.depthOfField ? state.aperture : Infinity,
            software,
          )
        : { eye: camera, residual: 1 }
      measure('Clouds', () =>
        volume.render(renderer, view, state, uniforms.sunVector.value, !!restoreTimer, photo),
      )
      // Spread an enlarged backdrop over a fraction of a source pixel in
      // angular space. Reuse the aperture sample rather than blur the subject.
      const sourcePitch = degToRad(1 / (plateScale * plateLooks[model.terrain].pxPerDegree))
      const sensorPitch = 2 / (view.projectionMatrix.elements[5] * canvas.height)
      uniforms.softFocus.value.set(0, 0)
      if (photo && sample && state.depthOfField)
        uniforms.softFocus.value
          .copy(sample.plate)
          .multiplyScalar(0.32 * Math.max(0, sourcePitch - sensorPitch))
      uniforms.invProj.value.copy(view.projectionMatrixInverse)
      // The lighting panorama and hood probe are independent of a single
      // exposure. Only the taking camera sees a sampled sun and tighter map.
      const restore = sample && sampleSun(sun, sample, view, outline, bank.quaternion)
      if (restore) renderer.shadowMap.needsUpdate = true
      const rotorSample = sample && state.blur && rotorExposure?.pose
      try {
        if (rotorSample) rotorSample(sample.shutter / state.shutter)
        develop(
          scene,
          view,
          canopy,
          state,
          focusDepth,
          !!restoreTimer,
          photo,
          lighting,
          false,
          sample && { ...sample, residual },
          trace,
          measure,
        )
      } finally {
        if (rotorSample) rotorSample(0)
        if (calibration) calibration.references.visible = false
        if (restore) {
          restore()
          renderer.shadowMap.needsUpdate = true
        }
      }
      return
    }

    // The mask uses the same depth and contact pass as a photograph.
    // Omit glass, the background plates, bloom and film processing.
    const mask = camera.layers.mask
    const background = scene.background
    try {
      camera.layers.set(1)
      scene.background = new T.Color(0x303743)
      shadows.diagnostic.value = true
      develop(scene, camera, canopy, state, focusDepth, !!restoreTimer, false, lighting, true)
    } finally {
      shadows.diagnostic.value = false
      scene.background = background
      camera.layers.mask = mask
    }
  }
  const progressive = type === T.HalfFloatType
  const canTrace = progressive && !software
  const mobile = matchMedia('(pointer:coarse)').matches
  const terrain = terrainDetail(
    renderer,
    new Float32Array(embeddedBytes(maps['../assets/terrain.bin']).buffer),
    !software && !mobile,
  )
  let plateScale = 1
  let revision = 0
  let refining: Promise<void> | undefined
  let exporting: AbortController | undefined
  async function refine(ticket: number) {
    const count = software ? 2 : mobile ? 8 : 32
    progress.refining?.(0, count)
    for (let i = 0; i < count; i++) {
      // Bound the command queue so orbiting can interrupt even a slow GPU.
      await gpuReady()
      if (ticket !== revision || gl.isContextLost()) return
      draw(false, exposureSample(i, count))
      progress.refining?.(i + 1, count)
    }
  }
  function stopRefining() {
    revision++
    if (refining) {
      refining = undefined
      progress.refining?.(0, 0)
    }
  }
  function invalidate() {
    stopRefining()
    exporting?.abort()
    if (!queued)
      queued = requestAnimationFrame(() => {
        queued = 0
        canvas.toggleAttribute('data-interactive', !!restoreTimer)
        draw()
        // The comparison tool stores one matching reference frame. Keep
        // both sides on that identical quality tier while it is visible.
        if (!progressive || restoreTimer || before || shadowView || exporting) return
        const ticket = revision
        refining = refine(ticket).finally(() => {
          if (revision === ticket) refining = undefined
        })
      })
  }
  async function frameReady() {
    await new Promise(requestAnimationFrame)
    await gpuReady()
  }
  async function settled() {
    do {
      while (queued || restoreTimer || exporting) await new Promise(requestAnimationFrame)
      await refining
      await gpuReady()
    } while (queued || restoreTimer || refining || exporting)
  }
  async function gpuReady() {
    if (!('fenceSync' in gl)) {
      await new Promise(requestAnimationFrame)
      return
    }
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!fence) return
    gl.flush()
    try {
      do {
        await new Promise(requestAnimationFrame)
      } while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED)
    } finally {
      gl.deleteSync(fence)
    }
  }
  let seatInView: T.Object3D | undefined
  let hiddenCrew: T.Object3D | undefined
  const clipped = new Set<T.Object3D>()
  const toCamera = new T.Vector3(),
    aft = new T.Vector3()
  function clipForeground() {
    // When the camera moves back outside the cockpit, restore the crew
    // and the usual near plane, even if the user zoomed out manually.
    if (!seatInView && !hiddenCrew) return
    const distance = controls.getDistance()
    toCamera.subVectors(camera.position, controls.target).normalize()
    aft.set(1, 0, 0).applyQuaternion(bank.quaternion)
    const inside = distance < 1.4 && toCamera.dot(aft) > 0.5 ? seatInView : undefined
    if (inside !== hiddenCrew) {
      for (const part of clipped) part.visible = true
      clipped.clear()
      if (inside)
        for (const part of inside.children) {
          if (part.visible && part.name !== 'Hands on controls') {
            clipped.add(part)
            part.visible = false
          }
        }
      hiddenCrew = inside
      renderer.shadowMap.needsUpdate = true
    }
    const near = inside ? Math.max(0.04, distance - 0.326) : 0.04
    if (camera.near !== near) {
      camera.near = near
      camera.updateProjectionMatrix()
    }
  }
  controls.addEventListener('change', () => {
    clipForeground()
    if (!initial) {
      interactive()
      onOrbit()
    }
    invalidate()
  })
  function project() {
    const a = width / height
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(18 / a, 11.25) / state.lens))
    camera.setViewOffset(width, height, inset / 2, vertical / 2, width, height)
    camera.updateProjectionMatrix()
    invalidate()
  }
  function clearFocus() {
    focusFrame = undefined
    invalidate()
  }
  // Sparse outline of the model, including the swept propeller. A fixed
  // distance alone clips the wingtips at large bank angles and narrow crops.
  const outline: T.Vector3[] = []
  function mount(next: Model) {
    // Live tuning can raise any weathering level, so the finish is always adjustable.
    const aircraft = buildFinish(true, next.build)
    const read = (file: string) => embeddedBytes(maps['../assets/' + file])
    const selectFit = mountLoadouts(aircraft, next.id, read(next.occlusion), read)
    if (isJet(next.id)) setJetPower(aircraft, 'cruise')
    lifts = next.id === 'ch47a' ? suspendedLoads(aircraft) : []
    hangLoads(lifts, bank.quaternion, verticalLoad)
    shadows.mount(aircraft, lifts)
    finish.mount(aircraft)
    // Only keep one aircraft resident. The environment and its render targets
    // are shared and remain valid across model switches.
    const surfaces = new Set<T.Material>(),
      meshes = new Set<T.BufferGeometry>(),
      textures = new Set<T.Texture>()
    bank.traverse((part) => {
      if (!(part instanceof T.Mesh)) return
      meshes.add(part.geometry)
      surfaces.add(part.material)
    })
    for (const mat of surfaces) {
      for (const value of Object.values(mat)) if (value instanceof T.Texture) textures.add(value)
      mat.dispose()
    }
    for (const geo of meshes) geo.dispose()
    for (const image of textures) image.dispose()
    bank.clear()
    bank.add(aircraft)
    portraitStation = undefined
    const previous = savedCrew.get(next.id)
    crew = previous ?? crewSession(next.id)
    savedCrew.set(next.id, crew)
    stations = aircraftCrew(aircraft, next.id)
    if (previous) for (const station of stationsFor(next.id)) stations(station).apply(crew.pose(station))
    pilot = aircraft.getObjectByName('Pilot')!
    loadoutIndex = 0
    applyLoadout = selectFit
    model = next
    const side = Math.ceil(Math.max(model.span, model.length) * 0.53)
    Object.assign(sun.shadow.camera, { left: -side, right: side, top: side, bottom: -side })
    sun.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
    const steppe = model.terrain === 'steppe'
    // Every single-panorama terrain shares the tropical projection.
    const panorama = model.terrain in plates ? (model.terrain as keyof typeof plates) : undefined
    uniforms.winter.value = model.terrain === 'river'
    uniforms.steppe.value = steppe
    uniforms.tropical.value = !!panorama
    uniforms.muddyRiver.value = model.terrain === 'jungle' || model.terrain === 'delta'
    const look = plateLooks[model.terrain]
    uniforms.heightAGL.value = flights[model.terrain].height
    uniforms.plateSun.value.fromArray(look.sun)
    uniforms.plateShade.value.fromArray(look.shade)
    uniforms.plateMid.value = look.mid
    uniforms.plateWhite.value = look.shoulder
    terrain.reset()
    const englishChannel = model.terrain === 'channel'
    const [oblique, vertical] = panorama ? plates[panorama] : steppe ? [distant, fields] : [city, streetsMap]
    uniforms.clouds.value = englishChannel ? terrain.resolve(clouds) : clouds
    uniforms.atlas.value = englishChannel ? terrain.resolve(atlas, 3) : atlas
    uniforms.nadir.value = englishChannel ? terrain.resolve(ground, 2) : ground
    uniforms.landscape.value = englishChannel ? null : terrain.resolve(oblique)
    uniforms.overhead.value = englishChannel ? null : terrain.resolve(vertical)
    uniforms.nearField.value = steppe ? terrain.resolve(close) : null
    const active = englishChannel ? uniforms.clouds.value : uniforms.landscape.value
    plateScale = active?.isRenderTargetTexture ? 2 : 1
    canopy = aircraft.getObjectByName('Perspex hood') as Hood
    rotorExposure = model.rotors?.exposure(aircraft)
    setOptics = optics(aircraft, dome.texture, probe, model)
    shellKey = ''
    updateOutline(aircraft)
  }
  function updateOutline(aircraft: T.Object3D) {
    outline.length = 0
    aircraft.updateWorldMatrix(true, true)
    const unbank = bank.quaternion.clone().invert()
    aircraft.traverseVisible((part) => {
      if (!(part instanceof T.Mesh) || part.name === 'Propeller exposure') return
      const position = part.geometry.attributes.position
      for (let i = 0; i < position.count; i += 29)
        outline.push(
          new T.Vector3()
            .fromBufferAttribute(position, i)
            .applyMatrix4(part.matrixWorld)
            .applyQuaternion(unbank),
        )
    })
    const prop = model.prop
    if (!prop) return
    // Include each swept circle even when the viewer shows stopped blades.
    aircraft.traverse((part) => {
      if (part.name !== 'Propeller exposure') return
      for (let i = 0; i < 48; i++) {
        const a = (2 * Math.PI * i) / 48
        outline.push(
          new T.Vector3(0, prop.radius * Math.cos(a), prop.radius * Math.sin(a))
            .applyMatrix4(part.matrixWorld)
            .applyQuaternion(unbank),
        )
      }
    })
  }
  let angle = 'formation'
  let offset: CameraOffset | undefined
  // Distances are derived from the sensor gate and the framing of each lens.
  function preset(name: string, cameraOffset?: CameraOffset) {
    portraitStation = undefined
    angle = name
    offset = cameraOffset
    state.lens = angle === 'formation' && !offset ? model.defaults.lens : model.views[angle][4]
    clearFocus()
    frame()
    project()
  }
  function reset() {
    preset('formation')
  }
  function poseChanged(station?: CrewStation) {
    if (!stations) return
    for (const slot of station ? [station] : stationsFor(model.id)) stations(slot).apply(crew.pose(slot))
    renderer.shadowMap.needsUpdate = true
    shellKey = ''
    if (initial && portraitStation && (!station || station === portraitStation)) frame()
    interactive()
    invalidate()
  }
  function portrait(station: CrewStation) {
    if (!stations) return
    angle = 'pilot'
    offset = undefined
    portraitStation = station
    state.lens = stations(station).framing().lens
    clearFocus()
    frame()
    project()
  }
  function crewLookAt(station: CrewStation, x: number, y: number) {
    if (!stations) return
    const slot = stations(station)
    const ray = pickRay(x * 2 - 1, 1 - y * 2)
    const hit = ray
      .intersectObject(bank)
      .find(
        ({ object }) =>
          visible(object, slot.person) && object !== canopy && object.name !== 'Propeller exposure',
      )
    // A panorama supplies only a direction. A distant point on its ray
    // avoids parallax when the target is picked from a close portrait.
    const point = hit?.point ?? ray.ray.at(10000, new T.Vector3())
    crew.lookAt(station, slot.direction(point))
    poseChanged(station)
  }
  function frame() {
    // The close views focus on the instruments or the crew through the glazing.
    const rear = angle === 'rearInstruments'
    const instruments = angle === 'instruments' || rear
    seatInView = rear ? bank.getObjectByName('Backseater') : instruments ? pilot : undefined
    const portrait = portraitStation && stations?.(portraitStation).framing()
    controls.minDistance = instruments ? 0.1 : portrait ? 0.34 : 2
    camera.up.set(0, 1, 0)
    if (instruments) camera.up.applyQuaternion(bank.quaternion)
    controls.target.set(...model.target)
    const freeW = width - inset,
      freeH = height - vertical
    const [az, elev, nominalSpan, nominalHeight, lens] = model.views[angle]
    const span = portrait?.span ?? nominalSpan
    const extent = portrait?.height ?? nominalHeight
    const nominalLens = portrait?.lens ?? lens
    if (angle === 'cockpit') {
      controls.target.set(...model.cockpit).applyQuaternion(bank.quaternion)
    }
    if (instruments) {
      // Use extra height in portrait crops for the sight and windscreen.
      const rise = T.MathUtils.clamp(((span * freeH) / freeW - extent) * 0.5, 0, 0.19)
      const panel = bank.getObjectByName(rear ? 'Rear instrument panel' : 'Instrument panel')!
      panel.localToWorld(controls.target.set(0, 0.034 + rise, 0))
    }
    if (portrait) controls.target.copy(portrait.centre)
    else if (angle === 'pilot') {
      // Aim in the pilot's seat frame, including the Phantom's nested cockpit.
      pilot.localToWorld(controls.target.set(-0.055, 0.432, 0.055))
    }
    const exhaust = angle === 'exhaust' && jetOutlet(bank.children[0])
    if (exhaust) {
      const { end, y } = exhaust.outlet
      bank.children[0].localToWorld(controls.target.set(end, y, 0))
    }
    if (angle === 'profile') controls.target.set(0.37, -0.216, 0)
    if (angle === 'chase') controls.target.set(0.014, -0.24, 0.23)
    if (angle === 'underside') controls.target.set(-0.365, -0.148, 0).applyQuaternion(bank.quaternion)
    let dist =
      (Math.max((span * width) / freeW, (extent * width) / freeH) * nominalLens) /
      Math.max(36, (22.5 * width) / height)
    const axis = new T.Vector3().setFromSphericalCoords(
      1,
      Math.PI / 2 - elev - (offset?.elevation ?? 0),
      az + (offset?.bearing ?? 0),
    )
    if (portrait) axis.copy(portrait.axis)
    else if (angle === 'underside' || angle === 'pilot' || instruments || exhaust)
      axis.applyQuaternion(bank.quaternion)
    if (angle !== 'cockpit' && angle !== 'pilot' && !instruments && !exhaust) {
      const right = new T.Vector3().crossVectors(camera.up, axis).normalize()
      const up = new T.Vector3().crossVectors(axis, right)
      // A slung load can hang a fuselage length below the cabin. Centre the
      // visible span along the camera's up axis, including in an underside shot.
      if (model.id === 'ch47a' && outline.length) {
        let low = Infinity,
          high = -Infinity
        const localUp = up.clone().applyQuaternion(bank.quaternion.clone().invert())
        for (const point of outline) {
          const y = point.dot(localUp)
          low = Math.min(low, y)
          high = Math.max(high, y)
        }
        controls.target.addScaledVector(up, (low + high) / 2 - controls.target.dot(up))
      }
      const scale = (2 * nominalLens * width) / Math.max(36, (22.5 * width) / height)
      const p = new T.Vector3()
      for (const local of outline) {
        p.copy(local).applyQuaternion(bank.quaternion).sub(controls.target)
        const extent = Math.max(Math.abs(p.dot(right)) / freeW, Math.abs(p.dot(up)) / freeH)
        dist = Math.max(dist, p.dot(axis) + extent * scale * 1.117)
      }
    }
    camera.position.copy(axis).multiplyScalar(dist).add(controls.target)
    initial = true
    controls.update()
    clipForeground()
    invalidate()
  }
  controls.addEventListener('start', () => {
    initial = false
  })
  function zoom(inward: boolean) {
    if (!controls.enabled || !controls.enableZoom) return
    initial = false
    const scale = 0.88 ** controls.zoomSpeed
    if (inward) controls.dollyIn(scale)
    else controls.dollyOut(scale)
  }
  function resize(w: number, h: number, right = 0, bottom = 0) {
    width = w
    height = h
    inset = right
    vertical = bottom
    window.clearTimeout(restoreTimer)
    restoreTimer = 0
    pixelRatio = Math.min(
      window.devicePixelRatio,
      1.75,
      software ? Math.max(1, Math.sqrt(1500000 / (width * height))) : 2,
    )
    renderer.setDrawingBufferSize(width, height, pixelRatio)
    project()
    if (initial) frame()
  }
  const tint = new T.Color()
  function update(drag = false, autoFrame = true) {
    controls.rotateSpeed = state.rotateSpeed
    controls.zoomSpeed = state.zoomSpeed
    controls.panSpeed = state.panSpeed
    controls.zoomToCursor = state.zoomToCursor
    controls.enableRotate = state.enableRotate
    controls.enableZoom = state.enableZoom
    controls.enablePan = state.enablePan
    if (drag) interactive()
    bank.rotation.set(degToRad(state.bank), 0, degToRad(state.dive), 'ZXY')
    if (lifts.length && verticalLoad && (lastBank !== state.bank || lastDive !== state.dive)) {
      hangLoads(lifts, bank.quaternion, true)
      updateOutline(bank.children[0])
    }
    if (autoFrame && initial && lastBank !== -100 && (lastBank !== state.bank || lastDive !== state.dive))
      frame()
    appearance(state)
    project()
  }
  function appearance(state: Settings) {
    const { time, weather, cloud, visibility, exposure } = state
    const flight = flights[model.terrain]
    const solar = air.set(time, visibility, weather, degToRad(state.azimuth), flight.height / 1000)
    volume.velocity.copy(velocity(flight.speed, state.dive))
    uniforms.plateRotation.value = uniforms.tropical.value
      ? degToRad(state.azimuth - model.defaults.azimuth + (model.terrain === 'tayninh' ? 29 : 0))
      : 0
    const altitude = solar.dir.y
    const lightLevel = T.MathUtils.smoothstep(altitude, -0.15, 0.14)
    const warm = (1 - T.MathUtils.smoothstep(altitude, 0.05, 0.69)) * (weather >= 2 ? 0.29 : 1)
    const clarity = Math.sqrt(visibility / 50)
    sun.position.copy(solar.dir).multiplyScalar(19)
    const response = shadowResponse(state, autoSize, renderer.capabilities.maxTextureSize)
    if (sun.shadow.mapSize.x !== response.size) {
      sun.shadow.mapSize.set(response.size, response.size)
      renderer.shadowMap.needsUpdate = true
    }
    sun.shadow.radius = response.radius
    sun.shadow.intensity = response.intensity
    sun.shadow.bias = state.shadowBias
    // Offset by the filter footprint on the aircraft, including the bilinear
    // taps. A fixed world offset leaves stripes on surfaces at grazing angles.
    const texel = (sun.shadow.camera.right - sun.shadow.camera.left) / response.size
    sun.shadow.normalBias = texel * (0.9 + response.radius)
    shadows.update(state, solar.dir, response.cloud, bank.quaternion, flight.speed)
    finish.update(state)
    sun.color.copy(solar.color).multiply(tint.set(state.sunTint))
    sun.intensity = [5.65, 5.37, 1.14, 0.87][weather] * state.sunlight * solar.power * (0.45 + 0.55 * clarity)
    fill.color.set(0xe4eeff).lerp(new T.Color(0x9caed4), warm)
    fill.groundColor.set(0xe4d7bf).lerp(new T.Color(0xae8890), warm)
    fill.color.multiply(tint.set(state.fillTint))
    fill.groundColor.multiply(tint)
    fill.intensity = state.fill * [0.83, 0.69, 1.05, 0.65][weather] * (0.13 + 0.87 * lightLevel)
    // Broad return from the sunlit bank on the opposite side.
    rim.position.set(0.695, 0.85, -0.83)
    rim.intensity = state.rim * [0.24, 0.26, 0.12, 0.17][weather] * (0.06 + 0.94 * lightLevel)
    rim.color.set(0xfff7e8).lerp(new T.Color(0xffce8d), warm)
    scene.environmentIntensity = state.reflections * [1.03, 0.97, 0.94, 1.12][weather]
    renderer.toneMappingExposure = 1.04 * 2 ** exposure
    uniforms.extinction.value = solar.extinction * state.haze
    uniforms.hazeColor.value.copy(solar.haze)
    scene.fog = new T.FogExp2(solar.haze, uniforms.extinction.value)
    uniforms.groundShadow.value = response.cloud
    volume.ground
      .copy(solar.haze)
      .multiplyScalar((0.19 + 0.23 * plateLooks[model.terrain].mid) * (weather >= 2 ? 1.27 : 1))
    uniforms.sunVector.value.copy(solar.dir)
    uniforms.hazeStrength.value = state.haze
    uniforms.skyTint.value.set(state.skyTint)
    uniforms.cloudTint.value.set(state.cloudTint)
    uniforms.sunlight.value.copy(sun.color).multiplyScalar(solar.power * state.sunlight)
    uniforms.warmth.value = warm
    uniforms.weather.value = weather
    uniforms.level.value = cloud / 100
    uniforms.veilScale.value = state.cloudScale
    uniforms.clarity.value = clarity
    setOptics(state, solar.dir, lightLevel, warm, uniforms.sunlight.value)
    if (
      time !== lastTime ||
      state.azimuth !== lastAzimuth ||
      state.bank !== lastBank ||
      state.dive !== lastDive ||
      lastBlur !== state.blur
    ) {
      lastBlur = state.blur
      renderer.shadowMap.needsUpdate = true
      lastTime = time
      lastAzimuth = state.azimuth
      lastBank = state.bank
      lastDive = state.dive
    }
  }
  async function capture(
    longEdge: number,
    onEncode: () => void,
    options: {
      onProgress?: (done: number, total: number) => void
      signal?: AbortSignal
      pathTraced?: boolean
    } = {},
  ) {
    if (exporting) throw Error('A photograph is already being rendered')
    if (options.pathTraced && !canTrace) throw Error('Path tracing is unavailable')
    options.signal?.throwIfAborted()
    const controller = new AbortController()
    const { signal } = controller
    const cancel = () => controller.abort()
    options.signal?.addEventListener('abort', cancel, { once: true })
    exporting = controller
    stopRefining()
    cancelAnimationFrame(queued)
    queued = 0
    clearTimeout(restoreTimer)
    restoreTimer = 0
    const scale = longEdge / Math.max(width, height)
    let tracer: { render: TraceSample; dispose(): void } | undefined
    try {
      if (options.pathTraced) {
        volume.prepare(renderer, state, uniforms.sunVector.value)
        const { pathTracer } = await import('./pathtrace')
        signal.throwIfAborted()
        tracer = await pathTracer(
          renderer,
          bank,
          sun,
          dome.texture,
          state,
          signal,
          volume.shadow,
          volume.noise,
          state.blur ? rotorExposure?.moving : undefined,
        )
      }
      renderer.setDrawingBufferSize(Math.round(width * scale), Math.round(height * scale), 1)
      const large = longEdge > 2560 || mobile
      const count = !progressive ? 1 : software ? 4 : tracer ? (large ? 48 : 96) : large ? 64 : 128
      const start = performance.now()
      const cap = tracer ? 240000 : 60000
      for (let i = 0; i < count; i++) {
        signal.throwIfAborted()
        if (gl.isContextLost()) throw Error('WebGL context lost')
        // End on a complete pair. Keep the original aperture and cloud
        // sampling budget even for the final, early presentation.
        const last = i + 1 === count || (i % 2 === 1 && performance.now() - start > cap)
        draw(true, count > 1 ? exposureSample(i, count, last) : undefined, tracer?.render)
        options.onProgress?.(i + 1, last ? i + 1 : count)
        if (last) break
        await gpuReady()
      }
      onEncode()
      return new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(Error('Failed to encode PNG'))), 'image/png'),
      )
    } finally {
      options.signal?.removeEventListener('abort', cancel)
      exporting = undefined
      tracer?.dispose()
      renderer.setDrawingBufferSize(width, height, pixelRatio)
      invalidate()
    }
  }
  await progress.beforeBuild()
  mount(model)
  update()
  function select(next: Model) {
    mount(next)
    angle = 'formation'
    update()
    reset()
  }
  return {
    select,
    zoom,
    frameReady,
    settled,
    canTrace,
    calibration,
    crewPose: (name: CrewStation) => crew.pose(name),
    crewPresetName: () => crew.preset(),
    portrait,
    crewLookAt,
    editCrew(station: CrewStation, patch: Partial<CrewPose>) {
      crew.edit(station, patch)
      poseChanged(station)
    },
    crewPreset(name: CrewPreset) {
      crew.select(name)
      poseChanged()
    },
    resetCrew(station?: CrewStation) {
      crew.reset(station)
      poseChanged(station)
    },
    setLoadout(index: number) {
      if (!applyLoadout || index === loadoutIndex) return
      applyLoadout(index)
      loadoutIndex = index
      // Account for released bombs in automatic framing, preserving free orbit.
      updateOutline(bank.children[0])
      if (initial) frame()
      shellKey = ''
      renderer.shadowMap.needsUpdate = true
      invalidate()
    },
    setEnginePower(power: JetPower) {
      const aircraft = bank.children[0]
      if (!isJet(model.id) || jetOutlet(aircraft)?.power === power) return
      setJetPower(aircraft, power)
      updateOutline(aircraft)
      shellKey = ''
      renderer.shadowMap.needsUpdate = true
      invalidate()
    },
    setVerticalLoad(enabled: boolean) {
      if (enabled === verticalLoad) return
      verticalLoad = enabled
      hangLoads(lifts, bank.quaternion, enabled)
      updateOutline(bank.children[0])
      if (initial) frame()
      shellKey = ''
      renderer.shadowMap.needsUpdate = true
      update()
    },
    setAgX(enabled: boolean) {
      renderer.toneMapping = enabled ? T.AgXToneMapping : T.ACESFilmicToneMapping
      invalidate()
    },
    resize,
    reset,
    update,
    capture,
    focus,
    clearFocus,
    preset,
    invalidate,
    setShadowView(enabled: boolean) {
      if (shadowView === enabled) return
      shadowView = enabled
      invalidate()
    },
    setBefore(pass?: BeforePass) {
      if (before === pass) return
      before = pass
      invalidate()
    },
  }
}
