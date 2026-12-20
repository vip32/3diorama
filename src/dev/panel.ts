import './panel.css'
import type { Model } from '../models'
import { factory, type Settings, type ProjectDefaults } from '../settings'
import { maxBytes, options, parsePreset, preset, ranges } from './presets'
import { comparison } from './comparison'

type Key = keyof Settings
type Bridge = {
  state: Settings
  view: HTMLElement
  dimensions(): void
  current(): Model
  locked(): Settings | undefined
  apply(settings: Settings, drag: boolean): void
  loadDefaults(config: ProjectDefaults): void
  snapshot(ctx: CanvasRenderingContext2D): void
}

const groups: [string, Partial<Record<Key, string>>][] = [
  [
    'Atmosphere',
    {
      weather: 'Weather',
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
    'Lighting & shadows',
    {
      sunlight: 'Sunlight',
      sunTint: 'Sun tint',
      fill: 'Fill light',
      fillTint: 'Fill tint',
      rim: 'Rim light',
      reflections: 'Reflections',
      shadows: 'Shadow strength',
      softness: 'Shadow softness',
    },
  ],
  [
    'Aircraft',
    {
      bank: 'Bank angle',
      dive: 'Dive angle',
      canopy: 'Canopy shine',
      blur: 'Propeller blur',
      shutter: 'Shutter',
      rpm: 'Propeller speed',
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
  if (key === 'visibility') return value + ' km'
  if (key === 'lens') return value + ' mm'
  if (key === 'exposure') return value.toFixed(1) + ' EV'
  return value.toFixed(2)
}
function choice(key: Key, value: string | number) {
  if (key === 'film') return { off: 'Original', mono: 'Historical B&W', colour: 'Historical colour' }[value]!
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
  if (key === 'shutter' || key === 'rpm') return !state.blur
  if (key === 'aperture') return !state.depthOfField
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
      <div class="heading"><b>Live tuning</b><span>DEV</span><button class="close" title="Collapse (D)" aria-label="Collapse live tuning">−</button></div>
      <div class="compare">
        <div class="switches">
          <button data-mode="before">Before</button><button data-mode="split">Split</button><button data-mode="after">After</button>
          <button class="take" title="Use the current frame as the reference">Set before</button>
        </div>
        <input type="range" min="0" max="100" value="50" aria-label="Comparison split" hidden>
      </div>
      <div class="modules"></div>
      <div class="actions-row">
        <button class="import">Import JSON</button><input type="file" accept=".json,application/json" hidden>
        <button class="export">Export JSON</button><button class="reset" title="Restore original factory values for this aircraft">Defaults</button>
      </div>
      <div class="locks"><button class="save">Lock to project</button><button class="revert">Revert</button><button class="unlock">Unlock</button></div>
      <div class="status" role="status"></div>
    </aside>`
  document.querySelector('main')!.append(host)
  const find = <T extends HTMLElement = HTMLButtonElement>(selector: string) =>
    host.querySelector<T>(selector)!
  const panel = find<HTMLElement>('aside'),
    launch = find('.launch'),
    status = find<HTMLElement>('.status')
  const compare = comparison(view, find('.compare'), bridge.snapshot)
  const fields: (() => void)[] = []
  let aircraft = bridge.current()
  let saving = false
  function report(message: string, error = false) {
    status.textContent = message
    status.classList.toggle('error', error)
  }
  function sync() {
    if (aircraft !== bridge.current()) {
      aircraft = bridge.current()
      compare.clear()
      if (!panel.hidden) requestAnimationFrame(() => compare.ensure())
    }
    if (panel.hidden) return
    const locked = bridge.locked()
    const changed = (Object.keys(state) as Key[]).some((k) => state[k] !== aircraft.defaults[k])
    find('.unlock').hidden = find('.revert').hidden = !locked
    find('.save').textContent = locked ? 'Update lock' : 'Lock to project'
    find('.save').disabled = saving || (!!locked && !changed)
    find('.unlock').disabled = saving
    find('.revert').disabled = !changed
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
    module.append(summary)
    module.open = name === 'Atmosphere'
    find('.modules').append(module)
    for (const key of Object.keys(entries) as Key[]) {
      const row = document.createElement('label')
      const input = control(key, state[key])
      input.name = key
      input.setAttribute('aria-label', entries[key]!)
      const value = document.createElement('output')
      row.append(entries[key]!, input)
      if (input.type === 'range') row.append(value)
      module.append(row)
      fields.push(() => {
        row.hidden = key === 'dive' && !aircraft.adjustableDive
        input.disabled = inactive(key, state)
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
            'grain',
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
  function toggle(open: boolean) {
    launch.hidden = open
    launch.setAttribute('aria-expanded', String(open))
    const changed = panel.hidden === open
    panel.hidden = !open
    if (changed) bridge.dimensions()
    if (open) {
      sync()
      compare.ensure()
    } else compare.show('after')
  }
  launch.onclick = () => toggle(true)
  find('.close').onclick = () => toggle(false)
  find('.take').onclick = () => {
    compare.capture()
    report('Before frame saved. Edit the live view or choose Split.')
  }
  // The reference is a photograph. A new sensor gate needs a matching frame.
  let gate = ''
  new ResizeObserver(() => {
    if (document.body.classList.contains('hud-hidden')) return
    const size = view.clientWidth + 'x' + view.clientHeight
    if (gate && size !== gate) {
      compare.clear()
      if (!panel.hidden) compare.ensure()
    }
    gate = size
  }).observe(view)
  host.onkeydown = (e) => {
    if (e.key === 'Escape') {
      toggle(false)
      launch.focus()
      e.stopPropagation()
    }
    // Preserve native select type-ahead without firing viewer shortcuts.
    if (e.target instanceof HTMLSelectElement && e.key !== 'Tab' && e.key.toLowerCase() !== 'd')
      e.stopPropagation()
  }
  window.addEventListener('keydown', (e) => {
    if (
      e.key.toLowerCase() !== 'd' ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.repeat ||
      document.body.classList.contains('hud-hidden') ||
      document.querySelector('dialog[open]')
    )
      return
    e.preventDefault()
    toggle(!!panel.hidden)
  })
  find('.reset').onclick = () => apply(factory[aircraft.id])
  find('.revert').onclick = () => apply(aircraft.defaults)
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
    link.download = 'airframe-' + data.aircraft + '.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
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
  toggle(new URLSearchParams(location.search).has('debug'))
  return sync
}
