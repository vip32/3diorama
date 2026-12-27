import type { Model } from './models'
import { licenses, referencePhotos } from './referencePhotos'
import { cycleChoice } from './variations'

export function aircraftInfo(dialog: HTMLDialogElement) {
  const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const overview = el('overview')
  const gallery = el('photos')
  const tabs = [el('overviewTab'), el('photosTab')]
  const thumbnails = el('thumbnails')
  const image = el<HTMLImageElement>('referenceImage')
  const zoom = el('photoZoom')
  const license = el<HTMLAnchorElement>('photoLicense')
  const morePhotos = el<HTMLAnchorElement>('morePhotos')
  let photos: (typeof referencePhotos)[Model['id']]
  let current = 0

  function centerPhoto() {
    if (dialog.classList.contains('enlarged')) image.scrollIntoView({ inline: 'center', block: 'nearest' })
  }
  image.onload = centerPhoto

  function showPhoto(index: number) {
    current = index
    const photo = photos[index]
    image.alt = photo.alt
    image.src = photo.src
    el('photoTitle').textContent = photo.title
    el('photoCaption').textContent = photo.caption
    el('photoCredit').textContent = photo.credit
    el<HTMLAnchorElement>('photoSource').href = photo.source
    license.textContent = photo.license
    license.href = new URL(licenses[photo.license], photo.source).href
    Array.from(thumbnails.children).forEach((button, i) =>
      button.setAttribute('aria-pressed', String(i === index)),
    )
  }

  // Only ask the browser to decode photos when the visitor opens the gallery.
  function loadPhotos() {
    if (thumbnails.childElementCount) return
    photos.forEach((photo, i) => {
      const button = document.createElement('button')
      button.ariaLabel = button.title = photo.title
      const thumbnail = document.createElement('img')
      thumbnail.alt = ''
      thumbnail.src = photo.src
      button.append(thumbnail)
      button.onclick = () => showPhoto(i)
      thumbnails.append(button)
    })
    showPhoto(0)
  }

  function selectTab(tab: HTMLElement) {
    for (const button of tabs) {
      button.setAttribute('aria-selected', String(button === tab))
      button.tabIndex = button === tab ? 0 : -1
    }
    gallery.hidden = tab === tabs[0]
    overview.hidden = !gallery.hidden
    if (!gallery.hidden) loadPhotos()
  }

  function enlarge(active: boolean) {
    dialog.classList.toggle('enlarged', active)
    zoom.setAttribute('aria-expanded', String(active))
    zoom.ariaLabel = active ? 'Return to photos' : 'Enlarge photograph'
    centerPhoto()
  }
  zoom.onclick = () => enlarge(!dialog.classList.contains('enlarged'))
  dialog.oncancel = (e) => {
    if (dialog.classList.contains('enlarged')) {
      e.preventDefault()
      enlarge(false)
    }
  }

  for (const tab of tabs) tab.onclick = () => selectTab(tab)
  dialog.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const direction = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const tab = tabs.find((button) => e.target === button)
    if (tab && direction) {
      const next = cycleChoice(tabs, tab, direction)
      selectTab(next)
      next.focus()
    } else if (tab && e.key === 'ArrowDown') {
      const panel = gallery.hidden ? overview : zoom
      panel.focus()
    } else if (e.key === 'ArrowUp' && !dialog.classList.contains('enlarged')) {
      const active = gallery.hidden ? tabs[0] : tabs[1]
      active.focus()
    } else if (!gallery.hidden && direction) {
      showPhoto((current + direction + photos.length) % photos.length)
      if (thumbnails.contains(document.activeElement))
        thumbnails.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
    } else return
    e.preventDefault()
  }

  el('info').onclick = () => {
    enlarge(false)
    selectTab(tabs[0])
    dialog.showModal()
  }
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

  return (model: Model, loadout?: string) => {
    el('airframe').textContent = model.maker + ' ' + model.name
    el('description').textContent = model.article
    const note = el('note')
    note.textContent = model.note ?? ''
    note.hidden = !model.note
    el('history').textContent = model.reference[0]
    el<HTMLAnchorElement>('reference').href = model.reference[1]
    el('engine').textContent = model.engine
    el('configuration').textContent = model.configuration
    el('loadoutLabel').hidden = el('currentLoadout').hidden = !loadout
    el('currentLoadout').textContent = loadout ?? ''
    el('spanLabel').textContent = model.rotors ? 'Rotor diameter' : 'Wingspan'
    el('span').textContent = (model.rotors?.diameter ?? model.span).toFixed(2) + ' m'
    el('lengthLabel').textContent = model.rotors ? 'Length as posed' : 'Length'
    el('length').textContent = model.length.toFixed(2) + ' m'
    photos = referencePhotos[model.id]
    el('photoCount').textContent = String(photos.length)
    morePhotos.hidden = !model.morePhotos
    if (model.morePhotos) {
      el('morePhotosLabel').textContent = model.morePhotos[0]
      morePhotos.href = model.morePhotos[1]
    }
    thumbnails.replaceChildren()
    if (dialog.open && !gallery.hidden) loadPhotos()
  }
}
