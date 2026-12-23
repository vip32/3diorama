import { modelsInCollection, mountCollection } from './collection'
import { tuningEnabled } from './tuning'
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
} from 'lucide'
import { makeScene } from './scene'
import { aircraftInfo } from './aircraftInfo'
import { panelEdits } from './panelEdits'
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
const compact = matchMedia('(max-width: 760px), (max-height: 575px)')
let adjusting = false,
  isPhoto = false,
  ratio = 16 / 9,
  hidden = compact.matches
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
  updateInfo(model)
  const rear = el<HTMLOptionElement>('rearInstruments')
  rear.disabled = rear.hidden = !model.views.rearInstruments
  el('dive').parentElement!.hidden = !model.adjustableDive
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
const quality = el<HTMLSelectElement>('quality')
const defaultQuality = quality.value
const renderMode = el<HTMLSelectElement>('renderMode')
const tone = el<HTMLSelectElement>('tone')
let photoJob: AbortController | undefined
tone.onchange = () => viewer?.setAgX(tone.value === 'AgX')
renderMode.onchange = () => {
  if (renderMode.value === 'path') quality.value = '1920'
  syncResolution()
}
const filmControl = el('historical')
const filmMenu = el<HTMLSelectElement>('filmStyle')
for (const style of filmStyles) filmMenu.add(new Option(films[style].label, style))
// Explicit stock and condition choices follow the user independently between aircraft.
const filmOverrides: Partial<Pick<Settings, 'film' | 'archiveCondition'>> = {}
function syncFilm() {
  const style = state.film
  const stock = films[style]
  filmControl.dataset.style = style
  filmControl.classList.toggle('mono', stock.mono)
  filmMenu.value = style
  el('filmLabel').textContent = style === 'off' ? 'Film' : stock.label
  filmMenu.title = stock.label + ' (F for B&W, C for colour) · Archive condition in Photo mode'
}
function selectFilm(style: FilmStyle) {
  filmOverrides.film = state.film = style
  syncFilm()
  viewer?.invalidate()
  syncPanel?.()
}
filmMenu.onchange = () => selectFilm(filmMenu.value as FilmStyle)
const guides = el<HTMLInputElement>('guides')
const weatherButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.weather button'))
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
// The lens and crop belong to the composition, outside both reset groups.
type PhotoKey = 'exposure' | 'aperture' | 'archiveCondition'
type EnvironmentKey = Exclude<Key, PhotoKey | 'lens'> | 'weather' | 'blur' | 'shutter'
const photoEdits = panelEdits<PhotoKey>(state)
const environmentEdits = panelEdits<EnvironmentKey>(state)
const sliders = new Map<Key, () => void>()
function pad(n: number) {
  return String(n).padStart(2, '0')
}
function slider(
  id: Key,
  label: string,
  icon: string,
  min: number,
  max: number,
  step: number,
  unit: (v: number) => string,
) {
  const node = document.createElement('label')
  node.innerHTML = '<span><i data-lucide="' + icon + '"></i>' + label + '<output></output></span>'
  const input = document.createElement('input')
  Object.assign(input, { type: 'range', id, min, max, step })
  input.setAttribute('aria-label', label)
  node.append(input)
  const camera = id === 'lens' || id === 'exposure' || id === 'aperture'
  el(id === 'archiveCondition' ? 'printSliders' : camera ? 'cameraSliders' : 'settings').append(node)
  function sync() {
    input.value = String(state[id])
    input.style.setProperty('--value', ((state[id] - min) / (max - min)) * 100 + '%')
    node.querySelector('output')!.textContent = unit(state[id])
    input.setAttribute('aria-valuetext', unit(state[id]))
  }
  input.oninput = () => {
    if (id === 'archiveCondition') {
      photoEdits.set(id, input.valueAsNumber)
      filmOverrides.archiveCondition = state.archiveCondition
    } else if (id === 'lens') state.lens = input.valueAsNumber
    else if (id === 'exposure' || id === 'aperture') photoEdits.set(id, input.valueAsNumber)
    else environmentEdits.set(id, input.valueAsNumber)
    sync()
    syncScene()
    if (id === 'archiveCondition') viewer?.invalidate()
    else viewer?.update(id !== 'aperture' && id !== 'exposure')
    syncPanel?.()
  }
  sliders.set(id, sync)
}
slider(
  'time',
  'Time of day',
  'clock-3',
  4.5,
  21,
  1 / 12,
  (v) => pad(Math.floor(Math.round(v * 60) / 60)) + ':' + pad(Math.round(v * 60) % 60),
)
slider('azimuth', 'Sun rotation', 'compass', -180, 180, 1, (v) => (v > 0 ? '+' : '') + v + '°')
slider('cloud', 'Cloud level', 'cloudy', 0, 100, 1, (v) => v + '%')
slider('visibility', 'Visibility', 'eye', 1, 50, 1, (v) => v + ' km')
slider('bank', 'Bank angle', 'plane', -60, 60, 1, (v) => v + '°')
slider('dive', 'Dive angle', 'plane', 0, 80, 1, (v) => v + '°')
const percent = (v: number) => Math.round(100 * v) + '%'
slider('panelRelief', 'Panel relief', 'layers', 0, 2, 0.05, percent)
slider('shimmer', 'Exhaust shimmer', 'wind', 0, 2, 0.05, percent)
slider('wetness', 'Surface water', 'droplets', 0, 2, 0.05, percent)
slider('lens', 'Focal length', 'focus', 24, 120, 1, (v) => v + ' mm')
slider('exposure', 'Exposure', 'sun-medium', -2, 2, 0.1, (v) => (v > 0 ? '+' : '') + v.toFixed(1) + ' EV')
slider('aperture', 'Aperture', 'aperture', 1.4, 16, 0.1, (v) => 'ƒ/' + v.toFixed(1))
slider('archiveCondition', 'Archive condition', 'film', 0, 1, 0.01, archiveLabel)
const shutter = el<HTMLSelectElement>('shutter')
shutter.onchange = () => {
  environmentEdits.set('shutter', Number(shutter.value))
  update()
}
createIcons({ icons })
const preset = el<HTMLSelectElement>('preset')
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
  const title = 'Scene presets · ' + scenePreset.selectedOptions[0].text + ' (← / →)'
  if (scenePreset.title !== title) scenePreset.title = title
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
const marker = el('marker')
let markTimer = 0
function clearFocus() {
  viewer?.clearFocus()
  focusMode.disabled = true
  focusMode.textContent = 'Tap aircraft to focus'
  marker.hidden = true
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
  focusMode.disabled = false
  focusMode.textContent = 'Reset focus'
})
focusMode.onclick = clearFocus
const blurInput = el<HTMLInputElement>('blur')
blurInput.onchange = () => {
  environmentEdits.set('blur', blurInput.checked)
  update()
}
function update(drag = false, reason?: 'scene' | 'keepView') {
  if (reason === 'scene') {
    photoEdits.clear()
    environmentEdits.clear()
  }
  syncFilm()
  syncScene()
  blurInput.checked = state.blur
  shutter.value = String(state.shutter)
  shutter.disabled = !state.blur
  el('wetness').parentElement!.hidden = state.weather < 2
  sliders.forEach((sync) => sync())
  weatherButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.weather)))
  viewer?.update(drag, reason !== 'keepView')
  syncPanel?.(reason === 'scene' ? reason : undefined)
}
weatherButtons.forEach(
  (b, i) =>
    (b.onclick = () => {
      environmentEdits.set('weather', i)
      update()
    }),
)

const view = el('view')
function syncResolution() {
  const edge = Number(quality.value)
  el('resolution').textContent =
    Math.round(edge * Math.min(1, ratio)) + ' × ' + Math.round(edge * Math.min(1, 1 / ratio)) + '  ·  PNG'
}
function dimensions() {
  if (stage.hidden) return
  const w = innerWidth,
    h = innerHeight
  const portrait = compact.matches && w < h
  const tuning = tuningEnabled ? document.querySelector('#tuning-panel:not([hidden])') : null
  let vw = w,
    vh = h,
    x = 0,
    y = 0,
    right = 0,
    bottom = 0
  if (isPhoto) {
    const area = (tuning ?? el(adjusting ? 'environment' : 'photo')).getBoundingClientRect()
    const maxW = hudHidden ? w : portrait ? w - 24 : area.left - 44,
      maxH = hudHidden ? h : portrait ? area.top - 80 : h - 106
    const left = hudHidden ? 0 : portrait ? 12 : 24,
      top = hudHidden ? 0 : portrait ? 63 : 74
    vw = Math.min(maxW, maxH * ratio)
    vh = vw / ratio
    x = left + (maxW - vw) / 2
    y = top + (maxH - vh) / 2
    syncResolution()
  } else if ((tuning || !hidden) && !hudHidden) {
    const area = (tuning ?? el('environment')).getBoundingClientRect()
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
el('tuningHints').hidden = !tuningEnabled
function toggleHints() {
  if (hints.open) hints.close()
  else {
    hints.showModal()
    hints.scrollTop = 0
  }
}
el('help').onclick = toggleHints
el('closeHints').onclick = () => hints.close()

function layout() {
  if (!isPhoto) {
    adjusting = false
    photoEdits.clear()
  }
  body.classList.toggle('hud-hidden', hudHidden)
  body.classList.toggle('adjusting', adjusting)
  body.classList.toggle('collapsed', hidden)
  body.classList.toggle('photo', isPhoto)
  el('grid').hidden = !isPhoto || !guides.checked
  dimensions()
}
function resetPhotoSettings() {
  const condition = state.archiveCondition
  photoEdits.reset()
  if (condition !== state.archiveCondition) filmOverrides.archiveCondition = state.archiveCondition
  clearFocus()
  guides.checked = guides.defaultChecked
  el('grid').hidden = !guides.checked
  renderMode.value = 'standard'
  tone.value = 'ACES'
  viewer?.setAgX(false)
  quality.value = defaultQuality
  syncResolution()
  update()
}
function resetCamera() {
  clearFocus()
  preset.value = 'formation'
  state.aperture = model.defaults.aperture
  state.lens = model.defaults.lens
  state.exposure = model.defaults.exposure
  update()
  viewer?.reset()
}
el('resetEnv').onclick = () => {
  environmentEdits.reset()
  update(false, 'keepView')
}
el('home').onclick = resetCamera
el('resetCamera').onclick = resetPhotoSettings
el('expand').onclick = () => {
  hidden = false
  layout()
}
el('collapse').onclick = () => {
  if (adjusting) adjusting = false
  else hidden = true
  layout()
}
el('adjust').onclick = () => {
  adjusting = true
  layout()
}
el('backCamera').onclick = () => {
  adjusting = false
  layout()
}
el('enter').onclick = () => {
  isPhoto = true
  layout()
}
el('leave').onclick = () => {
  isPhoto = false
  layout()
}
const ratios = Array.from(el('ratios').querySelectorAll('button'))
ratios.forEach(
  (b) =>
    (b.onclick = () => {
      const [width, height] = b.textContent!.split(':').map(Number)
      ratio = width / height
      ratios.forEach((option) => option.setAttribute('aria-pressed', String(option === b)))
      dimensions()
    }),
)
quality.onchange = syncResolution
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
      (e.target.matches('input,select,textarea') || e.target.isContentEditable)
    )
      return
    e.preventDefault()
    if (e.repeat || !viewer) return
    const direction = e.key === 'ArrowRight' ? 1 : -1
    if (e.shiftKey) {
      const current = selectedModel() ?? model
      location.hash = cycleChoice(modelsInCollection(models, current.collection), current, direction).id
    } else {
      const next = adjacentPreset(model.id, sceneTarget ?? scenePreset.value, direction)
      if (sceneTarget !== undefined) sceneTarget = next
      else void applyScene(next)
    }
    return
  }
  const key = e.key.toLowerCase()
  if (key === 'f' || key === 'c') {
    // Keep select type-ahead from changing the view to Formation or Cockpit.
    e.preventDefault()
    const style = key === 'f' ? 'mono' : 'colour'
    if (!e.repeat) selectFilm(state.film === style ? 'off' : style)
    return
  }
  // P also matches Pilot and Profile in the photo view selector.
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
    if (adjusting) {
      adjusting = false
      layout()
    } else if (isPhoto) {
      isPhoto = false
      layout()
    } else {
      hidden = true
      layout()
    }
  }
  if (key === 'r') {
    if (isPhoto) resetPhotoSettings()
    else resetCamera()
  }
  if (e.key.toLowerCase() === 'h' && !isPhoto) {
    hidden = !hidden
    layout()
  }
})
compact.addEventListener('change', () => {
  hidden = compact.matches
  layout()
})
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
      el('renderChoice').hidden = !viewer.canTrace
      layout()
      await rendering()
      ready()
      await loadSelection()
      if (tuningEnabled) {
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
              photoEdits.forgetChanged(settings)
              environmentEdits.forgetChanged(settings)
              Object.assign(state, settings)
              update(drag)
            },
            loadDefaults,
            calibration: scene.calibration!,
            setBefore: scene.setBefore!,
            setShadowView: scene.setShadowView!,
          })
        })
      }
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
