import { openTuning } from '../tuning'
import { films, type FilmStyle } from '../film'
import type { calibration } from './calibration'
import './panel.css'
import { createElement, RotateCcw } from 'lucide'
import type { Model } from '../models'
import { factory, weatheringDefaults, type Settings, type ProjectDefaults } from '../settings'
import { maxBytes, options, parsePreset, preset, ranges } from './presets'
import { comparison, type BeforePass } from './comparison'

type Key = keyof Settings
type Bridge = {
  calibration: ReturnType<typeof calibration>
  state: Settings
  view: HTMLElement
  dimensions(): void
  current(): Model
  locked(): Settings | undefined
  apply(settings: Settings, drag: boolean): void
  loadDefaults(config: ProjectDefaults): void
  setBefore(pass?: BeforePass): void
  setShadowView(enabled: boolean): void
}

const groups: [string, Partial<Record<Key, string>>][] = [
  [
    'Atmosphere',
    {
      weather: 'Weather',
      wetness: 'Surface water',
      time: 'Time of day',
      azimuth: 'Sun rotation',
      visibility: 'Visibility',
      haze: 'Haze strength',
      skyTint: 'Backdrop tint',
    },
  ],
  [
    'Clouds',
    { cloud: 'Cloud level', cloudDensity: 'Density', cloudScale: 'Cloud size', cloudTint: 'Cloud tint' },
  ],
  [
    'Lighting',
    {
      sunlight: 'Sunlight',
      sunTint: 'Sun tint',
      fill: 'Fill light',
      fillTint: 'Fill tint',
      rim: 'Rim light',
      reflections: 'Reflections',
      bouncedLight: 'Bounced light',
    },
  ],
  [
    'Shadows',
    {
      shadows: 'Shadow strength',
      softness: 'Shadow softness',
      ambientOcclusion: 'Ambient occlusion',
      contactShading: 'Contact shading',
      cloudShadows: 'Cloud shadows',
      weatherCoupling: 'Weather coupling',
      shadowTint: 'Shadow colour',
      shadowBias: 'Shadow bias',
      shadowResolution: 'Resolution',
    },
  ],
  [
    'Aircraft',
    {
      bank: 'Bank angle',
      dive: 'Dive angle',
      canopy: 'Canopy shine',
      shimmer: 'Exhaust shimmer',
      blur: 'Motion blur',
      shutter: 'Shutter',
      rpm: 'Propeller speed',
    },
  ],
  [
    'Weathering',
    {
      weathering: 'Overall strength',
      exhaustSoot: 'Exhaust soot',
      gunResidue: 'Gun residue',
      paintWear: 'Paint wear',
      panelRelief: 'Panel relief',
      walkwayWear: 'Walkway wear',
      grime: 'Oil & grime',
    },
  ],
  [
    'Camera',
    { lens: 'Focal length', exposure: 'Exposure', depthOfField: 'Depth of field', aperture: 'Aperture' },
  ],
  [
    'Film & colour',
    {
      film: 'Process',
      archiveCondition: 'Archive condition',
      grain: 'Grain',
      bloom: 'Bloom',
      vignette: 'Vignette',
      contrast: 'Contrast',
      saturation: 'Saturation',
      printTint: 'Print tint',
    },
  ],
  [
    'Orbit controls',
    {
      enableRotate: 'Rotate',
      rotateSpeed: 'Rotation speed',
      enableZoom: 'Zoom',
      zoomSpeed: 'Zoom speed',
      zoomToCursor: 'Zoom to cursor',
      enablePan: 'Pan',
      panSpeed: 'Pan speed',
    },
  ],
]
function format(key: Key, value: number) {
  if (key === 'time') {
    const minutes = Math.round(value * 60)
    return (
      Math.floor(minutes / 60)
        .toString()
        .padStart(2, '0') +
      ':' +
      String(minutes % 60).padStart(2, '0')
    )
  }
  if (key === 'aperture') return 'ƒ/' + value.toFixed(1)
  if (key === 'rpm') return value + ' rpm'
  if (key === 'shutter') return '1/' + value + ' s'
  if (key === 'bank' || key === 'dive' || key === 'azimuth') return value + '°'
  if (key === 'cloud') return value + '%'
  if (key === 'shadowBias') return value.toFixed(5)
  if (
    key === 'contactShading' ||
    key === 'archiveCondition' ||
    key === 'cloudShadows' ||
    key === 'shadows' ||
    key === 'panelRelief' ||
    key === 'wetness' ||
    key === 'shimmer' ||
    key === 'bouncedLight' ||
    key in weatheringDefaults
  )
    return Math.round(value * 100) + '%'
  if (key === 'visibility') return value + ' km'
  if (key === 'lens') return value + ' mm'
  if (key === 'exposure') return value.toFixed(1) + ' EV'
  return value.toFixed(2)
}
function choice(key: Key, value: string | number) {
  if (key === 'film') return films[value as FilmStyle].label
  if (key === 'shadowResolution') return value ? value + ' × ' + value : 'Auto'
  if (key === 'weather') return ['Clear', 'Fair', 'Overcast', 'Storm'][Number(value)]
  return format(key, Number(value))
}
function control(key: Key, value: Settings[Key]) {
  if (key in options) {
    const select = document.createElement('select')
    for (const item of options[key as keyof typeof options])
      select.add(new Option(choice(key, item), String(item)))
    return select
  }
  const input = document.createElement('input')
  if (key in ranges) {
    const [min, max, step] = ranges[key as keyof typeof ranges]
    Object.assign(input, { type: 'range', min, max, step })
  } else input.type = typeof value === 'boolean' ? 'checkbox' : 'color'
  return input
}
function inactive(key: Key, state: Settings) {
  if (key === 'wetness') return state.weather < 2
  if (key === 'shutter' || key === 'rpm') return !state.blur
  if (key === 'aperture') return !state.depthOfField
  if (key === 'cloudShadows') return !state.weather || !state.cloud || !state.cloudDensity
  if (key === 'cloudDensity' || key === 'cloudScale' || key === 'cloudTint')
    return !state.weather || !state.cloud
  if (key === 'rotateSpeed') return !state.enableRotate
  if (key === 'zoomSpeed' || key === 'zoomToCursor') return !state.enableZoom
  if (key === 'panSpeed') return !state.enablePan
  return false
}
export function mountPanel(bridge: Bridge) {
  const { state, view } = bridge
  const host = document.createElement('div')
  host.id = 'airframe-tuner'
  host.innerHTML = `
    <button class="launch" title="Toggle live tuning (D)" aria-controls="tuning-panel">Tune <kbd>D</kbd></button>
    <aside id="tuning-panel" aria-label="Live tuning" hidden>
      <div class="heading">
        <b>Live tuning</b><span>${import.meta.env.DEV ? 'DEV' : 'DEBUG'}</span>
        <button class="reset" aria-label="Reset tuning">Reset</button>
        <button class="close" title="Collapse (D)" aria-label="Collapse live tuning">−</button>
      </div>
      <div class="compare">
        <div class="switches">
          <button data-mode="before">Before</button><button data-mode="split">Split</button><button data-mode="after">After</button>
          <button class="take" title="Use the current settings as the reference">Set before</button>
        </div>
        <input type="range" min="0" max="100" value="50" aria-label="Comparison split" hidden>
      </div>
      <div class="modules"></div>
      <div class="actions-row">
        <button class="import">Import JSON</button><input type="file" accept=".json,application/json" hidden>
        <button class="export">Export JSON</button>
      </div>
${
  import.meta.env.DEV
    ? `<div class="locks">
        <button class="save">Lock to project</button>
        <button class="factory" title="Try factory settings without changing the saved project defaults">Factory defaults</button>
        <button class="unlock">Unlock</button>
      </div>`
    : ''
}
      <div class="status" role="status"></div>
    </aside>`
  document.querySelector('main')!.append(host)
  const find = <T extends HTMLElement = HTMLButtonElement>(selector: string) =>
    host.querySelector<T>(selector)!
  const panel = find<HTMLElement>('aside'),
    launch = find('.launch'),
    status = find<HTMLElement>('.status')
  const reset = find('.reset')
  const resetIcon = createElement(RotateCcw)
  resetIcon.setAttribute('aria-hidden', 'true')
  reset.prepend(resetIcon)
  const compare = comparison(view, find('.compare'), state, bridge.setBefore)
  const fields: (() => void)[] = []
  let aircraft = bridge.current()
  let saving = false
  // This is a viewing aid, never part of a preset, project lock or photograph.
  const inspect = document.createElement('input')
  inspect.type = 'checkbox'
  inspect.name = 'shadowsOnly'
  function shadowView(enabled: boolean) {
    inspect.checked = enabled
    bridge.setShadowView(enabled)
  }
  inspect.onchange = () => {
    shadowView(inspect.checked)
    sync()
  }
  function report(message: string, error = false) {
    status.textContent = message
    status.classList.toggle('error', error)
  }
  function sync(reason?: 'scene') {
    if (reason === 'scene' || aircraft !== bridge.current()) {
      aircraft = bridge.current()
      compare.reset(!panel.hidden)
    }
    if (panel.hidden) return
    const locked = bridge.locked()
    const changed = (Object.keys(state) as Key[]).some((k) => state[k] !== aircraft.defaults[k])
    reset.disabled = saving || (!changed && !inspect.checked && !reference.checked)
    reset.title = locked ? 'Reset tuning to saved project defaults' : 'Reset tuning to factory defaults'
    if (import.meta.env.DEV) {
      find('.unlock').hidden = find('.factory').hidden = !locked
      find('.save').textContent = locked ? 'Update lock' : 'Lock to project'
      find('.save').disabled = saving || (!!locked && !changed)
      find('.unlock').disabled = saving
    }
    report(
      aircraft.name +
        ' · ' +
        (changed ? 'Unsaved changes' : locked ? 'Project defaults' : 'Factory defaults'),
    )
    for (const field of fields) field()
  }
  function apply(settings: Settings, drag = false) {
    compare.editing()
    bridge.apply(settings, drag)
  }
  for (const [name, entries] of groups) {
    const module = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = name
    const keys = Object.keys(entries) as Key[]
    const resetGroup = document.createElement('button')
    resetGroup.className = 'reset-group'
    resetGroup.title = 'Reset ' + name
    resetGroup.setAttribute('aria-label', resetGroup.title)
    resetGroup.append(resetIcon.cloneNode(true))
    const isShadows = name === 'Shadows'
    resetGroup.onclick = () => {
      if (isShadows) shadowView(false)
      const next = { ...state }
      keys.forEach(<K extends Key>(key: K) => {
        next[key] = aircraft.defaults[key]
      })
      apply(next)
    }
    fields.push(() => {
      resetGroup.hidden =
        !(isShadows && inspect.checked) && !keys.some((key) => state[key] !== aircraft.defaults[key])
      resetGroup.disabled = saving
    })
    module.append(summary, resetGroup)
    module.open = name === 'Atmosphere'
    module.ontoggle = () => {
      if (module.open && !panel.hidden) module.scrollIntoView({ block: 'nearest' })
    }
    find('.modules').append(module)
    if (isShadows) {
      const row = document.createElement('label')
      row.className = 'shadow-view'
      row.append('Shadows only', inspect)
      row.title =
        'Inspect cast shadows, cloud cover and occlusion without paint or film. White areas are fully lit.'
      module.append(row)
    }
    for (const key of keys) {
      const row = document.createElement('label')
      const input = control(key, state[key])
      input.name = key
      if (key === 'contactShading')
        row.title = 'Fine shadows between nearby surfaces in the current view. Separate from baked occlusion.'
      if (key === 'weatherCoupling') row.title = 'Soften and lighten cast shadows as cloud cover increases.'
      if (key === 'cloudShadows')
        row.title = 'Shade direct sunlight through the high cloud layer. Requires clouds and nonzero density.'
      if (key === 'shadowTint') row.title = 'Turn off Shadows only to see the tint in shaded areas.'
      if (key === 'shadowBias')
        row.title = 'Reduce surface speckling with a small negative offset. Large offsets can detach shadows.'
      if (key === 'shadowResolution')
        row.title = 'Higher resolutions show smaller details and use more graphics memory.'
      if (key === 'panelRelief')
        row.title = 'Oil-canning, dents, fastener dimples and fabric sag. Seams stay visible at zero.'
      if (key === 'wetness') row.title = 'Water on paint and glazing in Overcast and Storm.'
      if (key === 'shimmer') row.title = 'Refraction behind hot exhausts in settled views and photographs.'
      if (key === 'weathering')
        row.title =
          'Scale all weathering effects. At 0% the effects are hidden and their individual levels stay editable.'
      input.setAttribute('aria-label', entries[key]!)
      const value = document.createElement('output')
      row.append(entries[key]!, input)
      if (input.type === 'range') row.append(value)
      module.append(row)
      fields.push(() => {
        row.hidden =
          (key === 'dive' && !aircraft.adjustableDive) ||
          (!aircraft.prop && key === 'rpm') ||
          (key === 'gunResidue' && (aircraft.id === 'f4' || aircraft.id === 'mig21'))
        input.disabled = inactive(key, state) || (key === 'shadowTint' && inspect.checked)
        if (input instanceof HTMLInputElement && input.type === 'checkbox')
          input.checked = Boolean(state[key])
        else input.value = String(state[key])
        if (input.type === 'range') {
          value.textContent = format(key, Number(state[key]))
          input.setAttribute('aria-valuetext', value.textContent)
        }
      })
      input.oninput = () => {
        const next =
          input instanceof HTMLInputElement && input.type === 'checkbox'
            ? input.checked
            : typeof state[key] === 'number'
              ? Number(input.value)
              : input.value
        // Keep film and orbit adjustments at full resolution. Defer expensive
        // lighting and geometry passes while scrubbing the other groups.
        const drag =
          (input.type === 'range' || input.type === 'color') &&
          ![
            'exposure',
            'aperture',
            'bloom',
            'contactShading',
            'grain',
            'archiveCondition',
            'contrast',
            'saturation',
            'vignette',
            'printTint',
            'rotateSpeed',
            'panSpeed',
            'zoomSpeed',
          ].includes(key)
        apply({ ...state, [key]: next }, drag)
      }
    }
  }
  const diagnostics = document.createElement('details')
  diagnostics.innerHTML =
    '<summary>Calibration</summary><label>Grey & chrome<input type="checkbox" name="referenceBalls"></label>'
  diagnostics.append(bridge.calibration.output)
  find('.modules').append(diagnostics)
  const reference = diagnostics.querySelector('input')!
  function references(enable: boolean) {
    reference.checked = enable
    bridge.calibration.show(enable)
  }
  reference.onchange = () => {
    references(reference.checked)
    compare.show('after')
    sync()
  }
  diagnostics.ontoggle = () => {
    if (diagnostics.open) {
      diagnostics.scrollIntoView({ block: 'nearest' })
      bridge.dimensions()
    }
  }
  function toggle(open: boolean) {
    launch.hidden = open
    launch.setAttribute('aria-expanded', String(open))
    const changed = panel.hidden === open
    panel.hidden = !open
    if (changed) bridge.dimensions()
    if (open) {
      sync()
      compare.ensure()
    } else {
      shadowView(false)
      references(false)
      compare.show('after')
    }
  }
  launch.onclick = () => toggle(true)
  find('.close').onclick = () => toggle(false)
  find('.take').onclick = () => {
    compare.show('after')
    compare.reset(true)
    report('Before settings saved. Edit the live view or choose Split.')
  }
  host.onkeydown = (e) => {
    if (e.key === 'Escape') {
      toggle(false)
      launch.focus()
      e.stopPropagation()
    }
    // Preserve native select type-ahead without firing viewer shortcuts.
    if (
      e.target instanceof HTMLSelectElement &&
      e.key !== 'Tab' &&
      e.key !== 'Backspace' &&
      e.key !== '?' &&
      e.key.toLowerCase() !== 'd'
    )
      e.stopPropagation()
  }
  window.addEventListener('keydown', (e) => {
    if (
      e.key.toLowerCase() !== 'd' ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.repeat ||
      bridge.view.closest('[hidden]') ||
      document.body.classList.contains('hud-hidden') ||
      document.querySelector('dialog[open]')
    )
      return
    e.preventDefault()
    toggle(!!panel.hidden)
  })
  reset.onclick = () => {
    shadowView(false)
    references(false)
    apply(aircraft.defaults)
  }
  const fileInput = find<HTMLInputElement>('input[type=file]')
  find('.import').onclick = () => fileInput.click()
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file) return
    try {
      if (file.size > maxBytes) throw Error('Choose a preset smaller than 16 KB.')
      const data = parsePreset(JSON.parse(await file.text()))
      if (data.aircraft !== aircraft.id)
        throw Error('Switch to ' + data.aircraft + ' before importing this preset.')
      apply(data.settings)
      report('Preset imported · ' + aircraft.name)
    } catch (error) {
      report(error instanceof SyntaxError ? 'Invalid JSON file.' : (error as Error).message, true)
    }
  }
  find('.export').onclick = () => {
    const data = preset(aircraft.id, state)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }),
    )
    link.download = '3Diorama-' + data.aircraft + '.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  if (import.meta.env.DEV) {
    find('.factory').onclick = () => apply(factory[aircraft.id])
    async function save(unlock: boolean) {
      const id = aircraft.id
      saving = true
      sync()
      try {
        const response = await fetch('/__airframe/defaults', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(unlock ? { unlock: id } : preset(id, state)),
        })
        if (!response.ok) throw Error(await response.text())
        bridge.loadDefaults(await response.json())
        saving = false
        sync()
        if (unlock && aircraft.id === id) apply(factory[id])
      } catch (error) {
        saving = false
        sync()
        report((error as Error).message, true)
      }
    }
    find('.save').onclick = () => save(false)
    find('.unlock').onclick = () => save(true)
  }
  toggle(openTuning)
  return sync
}
