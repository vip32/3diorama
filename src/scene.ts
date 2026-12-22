import { tuningEnabled } from './tuning'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Model, Settings } from './models'
import type { CameraOffset } from './variations'
import type { BeforePass } from './dev/comparison'
import { lens } from './lens'
import type { Hood } from './photography'
import { daylight, scatter } from './daylight'
import { optics } from './optics'
import { viewRay, skyDirection, cloudVolume, embeddedBytes } from './clouds'
import { applyOcclusion } from './occlusion'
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
import weser from '../assets/weser.webp'
import geest from '../assets/geest.webp'
import river from '../assets/stalingrad.png'
import streets from '../assets/volga.png'
import channel from '../assets/channel.png'
import nadir from '../assets/nadir.png'
import weather from '../assets/weather.png'

const maps = import.meta.glob<string>('../assets/*.bin', { eager: true, query: '?inline', import: 'default' })
const { degToRad } = T.MathUtils
// Heading offsets that place each panorama's centre in its opening views.
const PLATE_TURN = { jungle: 0.455, delta: 0.455, barbarossa: 0.455, kanal: 0.455, weser: 0.455 }
// This backdrop samples distant sky plates by view direction. The low and high
// elevations fade out instead of sampling an adjacent row of the weather atlas.
const skyShader = `
uniform sampler2D clouds, atlas, nadir, volumeLayer, landscape, overhead, nearField;
uniform bool winter, steppe, tropical;
${skyDirection}
uniform float level, clarity, warmth, hazeStrength, plateTurn;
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
  return .73*c2+.86*c2*c2*c2*c2;
}
// Overlap both pairs of margins to keep a consistent terrain scale in
// steep views without a discontinuity at the edge of the aerial plate.
vec3 tiledAerial(vec2 position){
  vec2 p=fract(position)*.94;
  vec2 w=smoothstep(vec2(0.),vec2(.06),p);
  vec3 row=mix(textureLod(overhead,p+vec2(.94,0.),0.).rgb,
               textureLod(overhead,p,0.).rgb,w.x);
  vec3 other=mix(textureLod(overhead,p+.94,0.).rgb,
                 textureLod(overhead,p+vec2(0.,.94),0.).rgb,w.x);
  return mix(other,row,w.y);
}
void main(){
  vec3 dir=skyDirection();
  // Overlap the two edges of the horizon plate and blend into a separate
  // nadir projection as the camera looks down. No polar texture pinching.
  float heading=atan(-dir.x,-dir.z)+.66;
  float elevation=asin(clamp(dir.y,-1.,1.));
  // Vary magnification with azimuth to soften repeated cloud patterns.
  float u=fract(.568-(heading*4.+.55*sin(heading*3.)+.15*sin(heading*7.))/6.2831853);
  float h=(weather==1?.392:.483)-elevation*1.325;
  float rise=level-.56;
  h+=rise*(weather==0?.025:.091);
  float v=clamp(h,.01,.986);
  float band=weather==0?0.:float(weather-1);
  float blend=smoothstep(.02,.16,u);
  vec2 texcoord=vec2(u*.858,1.-(band+v)/3.);
  vec3 color=mix(textureLod(atlas,texcoord+vec2(.858,0.),0.).rgb,textureLod(atlas,texcoord,0.).rgb,blend);
  vec2 uv=vec2(u*.858,1.-v);
  vec3 cloudColor=mix(textureLod(clouds,uv+vec2(.858,0.),0.).rgb,textureLod(clouds,uv,0.).rgb,blend);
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
    vec3 river=mix(textureLod(landscape,xy+vec2(.89,0.),0.).rgb,
                   textureLod(landscape,xy,0.).rgb,smoothstep(.0,.1235,pos));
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
    vec3 wide=textureLod(landscape,farUV+vec2(sector<1.?0.:.9,0.),0.).rgb;
    vec3 close=textureLod(nearField,nearUV+vec2(sector<1.?.9:0.,0.),0.).rgb;
    vec3 battle=mix(wide,close,sector<1.?1.-edge:edge);
    vec3 down=tiledAerial(.532+lookDown*1.71);
    battle=mix(battle,down,smoothstep(.435,.51,depth));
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
    float x=fract(plateTurn+(turn*6.+.16*sin(3.*turn))/6.2831853)*.89;
    vec2 uv=vec2(x,clamp(.952+1.85*elevation,.002,.998));
    vec3 valley=mix(textureLod(landscape,uv+vec2(.89,0.),0.).rgb,
                    textureLod(landscape,uv,0.).rgb,smoothstep(.0,.11,x));
    vec3 jungle=tiledAerial(.53+lookDown*2.15);
    vec3 terrain=mix(valley,jungle,smoothstep(.445,.514,-elevation));
    if(weather==2)terrain*=vec3(.82,.88,.94);
    if(weather==3)terrain*=vec3(.47,.54,.67);
    color=mix(terrain,color,smoothstep(.001,.043,elevation));
  }
  vec3 clearSky=skylight(dir);
  float toward=max(dot(dir,sunVector),0.);
  float sunAltitude=sunVector.y;
  float dayMix=smoothstep(-.122,.13,sunAltitude);
  vec3 sunTint=mix(vec3(1.,.51,.225),vec3(1.,.963,.89),smoothstep(.01,.56,sunAltitude));
  float horizon=exp(-abs(elevation)*5.5);
  float lum=dot(color,vec3(.299,.587,.114));
  float warm=warmth*(.46+.54*toward);
  vec3 highlight=mix(vec3(.961,.989,1.034),vec3(1.76,.858,.411),warm);
  vec3 shade=mix(vec3(.91,.967,1.056),vec3(.672,.746,.933),warm);
  vec3 plate=expandPlate(color)*mix(shade,highlight,smoothstep(.35,.91,lum));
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
  vec3 haze=mix(vec3(.213,.284,.409),mix(vec3(.56,.685,.813),vec3(.855,.496,.284),warm),float(weather!=3));
  haze*=mix(vec3(.086,.155,.295),vec3(1.),sundown);
  float optical=exp(-.16*hazeStrength*(1.-clarity)/max(.08,abs(dir.y)+.079));
  if(weather==0) {
    // At shallow depression angles the path to the coast is many times
    // longer than the aircraft's height above sea level.
    float airPath=.043*hazeStrength/max(.021,-dir.y);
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
  if(bank.a>.004){
    vec3 local=clamp(bank.rgb/bank.a,0.,1.);
    float l=dot(local,vec3(.299,.587,.114));
    vec3 illuminated=expandPlate(local)*mix(shade,highlight,smoothstep(.42,.93,l));
    illuminated*=mix(vec3(.045,.091,.18),vec3(1.),sundown);
    illuminated+=.11*sunlight*pow(toward,12.)*l;
    color=mix(color,mix(haze,illuminated*cloudTint,.58+.42*clarity),bank.a);
  }
  gl_FragColor=vec4(color,panorama ? 1. : 0.);
}`

function atmosphere(
  texture: T.Texture,
  atlas: T.Texture,
  ground: T.Texture,
  volume: T.Texture,
  radiance: T.Texture,
  field: T.Data3DTexture,
) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      clouds: { value: texture },
      panorama: { value: false },
      volumeLayer: { value: volume },
      atlas: { value: atlas },
      nadir: { value: ground },
      winter: { value: false },
      steppe: { value: false },
      tropical: { value: false },
      plateTurn: { value: 0.455 },
      landscape: { value: null as T.Texture | null },
      overhead: { value: null as T.Texture | null },
      nearField: { value: null as T.Texture | null },
      invProj: { value: new T.Matrix4() },
      sunVector: { value: new T.Vector3() },
      cloudNoise: { value: field },
      veilScale: { value: 1 },
      warmth: { value: 0 },
      weather: { value: 1 },
      level: { value: 0.56 },
      clarity: { value: 1 },
      hazeStrength: { value: 1 },
      skyTint: { value: new T.Color() },
      cloudTint: { value: new T.Color() },
      radiance: { value: radiance },
      sunlight: { value: new T.Color() },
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
  progress: { scenery(done: number, total: number): void; beforeBuild(): Promise<void> },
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
  if (tuningEnabled) for (const light of [sun, fill, rim]) light.layers.enable(1)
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
    lowerSaxony,
    farmland,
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
    loader.loadAsync(weser),
    loader.loadAsync(geest),
  ])
  // A single panorama with a tiled vertical aerial beneath it.
  const plates = {
    jungle: [ridges, forest],
    delta: [plain, paddyMap],
    barbarossa: [russia, stripMap],
    kanal: [coast, hedges],
    weser: [lowerSaxony, farmland],
  }
  const volume = cloudVolume(software)
  const shadows = aircraftShadows(volume.noise, tuningEnabled)
  const air = daylight()
  const develop = lens(renderer, software)
  const sky = atmosphere(clouds, atlas, ground, volume.map, air.map, volume.noise)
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
  let pilot: T.Object3D
  const finish = aircraftFinish()
  let setOptics: ReturnType<typeof optics>
  let skyKey = '',
    shellKey = ''
  // Include all tunable inputs to each cached pass. During a drag, the
  // direct view refreshes even while the two reflection maps are deferred.
  function skyInputs(state: Settings) {
    return [
      state.cloudDensity,
      state.cloudScale,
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
  let focussed = false
  function visible(part: T.Object3D | null): boolean {
    return !part || (part.visible && visible(part.parent))
  }
  function focus(x: number, y: number) {
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(x, y), camera)
    // Raycaster distances are radial. Clip against the same plane used for the photograph.
    ray.near = camera.near / ray.ray.direction.dot(camera.getWorldDirection(new T.Vector3()))
    const hit = ray
      .intersectObject(bank)
      .find((h) => visible(h.object) && h.object.name !== 'Propeller exposure' && h.object !== canopy)
    if (!hit) return false
    focusPoint.copy(bank.worldToLocal(hit.point))
    focussed = true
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
  function draw(photo = false) {
    camera.updateMatrixWorld()
    const at = focussed ? bank.localToWorld(focusPoint.clone()) : controls.target.clone()
    const focusDepth = -at.applyMatrix4(camera.matrixWorldInverse).z
    const tuning = tuningEnabled && !photo && !document.body.classList.contains('hud-hidden')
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
    render(state, focusDepth, photo, inspect)
  }
  function render(state: Settings, focusDepth: number, photo: boolean, inspect: boolean) {
    if (!inspect) {
      air.render(renderer)
      reflections(state, !!restoreTimer)
      volume.render(renderer, camera, state, uniforms.sunVector.value, !!restoreTimer, photo)
      uniforms.invProj.value.copy(camera.projectionMatrixInverse)
    }
    const lighting = [
      model.id,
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
      develop(scene, camera, canopy, state, focusDepth, !!restoreTimer, photo, lighting)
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
  function invalidate() {
    if (!queued)
      queued = requestAnimationFrame(() => {
        queued = 0
        draw()
      })
  }
  // A submitted frame can still take time to finish on the GPU. Only wait
  // for scene changes, never on the orbit or slider update path.
  async function frameReady() {
    // invalidate() has already queued draw() ahead of this callback.
    await new Promise(requestAnimationFrame)
    if (!('fenceSync' in gl)) return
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
      if (hiddenCrew) for (const part of hiddenCrew.children) part.visible = true
      if (inside) for (const part of inside.children) part.visible = part.name === 'Hands on controls'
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
    focussed = false
    invalidate()
  }
  // Sparse outline of the model, including the swept propeller. A fixed
  // distance alone clips the wingtips at large bank angles and narrow crops.
  const outline: T.Vector3[] = []
  function mount(next: Model) {
    const adjustable = tuningEnabled || weatheringLevels(state).some((level) => level !== 1)
    const aircraft = buildFinish(adjustable, next.build)
    applyOcclusion(aircraft, embeddedBytes(maps['../assets/' + next.occlusion]))
    shadows.mount(aircraft)
    if (adjustable) finish.mount(aircraft)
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
    pilot = aircraft.getObjectByName('Pilot')!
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
    uniforms.plateTurn.value = panorama ? PLATE_TURN[panorama] : 0.455
    uniforms.landscape.value = panorama ? plates[panorama][0] : steppe ? distant : city
    uniforms.overhead.value = panorama ? plates[panorama][1] : steppe ? fields : streetsMap
    uniforms.nearField.value = steppe ? close : null
    canopy = aircraft.getObjectByName('Perspex hood') as Hood
    setOptics = optics(aircraft, dome.texture, probe, model)
    shellKey = ''
    outline.length = 0
    aircraft.updateWorldMatrix(true, true)
    const unbank = bank.quaternion.clone().invert()
    aircraft.traverse((part) => {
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
    if (!model.prop) return
    for (let i = 0; i < 48; i++) {
      const a = (2 * Math.PI * i) / 48
      outline.push(
        new T.Vector3(
          aircraft.position.x + model.prop.x,
          model.prop.radius * Math.cos(a),
          model.prop.radius * Math.sin(a),
        ),
      )
    }
  }
  let angle = 'formation'
  let offset: CameraOffset | undefined
  // Distances are derived from the sensor gate and the framing of each lens.
  function preset(name: string, cameraOffset?: CameraOffset) {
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
  function frame() {
    // The close views focus on the instruments or the crew through the glazing.
    const rear = angle === 'rearInstruments'
    const instruments = angle === 'instruments' || rear
    seatInView = rear ? bank.getObjectByName('Backseater') : instruments ? pilot : undefined
    controls.minDistance = instruments ? 0.1 : 2
    camera.up.set(0, 1, 0)
    if (instruments) camera.up.applyQuaternion(bank.quaternion)
    controls.target.set(...model.target)
    const freeW = width - inset,
      freeH = height - vertical
    const [az, elev, span, extent, nominalLens] = model.views[angle]
    if (angle === 'cockpit') {
      controls.target.set(...model.cockpit).applyQuaternion(bank.quaternion)
    }
    if (instruments) {
      // Use extra height in portrait crops for the sight and windscreen.
      const rise = T.MathUtils.clamp(((span * freeH) / freeW - extent) * 0.5, 0, 0.19)
      const panel = bank.getObjectByName(rear ? 'Rear instrument panel' : 'Instrument panel')!
      panel.localToWorld(controls.target.set(0, 0.034 + rise, 0))
    }
    if (angle === 'pilot') {
      // Aim in the pilot's seat frame, including the Phantom's nested cockpit.
      pilot.localToWorld(controls.target.set(-0.055, 0.432, 0.055))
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
    if (angle === 'underside' || angle === 'pilot' || instruments) axis.applyQuaternion(bank.quaternion)
    if (angle !== 'cockpit' && angle !== 'pilot' && !instruments) {
      const right = new T.Vector3().crossVectors(camera.up, axis).normalize()
      const up = new T.Vector3().crossVectors(axis, right)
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
    if (autoFrame && initial && lastBank !== -100 && (lastBank !== state.bank || lastDive !== state.dive))
      frame()
    appearance(state)
    project()
  }
  function appearance(state: Settings) {
    const { time, weather, cloud, visibility, exposure } = state
    const solar = air.set(time, visibility, weather, degToRad(state.azimuth))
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
    shadows.update(state, solar.dir, response.cloud)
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
    scene.fog = new T.FogExp2(
      new T.Color(weather === 3 ? 0x87919b : 0xc2cdde).multiplyScalar(0.1 + 0.9 * lightLevel),
      state.haze * (0.003 + 0.026 * (1 - clarity) ** 2),
    )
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
  async function capture(longEdge: number, onEncode: () => void) {
    clearTimeout(restoreTimer)
    restoreTimer = 0
    const scale = longEdge / Math.max(width, height)
    try {
      renderer.setDrawingBufferSize(Math.round(width * scale), Math.round(height * scale), 1)
      draw(true)
      onEncode()
      return new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(Error('Failed to encode PNG'))), 'image/png'),
      )
    } finally {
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
    resize,
    reset,
    update,
    capture,
    focus,
    clearFocus,
    preset,
    invalidate,
    ...(tuningEnabled
      ? {
          setShadowView(enabled: boolean) {
            if (shadowView === enabled) return
            shadowView = enabled
            invalidate()
          },
          setBefore(pass?: BeforePass) {
            if (before === pass) return
            before = pass
            if (pass) invalidate()
          },
        }
      : {}),
  }
}
