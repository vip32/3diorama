// The collection only needs display details. It never builds a 3D model.
type Entry = {
  id: string
  collection: string
  name: string
  maker: string
  setting: string
  era: string
}

function searchText(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]+/gu, '')
}

export function matchesModel(entry: Pick<Entry, 'maker' | 'name'>, query: string) {
  const name = searchText(entry.maker) + ' ' + searchText(entry.name)
  return query.split(/\s+/).every((part) => name.includes(searchText(part)))
}

export function modelsInCollection<T extends Pick<Entry, 'collection' | 'name' | 'maker'>>(
  entries: readonly T[],
  collection: string,
  query = '',
) {
  return entries.filter((entry) => entry.collection === collection && (!query || matchesModel(entry, query)))
}

export function mountCollection(entries: readonly Entry[], collections: Record<string, string>) {
  const filters = document.querySelector<HTMLElement>('.collection-filters')!
  const choice = document.querySelector<HTMLSelectElement>('#collectionSelect')!
  const search = document.querySelector<HTMLInputElement>('#modelSearch')!
  const clear = document.querySelector<HTMLButtonElement>('#clearSearch')!
  const status = document.getElementById('modelCount')!
  const list = document.getElementById('modelList')!
  const template = document.querySelector<HTMLTemplateElement>('#modelCard')!
  const previews = import.meta.glob<string>('../assets/collection/models/*.webp', {
    eager: true,
    query: '?url',
    import: 'default',
  })
  const preview = (id: string) => previews['../assets/collection/models/' + id + '.webp']

  const storageKey = '3diorama.collection'
  for (const [id, name] of Object.entries(collections)) choice.add(new Option(name, id))
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved && Object.hasOwn(collections, saved)) choice.value = saved
  } catch {
    // Offline files and browsers with storage disabled can still use the first option.
  }

  const cards = entries.map((entry) => {
    const link = template.content.firstElementChild!.cloneNode(true) as HTMLAnchorElement
    link.href = '#' + entry.id
    link.querySelector('img')!.src = preview(entry.id)
    link.querySelector('.model-maker')!.textContent = entry.maker
    link.querySelector('.model-title')!.textContent = entry.name
    link.querySelector('.model-setting span')!.textContent = [entry.setting, entry.era]
      .filter(Boolean)
      .join(' · ')
    list.append(link)
    return { entry, link }
  })
  function filter() {
    const matches = new Set(modelsInCollection(entries, choice.value, search.value))
    for (const { entry, link } of cards) link.hidden = !matches.has(entry)
    clear.hidden = !search.value
    const count = matches.size
    status.textContent = !choice.value
      ? ''
      : count
        ? count + (count === 1 ? ' model' : ' models')
        : 'No models found'
    status.classList.toggle('empty', !!choice.value && count === 0)
  }
  function showCollection() {
    search.disabled = !choice.value
    search.value = ''
    filter()
  }
  function changeCollection() {
    showCollection()
    try {
      localStorage.setItem(storageKey, choice.value)
    } catch {
      // Keep the selection for this session even when the browser refuses writes.
    }
  }
  // Direct links and history can enter a collection without using the menu.
  function select(id: string) {
    if (choice.value === id) return
    choice.value = id
    changeCollection()
  }
  function reset() {
    search.value = ''
    filter()
    search.focus()
  }
  status.classList.remove('pending')
  filters.hidden = false
  choice.onchange = changeCollection
  search.oninput = filter
  clear.onclick = reset
  showCollection()

  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    const { key } = event
    const typing = document.activeElement === search
    if (key === '/' && !typing) {
      event.preventDefault()
      if (search.disabled) choice.focus()
      else search.select()
      return
    }
    if (search.disabled || document.activeElement === choice) return
    if (key === 'Escape' && search.value) {
      event.preventDefault()
      reset()
      return
    }
    const links = cards.map(({ link }) => link).filter((link) => !link.hidden)
    if (!links.length) return
    if (typing) {
      if (key === 'Enter') links[0].click()
      else if (key === 'ArrowDown') links[0].focus()
      else return
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const current = links.findIndex((link) => link === document.activeElement)
      const next = key === 'ArrowRight' ? current + 1 : (current < 0 ? 0 : current) - 1
      links[(next + links.length) % links.length].focus()
    } else return
    event.preventDefault()
  }
  function restore(id: string) {
    const card = cards.find(({ entry }) => entry.id === id)
    if (card && !card.link.hidden) card.link.focus({ preventScroll: true })
    else search.focus({ preventScroll: true })
  }
  return { keydown, restore, select, preview }
}
