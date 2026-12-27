import { modelsInCollection, mountCollection } from './collection'
import {
  createIcons,
  Droplets,
  Wind,
  Layers,
  ArrowRight,
  LayoutGrid,
  Search,
  MapPin,
  Shuffle,
  Maximize,
  Minimize,
  Camera,
  ArrowLeft,
  ArrowUpRight,
  SlidersHorizontal,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sun,
  Fan,
  Film,
  CloudSun,
  Cloud,
  CloudLightning,
  Clock3,
  Cloudy,
  Eye,
  Image,
  Plane,
  Keyboard,
  Mouse,
  Scan,
  Grid3x3,
  Download,
  Info,
  X,
  Focus,
  View,
  Aperture,
  SunMedium,
  Compass,
  Crosshair,
  Dices,
  PanelRight,
  Rotate3d,
  Sparkles,
} from 'lucide'
import { makeScene } from './scene'
import { loadouts } from './loadouts'
import { aircraftInfo } from './aircraftInfo'
import { panelEdits } from './panelEdits'
import { dayPhase, sunHeight, timeAtElevation } from './sunPath'
import { adjacentPreset, cycleChoice, scenes, randomScene, sceneKeys } from './variations'
import { archiveLabel, films, filmStyles, type FilmStyle } from './film'
import projectDefaults from './project-defaults.json'
import { factory, type ProjectDefaults } from './settings'
import { collections, models, type Settings, type Model } from './models'

const el = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
const icons = {
  Droplets,
  Wind,
  Layers,
  ArrowRight,
  LayoutGrid,
  Search,
  MapPin,
  Shuffle,
  Maximize,
  Minimize,
  Camera,
  ArrowLeft,
  SlidersHorizontal,
  ArrowUpRight,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sun,
  Fan,
  Film,
  CloudSun,
  Cloud,
  CloudLightning,
  Clock3,
  Cloudy,
  Eye,
  Image,
  Plane,
  Keyboard,
  Mouse,
  Scan,
  Grid3x3,
  Download,
  Info,
  X,
  Focus,
  View,
  Aperture,
  SunMedium,
  Compass,
  Crosshair,
  Dices,
  PanelRight,
  Rotate3d,
  Sparkles,
}
function selectedModel() {
  return models.find((m) => m.id === location.hash.slice(1))
}
// The Vite plugin validates the JSON before serving or bundling it.
// TypeScript infers a plain string for the film choice in imported JSON.
let locks = projectDefaults as ProjectDefaults
function loadDefaults(config: ProjectDefaults) {
  locks = config
  // Older locks can predate the shadow and weathering controls.
  for (const item of models) item.defaults = { ...factory[item.id], ...config[item.id] }
}
loadDefaults(locks)
let syncPanel: ((reason?: 'scene') => void) | undefined
if (import.meta.hot) {
  // Locking updates future defaults without replacing the live scene.
  import.meta.hot.accept('./project-defaults.json', (module) => {
    if (module) loadDefaults(module.default)
    syncPanel?.()
  })
}
const stage = el('viewer')
const collection = el('collection')
const catalogue = mountCollection(models, collections)
let model = selectedModel() ?? models[0]
const saved = new Map<string, Settings>()
const state: Settings = { ...model.defaults }
let hudHidden = false
// Phones held upright get a bottom sheet. Short landscape windows and narrow
// ones start with the controls closed.
const compact = matchMedia('(max-width: 760px), (max-height: 575px)')
const upright = matchMedia('(max-width: 760px) and (orientation: portrait)')
type Sheet = 'half' | 'full'
let isPhoto = false,
  ratio = 16 / 9,
  hidden = compact.matches,
  sheet: Sheet = 'half',
  wasPhoto = false
let viewer: Awaited<ReturnType<typeof makeScene>> | undefined
const body = document.body,
  canvas = document.querySelector('canvas')!,
  dialog = el<HTMLDialogElement>('infoDialog')
const updateInfo = aircraftInfo(dialog)
function identify() {
  const name = model.maker + ' ' + model.name
  if (!stage.hidden) document.title = '3Diorama — ' + name
  canvas.setAttribute(
    'aria-label',
    name +
      ' over ' +
      model.setting +
      '. Drag to orbit, scroll or use plus and minus to zoom, right drag to pan. Left and right arrows change presets. Add Shift to switch aircraft. Tab toggles the HUD.',
  )
  scenePreset.replaceChildren(new Option('Original scene', 'original'))
  scenes[model.id].forEach((shot, index) => scenePreset.add(new Option(shot.name, String(index))))
  scenePreset.add(new Option('Random scene', 'shuffle'))
  for (const key of ['custom', 'random']) {
    const option = new Option(key === 'custom' ? 'Custom scene' : 'Random scene', key)
    option.disabled = option.hidden = true
    scenePreset.add(option)
  }
  activeScene = undefined
  for (const badge of document.querySelectorAll('.badge')) badge.className = 'badge ' + model.badge
  const labels = {
    maker: model.maker,
    name: model.name,
    service: model.service,
    setting: model.setting,
    era: model.era,
  }
  for (const [id, value] of Object.entries(labels)) el(id).textContent = value
  const choices = loadouts[model.id] ?? []
  el('loadoutRow').hidden = !choices.length
  loadout.replaceChildren(...choices.map((fit) => new Option(fit.label, fit.id)))
  selectLoadout(savedLoadouts.get(model.id) ?? 0)
  const siblings = modelsInCollection(models, model.collection)
  el('switchName').textContent = model.name
  el('switchCount').textContent = siblings.indexOf(model) + 1 + ' / ' + siblings.length
  el('modelSwitch').hidden = siblings.length <= 1
  const rear = el<HTMLButtonElement>('rearInstruments')
  rear.hidden = rear.disabled = !model.views.rearInstruments
  parts.get('dive')!.node.hidden = !model.adjustableDive
}
function changeModel(next: Model) {
  if (!viewer || model === next) return
  saved.set(model.id, { ...state })
  const previous = { ...state }
  Object.assign(state, saved.get(next.id) ?? next.defaults, filmOverrides)
  try {
    viewer.select(next)
  } catch (error) {
    Object.assign(state, previous)
    console.error(error)
    message('Could not load this aircraft.')
    return
  }
  model = next
  clearFocus()
  preset.value = 'formation'
  identify()
  update(false, 'scene')
  layout()
}
const loading = el('loading')
function isBusy() {
  return !loading.hidden
}
// A second frame lets the browser present the status before synchronous model
// generation or a large WebGL draw occupies the main thread.
function afterPaint() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
}
function busy(text: string) {
  scenePreset.disabled = shuffle.disabled = true
  view.setAttribute('aria-busy', 'true')
  loading.textContent = text
  loading.hidden = false
}
function building(next: Model) {
  busy('Building ' + next.name + '…')
  return afterPaint()
}
function rendering() {
  busy('Rendering ' + model.setting + '…')
  return viewer!.frameReady()
}
function ready() {
  loading.hidden = true
  // Keep the backdrop over an intermediate frame if another choice is queued.
  if (stage.hidden || selectedModel() === model) loading.removeAttribute('data-startup')
  view.setAttribute('aria-busy', 'false')
  scenePreset.disabled = shuffle.disabled = false
}
// The URL is the requested aircraft, including back/forward navigation. If it
// changes while a frame is being prepared, finish on the most recent request.
async function loadSelection() {
  if (!viewer || isBusy() || selectedModel() === model) return
  try {
    for (;;) {
      const next = selectedModel()
      if (!next || next === model) break
      await building(next)
      if (next !== selectedModel()) continue
      changeModel(next)
      if (model !== next) {
        history.replaceState(null, '', '#' + model.id)
        break
      }
      await rendering()
    }
  } finally {
    ready()
  }
}
el('prevModel').onclick = () => stepModel(-1)
el('nextModel').onclick = () => stepModel(1)
function stepModel(direction: 1 | -1) {
  const current = selectedModel() ?? model
  location.hash = cycleChoice(modelsInCollection(models, current.collection), current, direction).id
}

// Groups of buttons that behave like a select.
function segmented(id: string) {
  const buttons = Array.from(el(id).querySelectorAll<HTMLButtonElement>('button[data-value]'))
  const group = {
    onchange: undefined as (() => void) | undefined,
    get value() {
      return buttons.find((b) => b.getAttribute('aria-pressed') === 'true')?.dataset.value ?? ''
    },
    set value(next: string) {
      for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.value === next))
    },
    get disabled() {
      return buttons.every((b) => b.disabled)
    },
    set disabled(next: boolean) {
      for (const b of buttons) b.disabled = next
    },
  }
  for (const b of buttons)
    b.onclick = () => {
      if (group.value === b.dataset.value) return
      group.value = b.dataset.value!
      group.onchange?.()
    }
  return group
}
const quality = segmented('quality')
const defaultQuality = quality.value
const renderMode = segmented('renderMode')
const tone = segmented('tone')
let photoJob: AbortController | undefined
tone.onchange = () => {
  viewer?.setAgX(tone.value === 'AgX')
  syncDock()
}
renderMode.onchange = () => {
  if (renderMode.value === 'path') quality.value = '1920'
  syncDock()
}
quality.onchange = syncDock

// Film stock and condition follow the user between aircraft.
const filmOverrides: Partial<Pick<Settings, 'film' | 'archiveCondition'>> = {}
const filmGrid = el('films')
for (const style of filmStyles) {
  const card = document.createElement('button')
  card.dataset.film = style
  card.title = films[style].label
  card.innerHTML =
    '<span class="th"></span><span class="cap"><b>' +
    films[style].short +
    '</b><small>' +
    films[style].note +
    '</small></span>' +
    (style === 'mono' ? '<kbd>F</kbd>' : style === 'colour' ? '<kbd>C</kbd>' : '')
  card.onclick = () => selectFilm(style)
  filmGrid.append(card)
}
function syncFilm() {
  for (const card of filmGrid.querySelectorAll('button'))
    card.setAttribute('aria-pressed', String((card as HTMLElement).dataset.film === state.film))
  body.classList.toggle('film-mono', films[state.film].mono)
}
function selectFilm(style: FilmStyle) {
  filmOverrides.film = state.film = style
  syncFilm()
  viewer?.invalidate()
  syncDock()
  syncPanel?.()
}
const loadout = el<HTMLSelectElement>('loadout')
const savedLoadouts = new Map<Model['id'], number>()
function selectLoadout(index: number) {
  const fit = loadouts[model.id]?.[index]
  if (fit) {
    viewer?.setLoadout(index)
    loadout.selectedIndex = index
    savedLoadouts.set(model.id, index)
  }
  updateInfo(model, fit?.label)
}
loadout.onchange = () => {
  clearFocus()
  selectLoadout(loadout.selectedIndex)
  syncDock()
}
const guides = el<HTMLInputElement>('guides')
const weatherButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('#weather button'))
type Key =
  | 'shimmer'
  | 'wetness'
  | 'panelRelief'
  | 'time'
  | 'azimuth'
  | 'cloud'
  | 'visibility'
  | 'bank'
  | 'dive'
  | 'lens'
  | 'exposure'
  | 'aperture'
  | 'archiveCondition'
// Film and archive condition are compared with the model defaults instead.
type EditKey = Exclude<Key, 'archiveCondition'> | 'weather' | 'blur' | 'shutter'
const edits = panelEdits<EditKey>(state)
const skyKeys: EditKey[] = ['weather', 'time', 'azimuth', 'cloud', 'visibility']
const aircraftKeys: EditKey[] = ['bank', 'dive', 'panelRelief', 'shimmer', 'wetness', 'blur', 'shutter']
const cameraKeys: EditKey[] = ['lens', 'exposure', 'aperture']
const sliders = new Map<Key, () => void>()
const parts = new Map<Key, { node: HTMLElement; input: HTMLInputElement; val?: HTMLButtonElement }>()
function pad(n: number) {
  return String(n).padStart(2, '0')
}
function clock(v: number) {
  const minutes = Math.round(v * 60)
  return pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60)
}
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
function baseline(id: Key) {
  return id === 'archiveCondition' ? model.defaults.archiveCondition : edits.original(id)
}
function isEdited(id: Key) {
  return id === 'archiveCondition'
    ? state.archiveCondition !== model.defaults.archiveCondition
    : edits.edited(id)
}
function changed(id: Key) {
  sliders.get(id)?.()
  syncScene()
  if (id === 'archiveCondition') viewer?.invalidate()
  else viewer?.update(id !== 'aperture' && id !== 'exposure')
  syncDock()
  syncPanel?.()
}
function setValue(id: Key, value: number) {
  if (id === 'archiveCondition') {
    state.archiveCondition = value
    filmOverrides.archiveCondition = value
  } else edits.set(id, value)
  changed(id)
}
function resetValue(id: Key) {
  if (id === 'archiveCondition') {
    delete filmOverrides.archiveCondition
    state.archiveCondition = model.defaults.archiveCondition
  } else edits.reset([id])
  changed(id)
}
// Accepts what the readout shows, such as "−12°", "+0.3 EV" or "ƒ/2.8".
function parseValue(text: string, percent: boolean) {
  const cleaned = text
    .replace(/[−–]/g, '-')
    .replace(',', '.')
    .replace(/[^0-9.+-]/g, '')
  if (!/\d/.test(cleaned)) return undefined
  const n = Number(cleaned)
  return Number.isFinite(n) ? (percent ? n / 100 : n) : undefined
}
function slider(
  id: Key,
  label: string,
  icon: string,
  min: number,
  max: number,
  step: number,
  unit: (v: number) => string,
  slot: string,
  percent = false,
) {
  const archive = id === 'archiveCondition'
  const node = document.createElement('div')
  node.className = archive ? 'ctl stopped' : 'ctl'
  node.dataset.key = id
  node.innerHTML =
    (archive
      ? ''
      : '<div class="ctl-h"><i data-lucide="' +
        icon +
        '"></i><label for="' +
        id +
        '">' +
        label +
        '</label><i class="mod" hidden></i><span class="grow"></span><button class="rs" hidden aria-label="Reset ' +
        label.toLowerCase() +
        '" title="Reset"><i data-lucide="rotate-ccw"></i></button><button class="val" title="Type a value"></button></div>') +
    '<div class="range"><input type="range"><i class="tick"></i></div>'
  const input = node.querySelector('input')!
  Object.assign(input, { id, min, max, step })
  input.setAttribute('aria-label', label)
  const range = node.querySelector<HTMLElement>('.range')!
  const mod = node.querySelector<HTMLElement>('.mod')
  const reset = node.querySelector<HTMLButtonElement>('.rs')
  let val = node.querySelector<HTMLButtonElement>('.val') ?? undefined
  const stops: HTMLButtonElement[] = []
  if (archive) {
    const row = document.createElement('div')
    row.className = 'stops'
    for (const [name, at] of [
      ['Pristine', 0],
      ['Preserved', 0.33],
      ['Aged', 0.67],
      ['Deteriorated', 1],
    ] as const) {
      const stop = document.createElement('button')
      stop.textContent = name
      stop.style.setProperty('--at', String(at))
      stop.dataset.at = String(at)
      stop.onclick = () => setValue(id, at)
      stops.push(stop)
      row.append(stop)
    }
    node.append(row)
  }
  function sync() {
    const value = state[id]
    const text = unit(value)
    input.value = String(value)
    input.setAttribute('aria-valuetext', text)
    range.style.setProperty('--frac', String((value - min) / (max - min)))
    range.style.setProperty('--def', String(clamp((baseline(id) - min) / (max - min), 0, 1)))
    if (archive) {
      el('archiveValue').textContent = text
      const near = stops.reduce((a, b) =>
        Math.abs(Number(b.dataset.at) - value) < Math.abs(Number(a.dataset.at) - value) ? b : a,
      )
      for (const stop of stops) stop.setAttribute('aria-pressed', String(stop === near))
    } else if (val) val.textContent = text
    const edited = isEdited(id)
    if (mod) mod.hidden = !edited
    if (reset) reset.hidden = !edited
  }
  input.oninput = () => setValue(id, input.valueAsNumber)
  input.ondblclick = () => resetValue(id)
  if (reset) reset.onclick = () => resetValue(id)
  if (val) {
    const label = val
    label.onclick = () => {
      const box = document.createElement('input')
      box.type = 'text'
      box.className = 'val'
      box.inputMode = 'decimal'
      box.value = unit(state[id])
      box.setAttribute('aria-label', 'Type a value for ' + node.querySelector('label')!.textContent)
      label.replaceWith(box)
      box.focus()
      box.select()
      let done = false
      const finish = (commit: boolean, refocus: boolean) => {
        if (done) return
        done = true
        const parsed = parseValue(box.value, percent)
        box.replaceWith(label)
        if (commit && parsed !== undefined) {
          const snapped = Math.round(clamp(parsed, min, max) / step) * step
          setValue(id, Number(snapped.toFixed(4)))
        } else sync()
        if (refocus) label.focus()
      }
      box.onkeydown = (e) => {
        // The global shortcuts must not see typing. Tab keeps its native behaviour.
        e.stopPropagation()
        if (e.key === 'Enter') {
          e.preventDefault()
          finish(true, true)
        } else if (e.key === 'Escape') {
          e.preventDefault()
          finish(false, true)
        }
      }
      box.onblur = () => finish(true, false)
    }
  }
  el(slot).append(node)
  sliders.set(id, sync)
  parts.set(id, { node, input, val })
}
const percent = (v: number) => Math.round(100 * v) + '%'
const signed = (v: number, digits = 0) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(digits)
slider('azimuth', 'Sun rotation', 'compass', -180, 180, 1, (v) => signed(v) + '°', 'slot-light')
slider('cloud', 'Cloud level', 'cloudy', 0, 100, 1, (v) => v + '%', 'slot-atmosphere')
slider('visibility', 'Visibility', 'eye', 1, 50, 1, (v) => v + ' km', 'slot-atmosphere')
slider('bank', 'Bank angle', 'plane', -60, 60, 1, (v) => signed(v) + '°', 'slot-pose')
slider('dive', 'Dive angle', 'plane', 0, 80, 1, (v) => v + '°', 'slot-pose')
slider('panelRelief', 'Panel relief', 'layers', 0, 2, 0.05, percent, 'slot-surface', true)
slider('shimmer', 'Exhaust shimmer', 'wind', 0, 2, 0.05, percent, 'slot-surface', true)
slider('wetness', 'Surface water', 'droplets', 0, 2, 0.05, percent, 'slot-surface', true)
slider('lens', 'Focal length', 'focus', 24, 120, 1, (v) => v + ' mm', 'slot-lens')
slider('exposure', 'Exposure', 'sun-medium', -2, 2, 0.1, (v) => signed(v, 1) + ' EV', 'slot-lens')
slider('aperture', 'Aperture', 'aperture', 1.4, 16, 0.1, (v) => 'ƒ/' + v.toFixed(1), 'slot-lens')
slider('archiveCondition', 'Archive condition', 'film', 0, 1, 0.01, archiveLabel, 'slot-archive')

// Time of day is dragged along the sun's path across the sky.
const sunArc = el('sunArc')
const [timeMin, timeMax] = [4.5, 21]
const sunX = (t: number) => ((t - timeMin) / (timeMax - timeMin)) * 100
const sunY = (t: number) => 100 - sunHeight(t) * 88
{
  const points = Array.from({ length: 97 }, (_, i) => timeMin + ((timeMax - timeMin) * i) / 96)
  const line = (clip: boolean) =>
    points
      .map(
        (t, i) =>
          (i ? 'L' : 'M') + sunX(t).toFixed(2) + ',' + (clip ? Math.min(100, sunY(t)) : sunY(t)).toFixed(2),
      )
      .join('')
  el('sunCurve').setAttribute('d', line(false))
  el('sunFill').setAttribute('d', line(true) + 'L100,100L0,100Z')
}
const timeChips = el('timeChips')
const snapTime = (t: number) => clamp(Math.round(t * 12) / 12, timeMin, timeMax)
const chipTimes: [string, number][] = [
  ['Dawn', snapTime(timeAtElevation(3, -1))],
  ['Noon', snapTime(12.79)],
  ['Golden hour', snapTime(timeAtElevation(8, 1))],
  ['Dusk', snapTime(timeAtElevation(-2, 1))],
]
for (const [name, at] of chipTimes) {
  const chip = document.createElement('button')
  chip.textContent = name
  chip.title = clock(at)
  chip.dataset.time = String(at)
  chip.onclick = () => setTime(at)
  timeChips.append(chip)
}
function setTime(t: number) {
  edits.set('time', snapTime(t))
  changed('time')
}
sliders.set('time', () => {
  const t = state.time
  el('sunDot').style.setProperty('--x', sunX(t) + '%')
  el('sunDot').style.setProperty('--y', (sunY(t) / 128) * 100 + '%')
  el('sunTime').textContent = clock(t)
  el('sunPhase').textContent = dayPhase(t)
  sunArc.setAttribute('aria-valuenow', String(t))
  sunArc.setAttribute('aria-valuetext', clock(t) + ', ' + dayPhase(t))
  el('timeReset').hidden = !edits.edited('time')
  for (const chip of timeChips.querySelectorAll('button'))
    chip.setAttribute(
      'aria-pressed',
      String(Math.abs(Number((chip as HTMLElement).dataset.time) - t) < 1 / 24),
    )
})
function dragTime(e: PointerEvent) {
  const box = sunArc.getBoundingClientRect()
  setTime(timeMin + clamp((e.clientX - box.left) / box.width, 0, 1) * (timeMax - timeMin))
}
sunArc.onpointerdown = (e) => {
  if (!e.isPrimary || (e.target as HTMLElement).closest('#timeReset')) return
  sunArc.setPointerCapture(e.pointerId)
  sunArc.focus({ preventScroll: true })
  dragTime(e)
}
sunArc.onpointermove = (e) => {
  if (sunArc.hasPointerCapture(e.pointerId)) dragTime(e)
}
sunArc.onkeydown = (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const steps: Record<string, number> = {
    ArrowLeft: -1 / 12,
    ArrowDown: -1 / 12,
    ArrowRight: 1 / 12,
    ArrowUp: 1 / 12,
    PageDown: -1,
    PageUp: 1,
  }
  const next = e.key === 'Home' ? timeMin : e.key === 'End' ? timeMax : state.time + steps[e.key]
  if (Number.isNaN(next)) return
  e.preventDefault()
  e.stopPropagation()
  setTime(next)
}
el('timeReset').onclick = () => resetValue('time')

const shutter = el<HTMLSelectElement>('shutter')
shutter.onchange = () => {
  edits.set('shutter', Number(shutter.value))
  update()
}
createIcons({ icons })

// The view choices are buttons, but the rest of the code treats them as one value.
const viewButtons = Array.from(el('views').querySelectorAll<HTMLButtonElement>('button[data-view]'))
let viewChoice = 'formation'
const preset = {
  onchange: undefined as (() => void) | undefined,
  get value() {
    return viewChoice
  },
  set value(next: string) {
    viewChoice = next
    for (const b of viewButtons) b.setAttribute('aria-pressed', String(b.dataset.view === next))
    el('viewState').textContent = next === 'custom' ? 'Free orbit' : next === 'random' ? 'Random' : ''
  },
}
preset.value = 'formation'
for (const b of viewButtons)
  b.onclick = () => {
    preset.value = b.dataset.view!
    preset.onchange?.()
  }
el('randomView').onclick = () => applyScene('shuffle')
const scenePreset = el<HTMLSelectElement>('scenePreset')
const shuffle = el<HTMLButtonElement>('randomScene')
let activeScene: { key: string; camera: string; values: Settings } | undefined
function syncScene() {
  const matches = (values: Settings) => sceneKeys.every((key) => values[key] === state[key])
  const key =
    activeScene && activeScene.camera === preset.value && matches(activeScene.values)
      ? activeScene.key
      : preset.value === 'formation' && matches(model.defaults)
        ? 'original'
        : 'custom'
  if (scenePreset.value !== key) scenePreset.value = key
  const text = scenePreset.selectedOptions[0].text
  const title = 'Scene presets · ' + text + ' (← / →)'
  if (scenePreset.title !== title) scenePreset.title = title
  el('sceneLabel').textContent = text
}
// Keep only the last requested stop if several keys arrive during a render.
let sceneTarget: string | undefined
async function applyScene(key: string) {
  if (!viewer || isBusy()) return
  sceneTarget = key
  const random = key === 'shuffle' ? randomScene(model.id) : undefined
  const shot = key === 'original' ? undefined : (random ?? scenes[model.id][Number(key)])
  busy('Rendering ' + model.setting + '…')
  try {
    // Let the status paint before the next lighting pass.
    await new Promise(requestAnimationFrame)
    clearFocus()
    if (shot) {
      Object.assign(state, shot.conditions, { blur: true })
      viewer.preset(shot.view, random?.offset)
      preset.value = random ? 'random' : shot.view
    } else {
      sceneKeys.forEach(<K extends (typeof sceneKeys)[number]>(name: K) => {
        state[name] = model.defaults[name]
      })
      viewer.reset()
      preset.value = 'formation'
    }
    activeScene = shot
      ? { key: random ? 'random' : key, camera: preset.value, values: { ...state } }
      : undefined
    update(false, 'scene')
    await viewer.frameReady()
  } finally {
    const next = sceneTarget
    sceneTarget = undefined
    ready()
    if (selectedModel() !== model) void loadSelection()
    else if (next !== key) void applyScene(next)
  }
}
scenePreset.onchange = () => applyScene(scenePreset.value)
shuffle.onclick = () => applyScene('shuffle')
const focusMode = el<HTMLButtonElement>('focusMode')
const focusHint = el('focusHint')
const marker = el('marker')
let markTimer = 0
let focusSet = false
function clearFocus() {
  viewer?.clearFocus()
  focusSet = false
  focusMode.disabled = true
  focusHint.textContent = 'Tap the aircraft'
  marker.hidden = true
  syncDock()
}
preset.onchange = () => {
  clearFocus()
  viewer?.preset(preset.value)
  update()
}
let down: { x: number; y: number } | undefined
canvas.addEventListener('pointerdown', (e) => {
  down = isPhoto && e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : undefined
})
canvas.addEventListener('pointermove', (e) => {
  if (down && Math.hypot(down.x - e.clientX, down.y - e.clientY) > 5) down = undefined
})
canvas.addEventListener('pointerup', (e) => {
  if (!down || !isPhoto || !viewer) return
  down = undefined
  const box = canvas.getBoundingClientRect()
  const x = (e.clientX - box.left) / box.width,
    y = (e.clientY - box.top) / box.height
  if (!viewer.focus(2 * x - 1, 1 - 2 * y)) return
  marker.style.left = x * 100 + '%'
  marker.style.top = y * 100 + '%'
  marker.hidden = false
  window.clearTimeout(markTimer)
  markTimer = window.setTimeout(() => (marker.hidden = true), 950)
  focusSet = true
  focusMode.disabled = false
  focusHint.textContent = 'Locked on subject'
  syncDock()
})
focusMode.onclick = clearFocus
const blurInput = el<HTMLInputElement>('blur')
blurInput.onchange = () => {
  edits.set('blur', blurInput.checked)
  update()
}
function update(drag = false, reason?: 'scene' | 'keepView') {
  if (reason === 'scene') edits.clear()
  syncFilm()
  syncScene()
  blurInput.checked = state.blur
  shutter.value = String(state.shutter)
  shutter.disabled = !state.blur
  const dry = state.weather < 2
  const wet = parts.get('wetness')!
  wet.node.classList.toggle('disabled', dry)
  wet.input.disabled = wet.val!.disabled = dry
  el('wetHint').hidden = !dry
  sliders.forEach((sync) => sync())
  weatherButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.weather)))
  syncDock()
  viewer?.update(drag, reason !== 'keepView')
  syncPanel?.(reason === 'scene' ? reason : undefined)
}
weatherButtons.forEach(
  (b, i) =>
    (b.onclick = () => {
      edits.set('weather', i)
      update()
    }),
)

const view = el('view')
const readout = el('readout')
readout.innerHTML = '<span></span><span></span>'
const tabNames = ['sky', 'aircraft', 'look', 'photo'] as const
type DockTab = (typeof tabNames)[number]
type Tab = DockTab | 'tune'
const tabs = Array.from(el('tabs').querySelectorAll<HTMLButtonElement>('[role=tab]'))
// Each tab shows a gold dot while something in it differs from the starting point.
function syncDock() {
  const dirty: Record<DockTab, boolean> = {
    sky: edits.anyEdited(skyKeys),
    aircraft: edits.anyEdited(aircraftKeys) || loadout.selectedIndex > 0,
    look:
      state.film !== model.defaults.film ||
      state.archiveCondition !== model.defaults.archiveCondition ||
      tone.value !== 'ACES',
    photo:
      edits.anyEdited(cameraKeys) ||
      focusSet ||
      quality.value !== defaultQuality ||
      renderMode.value !== 'standard',
  }
  for (const name of tabNames) {
    tabs.find((t) => t.dataset.tab === name)!.querySelector<HTMLElement>('.tag')!.hidden = !dirty[name]
    document.querySelector<HTMLButtonElement>('[data-reset=' + name + ']')!.disabled = !dirty[name]
  }
  syncResolution()
  if (isPhoto) {
    const [left, right] = readout.children
    left.textContent =
      state.lens +
      ' mm  ·  ƒ/' +
      state.aperture.toFixed(1) +
      '  ·  ' +
      signed(state.exposure, 1) +
      ' EV' +
      (state.blur ? '  ·  1/' + state.shutter : '')
    right.textContent = [
      state.film === 'off' ? '' : films[state.film].short,
      state.archiveCondition > 0.02 ? archiveLabel(state.archiveCondition) : '',
    ]
      .filter(Boolean)
      .join('  ·  ')
  }
}
function syncResolution() {
  const edge = Number(quality.value)
  const w = Math.round(edge * Math.min(1, ratio)),
    h = Math.round(edge * Math.min(1, 1 / ratio))
  const path = renderMode.value === 'path'
  el('summary').innerHTML =
    '<b>' + w + ' × ' + h + '</b><i></i><span>PNG  ·  ' + (path ? 'Path traced' : 'Standard') + '</span>'
  const notes: Record<string, string> = {
    '1920': 'Quick drafts and sharing.',
    '2560': 'Sharp on most screens.',
    '3840': 'Best for prints and detail crops.',
  }
  el('sizeHint').textContent = w + ' × ' + h + ' px · PNG · ' + notes[quality.value]
  el('renderHint').textContent = path
    ? 'Slower. Traces light bounces for softer shadows and richer reflections.'
    : 'Fast. Rasterised with baked sky and bounce light.'
}
function dimensions() {
  if (stage.hidden) return
  const w = innerWidth,
    h = innerHeight
  const portrait = upright.matches
  let vw = w,
    vh = h,
    x = 0,
    y = 0,
    right = 0,
    bottom = 0
  if (isPhoto) {
    const area = el('dock').getBoundingClientRect()
    const barBottom = el('topbar').getBoundingClientRect().bottom
    const maxW = hudHidden ? w : portrait ? w - 24 : area.left - 64,
      maxH = hudHidden ? h : portrait ? area.top - barBottom - 24 : h - barBottom - 56
    const left = hudHidden ? 0 : portrait ? 12 : 32,
      top = hudHidden ? 0 : barBottom + (portrait ? 12 : 16)
    vw = Math.min(maxW, maxH * ratio)
    vh = vw / ratio
    x = left + (maxW - vw) / 2
    y = top + (maxH - vh) / 2
    syncResolution()
  } else if (!hudHidden && (portrait || !hidden)) {
    const area = el('dock').getBoundingClientRect()
    if (portrait) bottom = h - area.top
    else right = w - area.left - 6
  }
  // Keep the low hanging subject clear of the caption in landscape.
  if (!hudHidden && !isPhoto && model.adjustableDive && w >= h) {
    bottom = Math.max(bottom, h - el('name').getBoundingClientRect().top - h * 0.045)
  }
  Object.assign(view.style, { width: vw + 'px', height: vh + 'px', left: x + 'px', top: y + 'px' })
  viewer?.resize(vw, vh, right, bottom)
}
const hints = el<HTMLDialogElement>('hints')
function toggleHints() {
  if (hints.open) hints.close()
  else {
    hints.showModal()
    hints.scrollTop = 0
  }
}
el('help').onclick = toggleHints
el('closeHints').onclick = () => hints.close()

const dock = el('dock')
let tab: Tab = 'sky'
function selectTab(name: Tab, focus = false) {
  tab = name
  for (const t of tabs) {
    const on = t.dataset.tab === name
    t.setAttribute('aria-selected', String(on))
    t.tabIndex = on ? 0 : -1
    if (on && focus) t.focus()
  }
  for (const pane of dock.querySelectorAll<HTMLElement>('[role=tabpanel]'))
    pane.hidden = pane.id !== 'pane-' + name
  el('panes').scrollTop = 0
  document.dispatchEvent(new CustomEvent('dock-tab', { detail: name }))
}
const photoTab = (name: Tab) => name === 'photo'
// The Photo tab belongs to Photo mode. Choosing it from Diorama enters the mode, and choosing
// Sky, Aircraft or Look from Photo mode returns to the diorama.
function openTab(name: Tab, focus = false) {
  selectTab(name, focus)
  isPhoto = photoTab(name)
  if (hidden && (!isPhoto || upright.matches)) hidden = false
  layout()
}
for (const t of tabs) {
  t.onclick = () => openTab(t.dataset.tab as Tab)
  t.onkeydown = (e) => {
    const index = tabs.indexOf(t)
    const next =
      e.key === 'ArrowRight'
        ? index + 1
        : e.key === 'ArrowLeft'
          ? index - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? tabs.length - 1
              : undefined
    if (next === undefined || e.ctrlKey || e.altKey || e.metaKey) return
    e.preventDefault()
    e.stopPropagation()
    openTab(tabs[(next + tabs.length) % tabs.length].dataset.tab as Tab, true)
  }
}
function toggleDock() {
  hidden = !hidden
  sheet = 'half'
  layout()
}
el('adjust').onclick = toggleDock
el('grab').onclick = () => {
  if (hidden) hidden = false
  else if (sheet === 'half') sheet = 'full'
  else {
    hidden = true
    sheet = 'half'
  }
  layout()
}

function layout() {
  const entering = isPhoto && !wasPhoto,
    leaving = !isPhoto && wasPhoto
  wasPhoto = isPhoto
  if (entering) {
    if (!photoTab(tab)) selectTab('photo')
    if (upright.matches) hidden = false
  } else if (leaving && photoTab(tab)) selectTab('sky')
  body.classList.toggle('hud-hidden', hudHidden)
  body.classList.toggle('collapsed', hidden)
  body.classList.toggle('photo', isPhoto)
  dock.dataset.sheet = hidden ? 'peek' : sheet
  el('grab').setAttribute('aria-expanded', String(!hidden))
  el('grab').setAttribute(
    'aria-label',
    hidden ? 'Open controls' : sheet === 'half' ? 'Expand controls' : 'Close controls',
  )
  el('adjust').setAttribute('aria-expanded', String(!hidden))
  for (const t of tabs) t.classList.toggle('off', !isPhoto && photoTab(t.dataset.tab as Tab))
  el('grid').hidden = !isPhoto || !guides.checked
  syncDock()
  dimensions()
}
// R in Photo mode restores the exposure and export choices, keeping the framing and lens.
function resetPhotoSettings() {
  edits.reset(['exposure', 'aperture'])
  delete filmOverrides.archiveCondition
  state.archiveCondition = model.defaults.archiveCondition
  guides.checked = guides.defaultChecked
  renderMode.value = 'standard'
  tone.value = 'ACES'
  viewer?.setAgX(false)
  quality.value = defaultQuality
  clearFocus()
  update()
}
function resetCamera() {
  clearFocus()
  preset.value = 'formation'
  edits.reset(cameraKeys)
  state.aperture = model.defaults.aperture
  state.lens = model.defaults.lens
  state.exposure = model.defaults.exposure
  update()
  viewer?.reset()
}
const resetters: Record<DockTab, () => void> = {
  sky() {
    edits.reset(skyKeys)
    update(false, 'keepView')
  },
  aircraft() {
    if (loadout.selectedIndex > 0) {
      clearFocus()
      selectLoadout(0)
    }
    edits.reset(aircraftKeys)
    update(false, 'keepView')
  },
  look() {
    delete filmOverrides.film
    delete filmOverrides.archiveCondition
    state.film = model.defaults.film
    state.archiveCondition = model.defaults.archiveCondition
    tone.value = 'ACES'
    viewer?.setAgX(false)
    viewer?.invalidate()
    update()
  },
  photo() {
    edits.reset(cameraKeys)
    clearFocus()
    renderMode.value = 'standard'
    quality.value = defaultQuality
    update()
  },
}
for (const name of tabNames)
  document.querySelector<HTMLButtonElement>('[data-reset=' + name + ']')!.onclick = resetters[name]
el('home').onclick = resetCamera
const ratios = Array.from(el('ratios').querySelectorAll('button'))
ratios.forEach(
  (b) =>
    (b.onclick = () => {
      const [width, height] = b.dataset.ratio!.split(':').map(Number)
      ratio = width / height
      ratios.forEach((option) => option.setAttribute('aria-pressed', String(option === b)))
      dimensions()
    }),
)
guides.onchange = () => {
  el('grid').hidden = !guides.checked
}
let toastTimer = 0
function message(msg: string) {
  el('toast').textContent = msg
  el('toast').hidden = false
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (el('toast').hidden = true), 2900)
}
const full = el('full')
full.hidden = !document.fullscreenEnabled
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    message('Fullscreen is unavailable in this browser.')
  }
}
document.onfullscreenchange = () => {
  const active = !!document.fullscreenElement
  full.title = active ? 'Exit fullscreen' : 'Enter fullscreen'
  full.setAttribute('aria-label', full.title)
  full.innerHTML = active ? '<i data-lucide="minimize"></i>' : '<i data-lucide="maximize"></i>'
  createIcons({ icons })
}
const save = el<HTMLButtonElement>('save')
save.onclick = async () => {
  if (photoJob) {
    photoJob.abort()
    return
  }
  if (!viewer || isBusy() || save.disabled) return
  const pathTraced = renderMode.value === 'path'
  const start = performance.now()
  const controller = (photoJob = new AbortController())
  const label = save.innerHTML
  try {
    quality.disabled = renderMode.disabled = true
    save.setAttribute('aria-busy', 'true')
    save.textContent = pathTraced ? 'Cancel · Preparing rays…' : 'Cancel · Rendering…'
    await afterPaint()
    if (!isPhoto) return
    const filename = model.file + films[state.film].suffix
    const image = await viewer.capture(
      Number(quality.value),
      () => {
        save.textContent = 'Encoding PNG…'
        save.disabled = true
      },
      {
        pathTraced,
        signal: controller.signal,
        onProgress(done, total) {
          const seconds = Math.round((performance.now() - start) / 1000)
          save.textContent = 'Cancel · ' + done + ' / ' + total + ' · ' + seconds + 's'
        },
      },
    )
    controller.signal.throwIfAborted()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(image)
    link.download = filename + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '.png'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    message('Photo ready · PNG')
  } catch (error) {
    if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError'))
      message('Photo cancelled')
    else {
      console.error(error)
      message(
        pathTraced ? 'Path tracing failed. Try Standard.' : 'Could not save this photo. Try a smaller size.',
      )
    }
  } finally {
    photoJob = undefined
    quality.disabled = renderMode.disabled = save.disabled = false
    save.removeAttribute('aria-busy')
    save.innerHTML = label
  }
}
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && photoJob) {
    e.preventDefault()
    photoJob.abort()
    return
  }
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (e.key === '?' && !e.isComposing && !e.defaultPrevented && e.target !== el('modelSearch')) {
    e.preventDefault()
    if (!e.repeat) toggleHints()
    return
  }
  // Allow scrolling and native Escape dismissal without changing the scene underneath.
  if (hints.open) {
    if (stage.hidden || e.key !== 'Tab' || e.shiftKey) return
    hints.close()
  }
  if (stage.hidden) {
    catalogue.keydown(e)
    return
  }
  if ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'Escape' && hudHidden)) {
    e.preventDefault()
    if (e.repeat) return
    if (dialog.open) dialog.close()
    hudHidden = !hudHidden
    el('toast').hidden = true
    marker.hidden = true
    layout()
    canvas.focus({ preventScroll: true })
    return
  }
  if (dialog.open) return
  if (e.key === 'Backspace' || e.key === '+' || e.key === '=' || e.key === '-') {
    if (e.defaultPrevented || e.isComposing) return
    if (
      e.target instanceof HTMLElement &&
      (e.target.isContentEditable ||
        e.target.matches('textarea, input:not([type=range]):not([type=checkbox])'))
    )
      return
    if (e.key === 'Backspace') {
      if (e.shiftKey) return
      e.preventDefault()
      if (!e.repeat) el('collectionLink').click()
      return
    }
    if (!viewer || isBusy()) return
    e.preventDefault()
    viewer.zoom(e.key !== '-')
    return
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (e.defaultPrevented || e.isComposing) return
    // Native controls keep their arrow keys. Tab moves focus to the canvas
    // before entering the unobstructed view.
    if (
      e.target instanceof HTMLElement &&
      e.target !== scenePreset &&
      (e.target.matches('input,select,textarea') ||
        e.target.isContentEditable ||
        e.target.closest('[role=tablist],[role=slider]'))
    )
      return
    e.preventDefault()
    if (e.repeat || !viewer) return
    const direction = e.key === 'ArrowRight' ? 1 : -1
    if (e.shiftKey) stepModel(direction)
    else {
      const next = adjacentPreset(model.id, sceneTarget ?? scenePreset.value, direction)
      if (sceneTarget !== undefined) sceneTarget = next
      else void applyScene(next)
    }
    return
  }
  const key = e.key.toLowerCase()
  if (key >= '1' && key <= '5' && key.length === 1 && !e.shiftKey) {
    if (
      e.target instanceof HTMLElement &&
      e.target.matches('input:not([type=range]):not([type=checkbox]),select,textarea')
    )
      return
    e.preventDefault()
    if (!e.repeat) openTab(Number(key) === 5 ? 'tune' : tabNames[Number(key) - 1])
    return
  }
  if (key === 'f' || key === 'c') {
    // Keep select type-ahead from changing the view to Formation or Cockpit.
    e.preventDefault()
    const style = key === 'f' ? 'mono' : 'colour'
    if (!e.repeat) {
      selectFilm(state.film === style ? 'off' : style)
      message(films[state.film].label)
    }
    return
  }
  if (key === 'p') {
    e.preventDefault()
    if (!e.repeat) {
      isPhoto = !isPhoto
      layout()
    }
    return
  }
  if (e.repeat) return
  if (e.key === 'Escape') {
    if (isPhoto) {
      isPhoto = false
      layout()
    } else if (!hidden) toggleDock()
  }
  if (key === 'r') {
    if (isPhoto) resetPhotoSettings()
    else resetCamera()
  }
  if (key === 'h' && !isPhoto) toggleDock()
})
compact.addEventListener('change', () => {
  hidden = compact.matches
  layout()
})
upright.addEventListener('change', layout)
window.addEventListener('resize', dimensions)

// Keep one viewer for the session, but don't initialise WebGL until a model
// is requested. The same routes work in the offline HTML and on Pages.
let started = false
function navigate() {
  if (hints.open) hints.close()
  const next = selectedModel()
  // The collection hides the viewer without invalidating its WebGL scene.
  // Cancel here as well as on camera edits, including during PNG encoding.
  if (next !== model) photoJob?.abort()
  if (!next) {
    if (dialog.open) dialog.close()
    stage.hidden = true
    collection.hidden = false
    document.title = '3Diorama'
    if (started) catalogue.restore(model.id)
    return
  }
  const entering = stage.hidden
  stage.hidden = false
  collection.hidden = true
  catalogue.select(next.collection)
  if (!started) {
    started = true
    model = next
    Object.assign(state, model.defaults)
    identify()
    update()
    layout()
    startViewer()
  } else {
    if (entering) {
      if (next !== model) loading.dataset.startup = ''
      hudHidden = isPhoto = false
      layout()
      document.title = '3Diorama — ' + model.maker + ' ' + model.name
    }
    void loadSelection()
  }
  if (entering) canvas.focus({ preventScroll: true })
}
window.addEventListener('hashchange', navigate)
navigate()

function startViewer() {
  loading.textContent = 'Loading scenery…'
  makeScene(
    canvas,
    state,
    model,
    () => {
      preset.value = 'custom'
      syncScene()
    },
    {
      scenery(done, total) {
        if (!loading.classList.contains('failed'))
          loading.textContent = 'Loading scenery · ' + done + '/' + total
      },
      refining(done, total) {
        const visible = done < total
        body.dataset.refining = String(visible)
        const label = el('refining')
        label.hidden = !visible
        if (visible) label.textContent = 'Refining · ' + Math.round((100 * done) / total) + '%'
      },
      beforeBuild: () => building(model),
    },
  )
    .then(async (scene) => {
      viewer = scene
      if (loadout.selectedIndex > 0) viewer.setLoadout(loadout.selectedIndex)
      el('renderChoice').hidden = !viewer.canTrace
      layout()
      await rendering()
      ready()
      await loadSelection()
      import('./dev/panel').then(({ mountPanel }) => {
        syncPanel = mountPanel({
          state,
          view,
          dimensions,
          current: () => model,
          locked: () => locks[model.id],
          apply(settings, drag) {
            if (settings.film !== state.film) filmOverrides.film = settings.film
            if (settings.archiveCondition !== state.archiveCondition)
              filmOverrides.archiveCondition = settings.archiveCondition
            edits.forgetChanged(settings)
            Object.assign(state, settings)
            update(drag)
          },
          loadDefaults,
          calibration: scene.calibration,
          setBefore: scene.setBefore,
          setShadowView: scene.setShadowView,
        })
      })
    })
    .catch((error) => {
      console.error(error)
      view.setAttribute('aria-busy', 'false')
      loading.hidden = false
      loading.classList.add('failed')
      loading.textContent =
        'Unable to start 3D view. Open this page in a WebGL 2 browser with graphics acceleration enabled.'
    })
}
