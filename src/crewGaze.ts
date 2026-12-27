import { crewLimits, type CrewPose } from './crew'

type Head = Pick<CrewPose, 'yaw' | 'pitch'>

// Capture just the armed gesture, before OrbitControls sees its pointerdown.
// A tap picks a world target. A drag edits the neck directly from the starting
// pose so the motion is reversible, even after reaching a joint limit.
export function crewGaze(
  canvas: HTMLCanvasElement,
  reticle: HTMLElement,
  controls: {
    pose(): Head
    edit(pose: Head): void
    pick(x: number, y: number): void
    changed(active: boolean): void
  },
) {
  let active = false
  let drag: { pointer: number; x: number; y: number; start: Head; moved: boolean } | undefined
  let hideTimer = 0
  function cancel() {
    if (!active) return
    active = false
    canvas.classList.remove('targeting')
    reticle.hidden = true
    const previous = drag
    drag = undefined
    if (previous) {
      if (canvas.hasPointerCapture(previous.pointer)) canvas.releasePointerCapture(previous.pointer)
      if (previous.moved) controls.edit(previous.start)
    }
    controls.changed(false)
  }
  function position(e: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width))
    const y = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height))
    reticle.style.left = x * 100 + '%'
    reticle.style.top = y * 100 + '%'
    reticle.hidden = false
    return { x, y }
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!active) return
      e.stopImmediatePropagation()
      if (drag || !e.isPrimary || e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      const { yaw, pitch } = controls.pose()
      drag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, start: { yaw, pitch }, moved: false }
      position(e)
    },
    true,
  )
  const angle = (value: number, max: number) => Math.round(Math.min(max, Math.max(-max, value)))
  function turn(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.pointer) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) <= 5) return
    drag.moved = true
    position(e)
    const degrees = crewLimits.yaw / Math.min(380, canvas.clientWidth * 0.4)
    const yaw = angle(drag.start.yaw + dx * degrees, crewLimits.yaw)
    const pitch = angle(drag.start.pitch - dy * degrees, crewLimits.pitch)
    const pose = controls.pose()
    if (pose.yaw !== yaw || pose.pitch !== pitch) controls.edit({ yaw, pitch })
  }
  canvas.addEventListener('pointermove', turn)
  canvas.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.pointer) return
    turn(e)
    const { moved } = drag
    drag = undefined
    cancel()
    const { x, y } = position(e)
    if (!moved) controls.pick(x, y)
    hideTimer = window.setTimeout(() => (reticle.hidden = true), 550)
  })
  for (const event of ['pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(event, (e) => {
      if (drag?.pointer === e.pointerId) cancel()
    })
  }
  window.addEventListener('blur', cancel)
  return {
    cancel,
    get active() {
      return active
    },
    toggle() {
      if (active) return cancel()
      window.clearTimeout(hideTimer)
      reticle.hidden = true
      active = true
      canvas.classList.add('targeting')
      controls.changed(true)
    },
  }
}
