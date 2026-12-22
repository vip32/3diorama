import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { models } from '../src/models'
import { optics } from '../src/optics'
import { flights } from '../src/plateFlight'
import { glazingPass } from '../src/photography'
import { cloudShadow } from '../src/cloudShadow'
import { aircraftShadows } from '../src/shadows'
import { skin } from '../src/skin'
import { grid } from '../src/geometry'
import { beadTravel, canopyRail, surfaceWater } from '../src/wet'

test('surface water follows the weather and sliding droplets follow the shutter', () => {
  const water = (weather: number, wetness = 1) => surfaceWater({ weather, wetness })
  assert.equal(water(0, 2), 0)
  assert.equal(water(1, 2), 0)
  assert.equal(water(3, 0), 0)
  assert(water(2) > 0 && water(2) < water(3) && water(3) < water(3, 2))
  const travel = (speed: number, shutter: number, blur = true) => beadTravel(speed, { blur, shutter })
  assert.equal(travel(100, 320, false), 0)
  assert.equal(travel(100, 320) * 2, travel(200, 320))
  assert.equal(travel(100, 500) * 4, travel(100, 125))
  assert(travel(246, 100) <= 0.04)
})

test('rain shelter follows the sloping canopy sill in airframe metres on either UV winding', () => {
  const aircraft = new T.Group()
  aircraft.position.x = -4
  for (const sign of [-1, 1]) {
    const pane = grid(5, 6, (u, v) => [
      2 + 3 * u,
      0.45 + 0.3 * u + Math.sin(Math.PI * v),
      sign * (2 * v - 1) * (0.25 + 0.15 * u),
      u,
      v,
    ])
    const hood = new T.Mesh(pane)
    hood.name = 'Perspex hood'
    aircraft.add(hood)
    const rail = canopyRail(aircraft)
    for (let i = 0; i < rail.length; i += 3) {
      const u = i / (rail.length - 3)
      assert(Math.abs(rail[i] - (3 * u - 2)) < 1e-6)
      assert(Math.abs(rail[i + 1] - (0.45 + 0.3 * u)) < 1e-6)
      assert(Math.abs(rail[i + 2] - (0.25 + 0.15 * u)) < 1e-6)
    }
    aircraft.remove(hood)
  }
})

test('wetness reaches the exterior and hood together without changing baked paint or dressing the crew', () => {
  const model = models.find((m) => m.id === 'f4')!
  const aircraft = new T.Group()
  const hood = new T.Mesh(new T.PlaneGeometry(), new T.ShaderMaterial())
  hood.name = 'Perspex hood'
  const map = new T.Texture()
  const profile = skin(1, 1, 32, 32, 11)
  profile.panels([0, 1], [0, 1])
  profile.attach(map)
  const paint = new T.MeshPhysicalMaterial({ bumpMap: map, roughnessMap: map, clearcoat: 0.18 })
  const crew = new T.MeshPhysicalMaterial({ bumpMap: new T.Texture() })
  aircraft.add(hood, new T.Mesh(undefined, paint), new T.Mesh(undefined, crew))
  const noise = new T.Data3DTexture()
  const shadows = aircraftShadows(noise, false, cloudShadow(noise, false, true).shadow)
  shadows.mount(aircraft)
  assert.equal(paint.defines?.PANEL_SKIN, 1)
  assert.equal(crew.defines?.PANEL_SKIN, undefined)
  const shader = { ...T.ShaderLib.physical, uniforms: {} } as T.WebGLProgramParametersWithUniforms
  paint.onBeforeCompile(shader, {} as T.WebGLRenderer)
  const source = shader.fragmentShader
  assert(source.includes('if(wetFilm>0.)'))
  assert(source.indexOf('if(wetFilm>0.)') < source.indexOf('#include <lights_physical_fragment>'))
  // The path tracer reads the base normal and roughness before the lights.
  const primary = source.slice(0, source.indexOf('#include <lights_physical_fragment>'))
  assert.match(primary, /if\(!isOrthographic\)[\s\S]*rainExposure\(p\)[\s\S]*runoff\(p,local,pooling\)/)
  assert.match(primary, /normal=normalize\(normal\+slope/)
  assert.match(primary, /roughnessFactor=mix\(roughnessFactor,dropRoughness,beading\)/)
  const probe = new T.CubeCamera(0.1, 10, new T.WebGLCubeRenderTarget(1))
  const update = optics(aircraft, new T.Texture(), probe, model)
  const sun = new T.Vector3(0, 1, 0)
  for (const [weather, wetness, shutter] of [
    [3, 2, 100],
    [3, 0, 320],
    [1, 1, 800],
    [2, 1, 1250],
    [0, 2, 2000],
  ]) {
    const state = { ...model.defaults, weather, wetness, shutter, weathering: 0 }
    update(state, sun, 1, 0, new T.Color())
    shadows.update(state, sun, 0, new T.Quaternion(), flights[model.terrain].speed)
    assert.equal(shader.uniforms.travel.value, hood.material.uniforms.travel.value)
    assert.equal(shader.uniforms.travel.value, beadTravel(flights[model.terrain].speed, state))
    assert.equal(shader.uniforms.panelStrength.value, 0)
    assert.equal(shader.uniforms.wetFilm.value, surfaceWater(state))
    assert.equal(hood.material.uniforms.wetFilm.value, surfaceWater(state))
    assert.equal(paint.bumpMap, map)
    assert.equal(paint.clearcoat, 0.18)
  }
})

test('the refractive pane samples a distinct colour target and releases it even after a failed draw', () => {
  const film = new T.WebGLRenderTarget(640, 480, { depthTexture: new T.DepthTexture(640, 480) })
  const pass = glazingPass(film)
  const camera = new T.PerspectiveCamera()
  const hood = new T.Mesh(new T.PlaneGeometry(), new T.ShaderMaterial())
  hood.position.z = -5
  hood.updateMatrixWorld()
  const glass = {
    transmitted: { value: null },
    behind: { value: null },
    separate: { value: false },
    offset: { value: new T.Vector2() },
  }
  hood.material.uniforms = glass
  let destination = film
  const renderer = {
    getClearAlpha: () => 1,
    setClearAlpha: () => {},
    setRenderTarget: (target: T.WebGLRenderTarget) => (destination = target),
    render() {
      assert.equal(glass.transmitted.value, film.texture)
      assert.equal(glass.behind.value, film.depthTexture)
      assert.notEqual(destination.texture, film.texture)
      throw Error('Interrupted draw')
    },
  } as unknown as T.WebGLRenderer
  assert.throws(() => pass.render(renderer, camera, hood), /Interrupted draw/)
  assert.equal(glass.transmitted.value, null)
  assert.equal(glass.behind.value, null)
  assert.equal(glass.separate.value, false)
})
