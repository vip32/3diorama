import * as T from 'three'
import { reflectionRay, reflectionLight, type ScreenReflections } from './reflections'
import { cloudTransmittance, type cloudShadow } from './cloudShadow'
import { skinMap, skinResponse } from './skin'
import { paintResponse } from './finish'
import { beadTravel, canopyRail, panelWater, surfaceWater } from './wet'
import { solidParts } from './occlusion'
import type { Settings } from './settings'

// The local cumulus bank can be below the aircraft. Project the upper veil
// along the sun ray instead, using the same world coordinates as the sky.
export const highCloud = `
precision highp sampler3D;
uniform sampler3D cloudNoise;
uniform float veilScale;
float highCloud(vec3 origin, vec3 dir){
  vec2 slope=dir.xz/(max(dir.y,0.)+.08);
  vec2 p=(slope+(origin.xz-origin.y*slope)/120.)/veilScale;
  p=mat2(.901,.434,-.434,.901)*p;
  p.y+=.113*sin(p.x*1.1)+.083*sin(p.x*2.6);
  p.y+=.172*texture(cloudNoise,vec3(p*.135,.88)).r;
  float n=texture(cloudNoise,vec3(p*vec2(.058,.274),.92)).r;
  float fine=texture(cloudNoise,vec3(p*vec2(.155,.905),.13)).r;
  float filaments=texture(cloudNoise,vec3(p*vec2(.4,3.8),.64)).r;
  return n*.53+fine*.34+filaments*.13;
}
`

export function shadowResponse(state: Settings, autoSize: number, maxSize: number) {
  const size = Math.min(state.shadowResolution || autoSize, maxSize)
  const cover = state.weather ? (state.cloud / 100) * state.cloudDensity : 0
  // The storm and overcast plates still have a diffuse sky when the near
  // cloud bank is low. Clear skies always respect the manual settings.
  const bank = Math.min(1, cover)
  const diffuse = state.weatherCoupling
    ? [0, 0.32 * bank, 0.65 + 0.2 * bank, 0.9 + 0.1 * bank][state.weather]
    : 0
  return {
    size,
    intensity: state.shadows * (1 - 0.68 * diffuse),
    // PCF radius is measured in texels. Keep its world size stable as the
    // resolution changes, including in the lower software rendering tier.
    radius: ((state.softness + 3.5 * diffuse) * size) / 2048,
    cloud: state.cloudShadows * (1 - Math.exp(-3.2 * cover)),
  }
}

// A shallow, wavelength-dependent diffuse wrap approximates light returning
// through skin at grazing incidence. (1+w)^2 normalises the lobe over the
// sphere. Retain the original visibility, Fresnel and surface specular.
export const skinScatter = `
vec3 skinCosine(float nl) {
  const vec3 w = vec3(.24,.105,.065);
  return mix(vec3(max(nl,0.)),max(vec3(0.),nl+w)/((1.+w)*(1.+w)),.46);
}
`

// Reuse Three's filtered shadow sample for the sun. The unshadowed rim
// light stays independent and the remaining physical lighting runs as usual.
const lights = T.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= (.*getShadow\( directionalShadowMap.*);/,
  `sunVisibility = $1;
   if (cloudShade > 0.0) {
     vec3 point = cameraPosition + geometryPosition * mat3(viewMatrix);
     float density = highCloud(point, solarDirection);
     float veil = 1.0 - .52 * smoothstep(.48,.84,density);
     sunVisibility *= mix(1., veil * cloudSun(point), cloudShade);
   }
   directLight.color *= sunVisibility;`,
)

// Directions were integrated in the assembled airframe frame. Rotate once
// per vertex, including for the canopy probe and the comparison camera.
const transferVertex = `
attribute vec3 blockedSky, bounceDirection, bounceColour;
uniform mat3 flightRotation;
varying vec3 vBlocked, vSource, vReturn;
`
const transfer = `
mat3 airToView = mat3(viewMatrix)*flightRotation;
vBlocked = airToView*((blockedSky*255.-128.)/127.);
vSource = airToView*((bounceDirection*255.-128.)/127.);
vReturn = bounceColour*bounceColour;
`
const indirect = `
#include <aomap_fragment>
// Vertex colours hold baked hemisphere visibility, not pigment. Keep direct
// sunlight intact and let the cavities attenuate the sky and its reflections.
float cavity = pow(max(vColor.r, .001), occlusionStrength);
float facingSun = smoothstep(-.08,.32,dot(geometryNormal,directionalLights[0].direction));
vec3 bounce = mix(shadeTint, vec3(1.), sunVisibility * facingSun);
reflectedLight.indirectDiffuse *= bounce * cavity;
reflectedLight.indirectSpecular *= mix(vec3(1.), bounce * cavity, .78);
#ifdef USE_ENVMAP
  // Redirect the diffuse sky lobe away from blocked directions. Occlude
  // the sky reflection most when the reflected ray points into the body.
  float blocked = saturate(dot(reflect(-geometryViewDir,geometryNormal),vBlocked));
  reflectedLight.indirectSpecular *= 1.-min(.82,1.35*blocked*occlusionStrength*(1.-localCoverage));
  vec3 incoming = getIBLIrradiance(normalize(vSource+geometryNormal*.001));
  // First angular moment of the receiving surfaces, projected against the
  // current solar direction. Avoid lighting sealed cavities through the skin.
  float cosine = max(0.,dot(vSource,directionalLights[0].direction));
  incoming += directionalLights[0].color * cosine * smoothstep(.38,.96,vColor.r) * (1.-.4*cloudShade);
  vec3 returned = vReturn * incoming * RECIPROCAL_PI;
  // A metal returns the neighbouring panel through reflection. Only
  // supply the part that the screen-space ray could not already see.
  reflectedLight.indirectDiffuse += bouncedLight * returned * material.diffuseContribution * cavity;
  reflectedLight.indirectSpecular += bouncedLight * returned * material.specularColorBlended
    * min(1.,blocked*3.) * (1.-localCoverage);
#endif
`

export function shadowFragment(source: string, crewSkin = false) {
  if (crewSkin) {
    source = source.replace(
      '#include <lights_physical_pars_fragment>',
      skinScatter +
        T.ShaderChunk.lights_physical_pars_fragment.replace(
          'irradiance * diffuseBRDF',
          'directLight.color * skinCosine(dot(geometryNormal,directLight.direction)) * diffuseBRDF',
        ),
    )
  }
  const declarations = `
    ${highCloud}
    ${cloudTransmittance}
    ${reflectionRay}
    uniform vec3 solarDirection, shadeTint;
    uniform float occlusionStrength, cloudShade;
    uniform bool exteriorProbe;
    varying vec3 vBlocked, vSource, vReturn;
    uniform float bouncedLight;
    #ifdef PANEL_SKIN
      uniform sampler2D panelMap;
      uniform float panelStrength;
      uniform mat3 flightRotation;
      ${panelWater}
    #endif
  `
  return (
    declarations +
    source
      .replace('#include <color_fragment>', 'float sunVisibility = 1.0, localCoverage = 0.;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + skinResponse)
      .replace(
        '#include <lights_fragment_maps>',
        T.ShaderChunk.lights_fragment_maps
          .replace('radiance += iblRadiance;', reflectionLight)
          .replace(
            'getIBLIrradiance( geometryNormal )',
            'getIBLIrradiance(normalize(geometryNormal - min(occlusionStrength,1.)*vBlocked))',
          ),
      )
      .replace('#include <lights_fragment_begin>', lights)
      .replace(
        '#include <fog_fragment>',
        `
        #ifdef USE_FOG
          gl_FragColor.rgb = mix(fogColor,gl_FragColor.rgb,exp(-fogDensity * length(vViewPosition)));
        #endif
      `,
      )
      .replace('#include <aomap_fragment>', indirect)
      .replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>
        // The film uses alpha for indirect luminance. The cube camera
        // still needs ordinary coverage to composite against the sky.
        if (!exteriorProbe) {
          vec3 ambient = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular;
          gl_FragColor.a = dot(ambient, vec3(.2126,.7152,.0722));
        }`,
      )
  )
}

export function aircraftShadows(
  noise: T.Data3DTexture,
  tuningEnabled: boolean,
  deck: ReturnType<typeof cloudShadow>['shadow'],
  reflection?: ScreenReflections,
) {
  const uniforms = {
    ...deck,
    ...reflection?.uniforms,
    exteriorProbe: { value: false },
    cloudNoise: { value: noise },
    veilScale: { value: 1 },
    cloudShade: { value: 0 },
    solarDirection: { value: new T.Vector3() },
    shadeTint: { value: new T.Color() },
    occlusionStrength: { value: 1 },
    flightRotation: { value: new T.Matrix3() },
    bouncedLight: { value: 1 },
    panelStrength: { value: 1 },
    wetFilm: { value: 0 },
    travel: { value: 0 },
    rainRail: { value: null as Float32Array | null },
  }
  const diagnostic = { value: false }
  const suspended = new WeakSet<T.Material>()
  const loadRotation = { value: new T.Matrix3() }
  let lift: T.Object3D | undefined
  const prepare = function (this: T.MeshStandardMaterial, shader: T.WebGLProgramParametersWithUniforms) {
    shader.vertexShader =
      transferVertex +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + transfer)
    const panel = this.bumpMap && skinMap(this.bumpMap)
    if (panel) shader.uniforms.panelMap = { value: panel }
    Object.assign(shader.uniforms, uniforms)
    if (suspended.has(this)) shader.uniforms.flightRotation = loadRotation
    shader.fragmentShader = paintResponse(
      shadowFragment(shader.fragmentShader, this.defines?.CREW_SKIN === 1),
    )
    if (tuningEnabled) {
      shader.uniforms.inspectShadows = diagnostic
      shader.fragmentShader =
        'uniform bool inspectShadows;\n' +
        shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `#include <dithering_fragment>
           if (inspectShadows) gl_FragColor = vec4(vec3(cavity * sunVisibility), 1.);`,
        )
    }
  }
  function mount(aircraft: T.Group, lifts: T.Object3D[] = []) {
    lift = lifts[0]
    for (const load of lifts)
      load.traverse((part) => {
        if (part instanceof T.Mesh) suspended.add(part.material)
      })
    uniforms.rainRail.value = canopyRail(aircraft)
    for (const mesh of solidParts(aircraft)) {
      if (!(mesh.material instanceof T.MeshStandardMaterial)) continue
      if (tuningEnabled) mesh.layers.enable(1)
      if (mesh.material.bumpMap && skinMap(mesh.material.bumpMap))
        mesh.material.defines = {
          ...mesh.material.defines,
          PANEL_SKIN: 1,
          ...(reflection ? { AIRFRAME_SSR: 1 } : {}),
        }
      mesh.material.onBeforeCompile = prepare
    }
  }
  function update(state: Settings, sun: T.Vector3, amount: number, rotation: T.Quaternion, speed: number) {
    uniforms.flightRotation.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(rotation))
    // The local bake follows the slings even when they counter-rotate.
    if (lift) loadRotation.value.setFromMatrix4(lift.matrixWorld)
    uniforms.bouncedLight.value = state.bouncedLight
    uniforms.panelStrength.value = Math.min(2.5, state.panelRelief * state.weathering)
    uniforms.wetFilm.value = surfaceWater(state)
    uniforms.travel.value = beadTravel(speed, state)
    uniforms.occlusionStrength.value = state.ambientOcclusion
    uniforms.shadeTint.value.set(state.shadowTint)
    uniforms.solarDirection.value.copy(sun)
    uniforms.cloudShade.value = amount * T.MathUtils.smoothstep(sun.y, 0, 0.08)
    uniforms.veilScale.value = state.cloudScale
  }
  return { mount, update, diagnostic, exteriorProbe: uniforms.exteriorProbe }
}
