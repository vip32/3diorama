import './style.css'
import {
  createIcons,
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
  Move,
  Rotate3d,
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
import type { FilmStyle } from './lens'
import { models, type Settings, type Model } from './models'

const el = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
const icons = {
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
  Move,
  Rotate3d,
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
  return models.find((m) => m.id === location.hash.slice(1)) ?? models[0]
}
let model = selectedModel()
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
  dialog = document.querySelector('dialog')!
const picker = el<HTMLSelectElement>('aircraft')
for (const m of models) picker.add(new Option(m.name + ' · ' + m.setting, m.id))
function identify() {
  const name = model.maker + ' ' + model.name
  document.title = 'Airframe — ' + name
  canvas.setAttribute(
    'aria-label',
    name +
      ' over ' +
      model.setting +
      '. Drag to orbit, scroll to zoom, right drag to pan. Tab toggles the HUD.',
  )
  picker.value = model.id
  for (const badge of document.querySelectorAll('.badge')) badge.className = 'badge ' + model.badge
  const labels = {
    current: model.name,
    maker: model.maker,
    name: model.name,
    service: model.service,
    setting: model.setting,
    era: model.era,
    airframe: name,
    description: model.article,
    note: model.note,
    history: model.reference[0],
    engine: model.engine,
    configuration: model.configuration,
    span: model.span.toFixed(2) + ' m',
    length: model.length.toFixed(2) + ' m',
  }
  for (const [id, value] of Object.entries(labels)) el(id).textContent = value
  el<HTMLAnchorElement>('reference').href = model.reference[1]
  el('dive').parentElement!.hidden = !model.adjustableDive
}
function changeModel(next: Model) {
  if (!viewer || model === next) return
  saved.set(model.id, { ...state })
  const previous = { ...state }
  Object.assign(state, saved.get(next.id) ?? next.defaults)
  try {
    viewer.select(next)
  } catch (error) {
    Object.assign(state, previous)
    picker.value = model.id
    console.error(error)
    message('Could not load this aircraft.')
    return
  }
  model = next
  clearFocus()
  preset.value = 'formation'
  identify()
  update()
  layout()
}
picker.onchange = () => {
  const next = models.find((m) => m.id === picker.value)
  if (next) {
    changeModel(next)
    if (model === next) location.hash = model.id
  }
}
window.addEventListener('hashchange', () => changeModel(selectedModel()))
const quality = el<HTMLSelectElement>('quality')
const filmControl = el('historical')
const filmButtons = filmControl.querySelectorAll<HTMLButtonElement>('button')
const filmMenu = el<HTMLSelectElement>('filmStyle')
const filmSuffix: Record<FilmStyle, string> = { off: '', mono: '-Historical', colour: '-Historical-Colour' }
let filmStyle: FilmStyle = 'off'
function selectFilm(style: FilmStyle) {
  filmStyle = style
  filmControl.dataset.style = style
  filmMenu.value = style
  filmButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.value === style)))
  viewer?.setFilmStyle(style)
}
filmMenu.onchange = () => selectFilm(filmMenu.value as FilmStyle)
filmButtons.forEach((button) => {
  button.onclick = () => selectFilm(button.value as FilmStyle)
})
const guides = el<HTMLInputElement>('guides')
const weatherButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.weather button'))
type Key = Exclude<keyof Settings, 'weather' | 'blur'>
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
  el(['lens', 'exposure', 'aperture'].includes(id) ? 'cameraSliders' : 'settings').append(node)
  function sync() {
    input.value = String(state[id])
    input.style.setProperty('--value', ((state[id] - min) / (max - min)) * 100 + '%')
    node.querySelector('output')!.textContent = unit(state[id])
    input.setAttribute('aria-valuetext', unit(state[id]))
  }
  input.oninput = () => {
    state[id] = input.valueAsNumber
    sync()
    viewer?.update(id !== 'aperture' && id !== 'exposure')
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
slider('lens', 'Focal length', 'focus', 24, 120, 1, (v) => v + ' mm')
slider('exposure', 'Exposure', 'sun-medium', -2, 2, 0.1, (v) => (v > 0 ? '+' : '') + v.toFixed(1) + ' EV')
slider('aperture', 'Aperture', 'aperture', 1.4, 16, 0.1, (v) => 'ƒ/' + v.toFixed(1))
const shutter = el<HTMLSelectElement>('shutter')
shutter.onchange = () => {
  state.shutter = Number(shutter.value)
  viewer?.update()
}
createIcons({ icons })
const preset = el<HTMLSelectElement>('preset')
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
  state.blur = blurInput.checked
  shutter.disabled = !state.blur
  viewer?.update()
}
function update() {
  blurInput.checked = state.blur
  shutter.value = String(state.shutter)
  shutter.disabled = !state.blur
  sliders.forEach((sync) => sync())
  weatherButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.weather)))
  viewer?.update()
}
weatherButtons.forEach(
  (b, i) =>
    (b.onclick = () => {
      state.weather = i
      update()
    }),
)

const view = el('view')
function dimensions() {
  const w = innerWidth,
    h = innerHeight
  const portrait = compact.matches && w < h
  let vw = w,
    vh = h,
    x = 0,
    y = 0,
    right = 0,
    bottom = 0
  if (isPhoto) {
    const area = el(adjusting ? 'environment' : 'photo').getBoundingClientRect()
    const maxW = hudHidden ? w : portrait ? w - 24 : area.left - 44,
      maxH = hudHidden ? h : portrait ? area.top - 80 : h - 106
    const left = hudHidden ? 0 : portrait ? 12 : 24,
      top = hudHidden ? 0 : portrait ? 63 : 74
    vw = Math.min(maxW, maxH * ratio)
    vh = vw / ratio
    x = left + (maxW - vw) / 2
    y = top + (maxH - vh) / 2
    const edge = Number(quality.value)
    el('resolution').textContent =
      Math.round(edge * Math.min(1, ratio)) + ' × ' + Math.round(edge * Math.min(1, 1 / ratio)) + '  ·  PNG'
  } else if (!hidden && !hudHidden) {
    const area = el('environment').getBoundingClientRect()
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
function layout() {
  if (!isPhoto) adjusting = false
  body.classList.toggle('hud-hidden', hudHidden)
  body.classList.toggle('adjusting', adjusting)
  body.classList.toggle('collapsed', hidden)
  body.classList.toggle('photo', isPhoto)
  el('grid').hidden = !isPhoto || !guides.checked
  dimensions()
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
  Object.assign(state, model.defaults, {
    lens: state.lens,
    exposure: state.exposure,
    aperture: state.aperture,
  })
  update()
}
el('home').onclick = el('resetCamera').onclick = resetCamera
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
  (b, i) =>
    (b.onclick = () => {
      ratio = [16 / 9, 3 / 2, 1, 4 / 5][i]
      ratios.forEach((option) => option.setAttribute('aria-pressed', String(option === b)))
      dimensions()
    }),
)
quality.onchange = dimensions
guides.onchange = () => {
  el('grid').hidden = !guides.checked
}
el('info').onclick = () => dialog.showModal()
el('close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  const bounds = dialog.getBoundingClientRect()
  if (
    e.target === dialog &&
    (e.clientX < bounds.left ||
      e.clientX > bounds.right ||
      e.clientY < bounds.top ||
      e.clientY > bounds.bottom)
  )
    dialog.close()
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
  if (!viewer || save.disabled) return
  const label = save.innerHTML
  try {
    save.disabled = true
    save.textContent = 'Saving…'
    // Let the browser paint the saving state before allocating the full print.
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    if (!isPhoto) return
    const filename = model.file + filmSuffix[filmStyle]
    const image = await viewer.capture(Number(quality.value))
    const link = document.createElement('a')
    link.href = URL.createObjectURL(image)
    link.download = filename + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '.png'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    message('Photo ready · PNG')
  } catch {
    message('Could not save this photo. Try a smaller size.')
  } finally {
    save.disabled = false
    save.innerHTML = label
  }
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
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
  const key = e.key.toLowerCase()
  if (key === 'f' || key === 'c') {
    // Keep select type-ahead from changing the view to Formation or Cockpit.
    e.preventDefault()
    const style = key === 'f' ? 'mono' : 'colour'
    if (!e.repeat) selectFilm(filmStyle === style ? 'off' : style)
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
  if (e.key.toLowerCase() === 'p') {
    isPhoto = !isPhoto
    layout()
  }
  if (e.key.toLowerCase() === 'r') resetCamera()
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
identify()
update()
layout()
makeScene(canvas, state, model, () => (preset.value = 'custom'))
  .then((scene) => {
    viewer = scene
    viewer.setFilmStyle(filmStyle)
    picker.disabled = false
    changeModel(selectedModel())
    layout()
    requestAnimationFrame(() => (el('loading').hidden = true))
  })
  .catch((error) => {
    console.error(error)
    el('loading').textContent =
      'Unable to start 3D view. Open this page in a WebGL 2 browser with graphics acceleration enabled.'
  })
