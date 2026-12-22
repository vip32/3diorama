import * as T from 'three'
import type { weatheringDefaults } from './settings'
import { wetPaint } from './wet'

type Levels = typeof weatheringDefaults
const local = ['exhaustSoot', 'gunResidue', 'walkwayWear', 'grime'] as const
type Effect = (typeof local)[number] | 'paintWear' | 'base'
type Surface = CanvasRenderingContext2D

export function weatheringLevels(state: Levels) {
  return [state.paintWear, ...local.map((key) => state[key])].map((x) => x * state.weathering)
}

// The builders are synchronous. Offline exports and unmodified production
// scenes paint straight onto the original sheets without any extra maps.
let collecting = false
export function buildFinish<T>(enabled: boolean, build: () => T) {
  const previous = collecting
  collecting = enabled
  try {
    return build()
  } finally {
    collecting = previous
  }
}

function blank(canvas: HTMLCanvasElement, scale = 1) {
  const copy = document.createElement('canvas')
  copy.width = Math.ceil(canvas.width * scale)
  copy.height = Math.ceil(canvas.height * scale)
  return copy.getContext('2d')!
}

type Maps = { cleanPaint: T.Texture; cleanSurface: T.Texture; deposits: T.Texture }
const finishes = new WeakMap<T.Texture, Maps>()

// Use the very same brush strokes for both finishes. A clean sheet receives
// the markings, panelwork and grain, while the normal canvas receives every
// stroke as before. The four local layers share a lower-resolution RGBA mask.
// The mask selects which slider controls a difference, never its opacity.
export function finishLayers() {
  let active: Effect | undefined
  function layer(kind: Effect, draw: () => void) {
    if (active || !collecting) return draw()
    active = kind
    try {
      draw()
    } finally {
      active = undefined
    }
  }
  const clean: Surface[] = []
  const masks: Surface[] = []
  function surface(canvas: HTMLCanvasElement) {
    const original = canvas.getContext('2d')!
    if (!collecting) return original
    const base = blank(canvas)
    if (!clean.length) {
      for (const _ of local) {
        const mask = blank(canvas, 0.5)
        mask.scale(mask.canvas.width / canvas.width, mask.canvas.height / canvas.height)
        masks.push(mask)
      }
    }
    const coverage = clean.length ? [] : masks
    clean.push(base)
    const copies = [base, ...coverage]
    const methods = new Map<PropertyKey, (...args: unknown[]) => unknown>()
    return new Proxy(original, {
      set(ctx, key, value) {
        for (const copy of copies) Reflect.set(copy, key, value)
        return Reflect.set(ctx, key, value)
      },
      get(ctx, key) {
        const value = Reflect.get(ctx, key)
        if (typeof value !== 'function') return value
        if (!methods.has(key)) {
          const draws = ['stroke', 'fill', 'fillRect', 'fillText', 'drawImage'].includes(String(key))
          methods.set(key, (...args: unknown[]) => {
            if (draws) {
              const target =
                !active || active === 'base'
                  ? base
                  : active !== 'paintWear' && coverage[local.indexOf(active)]
              if (target) value.apply(target, args)
            } else if (!String(key).startsWith('create')) {
              for (const copy of copies) value.apply(copy, args)
            }
            return value.apply(ctx, args)
          })
        }
        return methods.get(key)
      },
    })
  }
  function attach(map: T.CanvasTexture, physical: T.CanvasTexture) {
    if (!clean.length) return
    const { width, height } = masks[0].canvas
    const data = new Uint8Array(width * height * 4)
    for (const [channel, mask] of masks.entries()) {
      const alpha = mask.getImageData(0, 0, width, height).data
      for (let i = 0; i < data.length; i += 4) data[i + channel] = alpha[i + 3]
      mask.canvas.width = 0
    }
    const deposits = new T.DataTexture(data, width, height)
    deposits.generateMipmaps = true
    deposits.minFilter = T.LinearMipmapLinearFilter
    deposits.magFilter = T.LinearFilter
    deposits.needsUpdate = true
    const cleanPaint = new T.CanvasTexture(clean[0].canvas)
    const cleanSurface = new T.CanvasTexture(clean[1].canvas)
    cleanPaint.flipY = cleanSurface.flipY = false
    cleanPaint.colorSpace = map.colorSpace
    cleanPaint.anisotropy = map.anisotropy
    cleanSurface.anisotropy = physical.anisotropy
    finishes.set(map, { cleanPaint, cleanSurface, deposits })
    map.addEventListener('dispose', () => {
      cleanPaint.dispose()
      cleanSurface.dispose()
      deposits.dispose()
      finishes.delete(map)
    })
  }
  return { layer, surface, attach }
}

// The enamel's outer reflection follows the panel relief but smooths
// the finest grain. Exposed metal and dry deposits break up that layer.
// Use the resolved physical channels so this also follows live wear edits.
export function paintResponse(source: string) {
  return source.replace(
    '#include <lights_physical_fragment>',
    `
    ${wetPaint}
    #include <lights_physical_fragment>
    #if defined(USE_CLEARCOAT) && defined(USE_BUMPMAP) && defined(USE_ROUGHNESSMAP)
      float dull = smoothstep(.36, .65, roughnessFactor);
      float bare = smoothstep(.12, .72, metalnessFactor);
      material.clearcoat *= (1. - bare) * (1. - .86 * dull);
      material.clearcoatRoughness = clamp(material.clearcoatRoughness
        + .19 * dull + .55 * (roughnessFactor - .37), .18, 1.);
      clearcoatNormal = normalize(mix(clearcoatNormal, normal, .72));
      #ifdef PANEL_SKIN
        // Water forms an outer dielectric even where lacquer has worn away.
        material.clearcoat=mix(material.clearcoat,.62,water);
        material.clearcoatRoughness=mix(material.clearcoatRoughness,min(1.,.12+geometryRoughness),water);
        material.clearcoat=mix(material.clearcoat,1.,beading);
        material.clearcoatRoughness=mix(material.clearcoatRoughness,min(1.,dropRoughness+geometryRoughness),beading);
        // Fine orange peel belongs to the enamel. Let it vanish as soon
        // as a pixel covers several grains, while the panel stays legible.
        vec2 speck = vBumpMapUv * vec2(textureSize(bumpMap,0)) * 1.7;
        float closeUp = 1.-smoothstep(.42,1.35,length(fwidth(speck)));
        vec3 peel = sin(vec3(speck, speck.x+speck.y)*vec3(3.21,4.52,2.38));
        clearcoatNormal = normalize(clearcoatNormal + closeUp * panelStrength * .012 *
          (normalize(uSkin+vec3(1e-14))*peel.x+normalize(vSkin+vec3(1e-14))*peel.y)*peel.z);
      #endif
    #endif
  `,
  )
}

// Interpolate in paint space, before lighting, so the same settings apply to
// the aircraft, its canopy reflections, comparisons and full-resolution photos.
const declarations = `
uniform sampler2D cleanPaint, cleanSurface, deposits;
uniform vec4 localLevels;
uniform float wearLevel;
float finishLevel(vec2 uv) {
  vec4 weights = texture2D(deposits,uv);
  float sum = dot(weights,vec4(1.));
  return mix(wearLevel,dot(weights,localLevels)/max(sum,0.00001),smoothstep(0.,0.018,sum));
}
// Add density above the original level with a soft limit at black and white.
vec3 finishMix(vec3 base, vec3 stock, float strength) {
  vec3 d = stock-base;
  vec3 room = max(mix(stock * .66,1.-stock,step(0.,d)),vec3(.00001));
  vec3 extra = d * max(strength-1.,0.);
  return mix(base,stock,min(strength,1.)) + extra * room / (room+abs(extra));
}
`

export function aircraftFinish() {
  const localLevels = { value: new T.Vector4(1, 1, 1, 1) }
  const wearLevel = { value: 1 }
  function update(state: Levels) {
    const [paint, ...rest] = weatheringLevels(state)
    wearLevel.value = paint
    localLevels.value.fromArray(rest)
  }
  function mount(aircraft: T.Group) {
    const seen = new Set<T.Material>()
    aircraft.traverse((part) => {
      if (!(part instanceof T.Mesh)) return
      const m = part.material
      if (!(m instanceof T.MeshStandardMaterial) || !m.map || seen.has(m)) return
      const maps = finishes.get(m.map)
      if (!maps) return
      seen.add(m)
      const prepare = m.onBeforeCompile
      m.onBeforeCompile = function (shader, renderer) {
        prepare.call(this, shader, renderer)
        Object.assign(shader.uniforms, {
          localLevels,
          wearLevel,
          cleanPaint: { value: maps.cleanPaint },
          cleanSurface: { value: maps.cleanSurface },
          deposits: { value: maps.deposits },
        })
        shader.fragmentShader =
          declarations +
          shader.fragmentShader
            .replace(
              '#include <map_fragment>',
              `
            float strength = finishLevel(vMapUv);
            vec4 coated = texture2D(map,vMapUv);
            coated.rgb = finishMix(texture2D(cleanPaint,vMapUv).rgb,coated.rgb,strength);
            diffuseColor *= coated;
          `,
            )
            .replace(
              '#include <roughnessmap_fragment>',
              `
            vec3 surface = finishMix(texture2D(cleanSurface,vRoughnessMapUv).rgb,texture2D(roughnessMap,vRoughnessMapUv).rgb,strength);
            float roughnessFactor = roughness * surface.g;
          `,
            )
            .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * surface.b;')
            .replace(
              '#include <bumpmap_pars_fragment>',
              T.ShaderChunk.bumpmap_pars_fragment.replace(
                /texture2D\( bumpMap, (.*?) \).x/g,
                'mix(texture2D(cleanSurface, $1).x, texture2D(bumpMap, $1).x, min(finishLevel(vBumpMapUv), 1.5))',
              ),
            )
      }
    })
  }
  return { mount, update }
}
