import type { Camera } from 'three'
import type { Settings } from '../settings'

type Mode = 'before' | 'split' | 'after'
export type BeforePass = (
  canvas: HTMLCanvasElement,
  camera: Camera,
  focusDepth: number,
  interactive: boolean,
  render: (settings: Settings) => void,
  shadowsOnly?: boolean,
) => void

// The two passes share the camera, projection and aircraft transform. Only
// re-render the saved look when the image geometry or preview quality changes.
export function referencePass(state: Settings, ctx: CanvasRenderingContext2D): BeforePass {
  const saved = { ...state }
  let previous = ''
  return (canvas, camera, focusDepth, interactive, render, shadowsOnly = false) => {
    const { bank, dive, lens } = state
    const key = [
      canvas.width,
      canvas.height,
      interactive,
      shadowsOnly,
      focusDepth,
      bank,
      dive,
      lens,
      ...camera.matrixWorld.elements,
      ...camera.projectionMatrix.elements,
    ].join()
    if (previous === key) return
    render({ ...saved, bank, dive, lens })
    if (ctx.canvas.width !== canvas.width) ctx.canvas.width = canvas.width
    if (ctx.canvas.height !== canvas.height) ctx.canvas.height = canvas.height
    ctx.drawImage(canvas, 0, 0)
    previous = key
  }
}

export function comparison(
  view: HTMLElement,
  bar: HTMLElement,
  state: Settings,
  setBefore: (pass?: BeforePass) => void,
) {
  const overlay = document.createElement('div')
  overlay.id = 'tuning-reference'
  overlay.hidden = true
  overlay.innerHTML = '<canvas></canvas><div class="wipe"><span>↔</span></div>'
  view.insertBefore(overlay, view.querySelector('#grid'))
  const ctx = overlay.querySelector('canvas')!.getContext('2d')!
  const grip = overlay.querySelector<HTMLElement>('.wipe')!
  const panel = bar.closest('aside')!
  const buttons = bar.querySelectorAll<HTMLButtonElement>('[data-mode]')
  const position = bar.querySelector('input')!
  let mode: Mode = 'after'
  let before: BeforePass | undefined

  function placeDivider() {
    if (mode === 'after' || document.body.classList.contains('hud-hidden')) return
    const split = mode === 'before' ? '100%' : (visibleWidth() * position.valueAsNumber) / 100 + 'px'
    overlay.style.setProperty('--split', split)
  }
  // Keep the handle centred on the visible image, clear of the tuning panel.
  function visibleWidth() {
    const frame = view.getBoundingClientRect()
    const bounds = panel.getBoundingClientRect()
    return bounds.width > frame.width * 0.8 ? frame.width : Math.min(frame.width, bounds.left - frame.left)
  }
  function show(next: Mode) {
    mode = next
    overlay.hidden = next === 'after'
    grip.hidden = position.hidden = next !== 'split'
    setBefore(next === 'after' ? undefined : before)
    placeDivider()
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
  }
  function reset(open: boolean) {
    // Drop the previous scene's pixels immediately, even if a draw is queued.
    ctx.canvas.width = 0
    before = open ? referencePass(state, ctx) : undefined
    show(open ? mode : 'after')
  }
  for (const button of buttons) button.onclick = () => show(button.dataset.mode as Mode)
  const layout = new ResizeObserver(placeDivider)
  layout.observe(view)
  layout.observe(panel)
  position.oninput = placeDivider
  grip.onpointerdown = (event) => {
    event.preventDefault()
    grip.setPointerCapture(event.pointerId)
  }
  grip.onpointermove = (event) => {
    if (!grip.hasPointerCapture(event.pointerId)) return
    const x = event.clientX - view.getBoundingClientRect().left
    position.value = String(Math.round((x * 100) / visibleWidth()))
    placeDivider()
  }
  return {
    reset,
    ensure() {
      before ??= referencePass(state, ctx)
    },
    show,
    editing() {
      if (mode === 'before') show('after')
    },
  }
}
