import * as T from 'three'
import { paintResponse } from './finish'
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

// Reuse Three's filtered shadow sample for the sun. The unshadowed rim
// light stays independent and the remaining physical lighting runs as usual.
const lights = T.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= (.*getShadow\( directionalShadowMap.*);/,
  `sunVisibility = $1;
   if (cloudShade > 0.0) {
     vec3 point = cameraPosition + geometryPosition * mat3(viewMatrix);
     float density = highCloud(point, solarDirection);
     sunVisibility *= 1.0 - cloudShade * (.12 + .82 * smoothstep(.29,.76,density));
   }
   directLight.color *= sunVisibility;`,
)

const indirect = `
#include <aomap_fragment>
// Vertex colours hold baked hemisphere visibility, not pigment. Keep direct
// sunlight intact and let the cavities attenuate the sky and its reflections.
float cavity = pow(max(vColor.r, .001), occlusionStrength);
float facingSun = smoothstep(-.08,.32,dot(geometryNormal,directionalLights[0].direction));
vec3 bounce = mix(shadeTint, vec3(1.), sunVisibility * facingSun);
reflectedLight.indirectDiffuse *= bounce * cavity;
reflectedLight.indirectSpecular *= mix(vec3(1.), bounce * cavity, .78);
`

export function shadowFragment(source: string) {
  const declarations = `
    ${highCloud}
    uniform vec3 solarDirection, shadeTint;
    uniform float occlusionStrength, cloudShade;
    uniform bool exteriorProbe;
  `
  return (
    declarations +
    source
      .replace('#include <color_fragment>', 'float sunVisibility = 1.0;')
      .replace('#include <lights_fragment_begin>', lights)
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

export function aircraftShadows(noise: T.Data3DTexture, tuningEnabled: boolean) {
  const uniforms = {
    exteriorProbe: { value: false },
    cloudNoise: { value: noise },
    veilScale: { value: 1 },
    cloudShade: { value: 0 },
    solarDirection: { value: new T.Vector3() },
    shadeTint: { value: new T.Color() },
    occlusionStrength: { value: 1 },
  }
  const diagnostic = { value: false }
  const prepare: T.Material['onBeforeCompile'] = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = paintResponse(shadowFragment(shader.fragmentShader))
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
  function mount(aircraft: T.Group) {
    for (const mesh of solidParts(aircraft)) {
      if (!(mesh.material instanceof T.MeshStandardMaterial)) continue
      if (tuningEnabled) mesh.layers.enable(1)
      mesh.material.onBeforeCompile = prepare
    }
  }
  function update(state: Settings, sun: T.Vector3, amount: number) {
    uniforms.occlusionStrength.value = state.ambientOcclusion
    uniforms.shadeTint.value.set(state.shadowTint)
    uniforms.solarDirection.value.copy(sun)
    uniforms.cloudShade.value = amount * T.MathUtils.smoothstep(sun.y, 0, 0.08)
    uniforms.veilScale.value = state.cloudScale
  }
  return { mount, update, diagnostic, exteriorProbe: uniforms.exteriorProbe }
}
