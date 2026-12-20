type Mode = 'before' | 'split' | 'after'

// Freeze just the rendered image, keeping the live renderer and its camera
// untouched. Nothing here participates in the canvas used for PNG exports.
export function comparison(
  view: HTMLElement,
  bar: HTMLElement,
  snapshot: (ctx: CanvasRenderingContext2D) => void,
) {
  const overlay = document.createElement('div')
  overlay.id = 'tuning-reference'
  overlay.hidden = true
  overlay.innerHTML = '<canvas></canvas><div class="wipe"><span>↔</span></div>'
  view.insertBefore(overlay, view.querySelector('#grid'))
  const ctx = overlay.querySelector('canvas')!.getContext('2d')!
  const grip = overlay.querySelector<HTMLElement>('.wipe')!
  const buttons = bar.querySelectorAll<HTMLButtonElement>('[data-mode]')
  const position = bar.querySelector('input')!
  let mode: Mode = 'after'
  let ready = false
  // Keep the handle centred on the visible image, clear of the tuning panel.
  function visibleWidth() {
    const frame = view.getBoundingClientRect()
    const panel = bar.closest('aside')!.getBoundingClientRect()
    return panel.width > frame.width * 0.8 ? frame.width : Math.min(frame.width, panel.left - frame.left)
  }
  function show(next: Mode) {
    mode = next
    overlay.hidden = next === 'after'
    grip.hidden = position.hidden = next !== 'split'
    if (next !== 'after') {
      const split = next === 'before' ? '100%' : (visibleWidth() * position.valueAsNumber) / 100 + 'px'
      overlay.style.setProperty('--split', split)
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
  }
  function capture() {
    snapshot(ctx)
    ready = true
    show('after')
  }
  function clear() {
    ready = false
    show('after')
    ctx.canvas.width = 0
  }
  function ensure() {
    if (!ready) capture()
  }
  for (const button of buttons)
    button.onclick = () => {
      ensure()
      show(button.dataset.mode as Mode)
    }
  position.oninput = () => show('split')
  grip.onpointerdown = (event) => {
    event.preventDefault()
    grip.setPointerCapture(event.pointerId)
  }
  grip.onpointermove = (event) => {
    if (!grip.hasPointerCapture(event.pointerId)) return
    const x = event.clientX - view.getBoundingClientRect().left
    position.value = String(Math.round((x * 100) / visibleWidth()))
    show('split')
  }
  return {
    capture,
    ensure,
    clear,
    show,
    editing() {
      if (mode === 'before') show('after')
    },
  }
}
