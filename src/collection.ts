// The collection only needs display details. It never builds a 3D model.
type Entry = {
  id: string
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

export function mountCollection(entries: readonly Entry[]) {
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

  const cards = entries.map((entry) => {
    const link = template.content.firstElementChild!.cloneNode(true) as HTMLAnchorElement
    link.href = '#' + entry.id
    link.querySelector('img')!.src = previews['../assets/collection/models/' + entry.id + '.webp']
    link.querySelector('.model-maker')!.textContent = entry.maker
    link.querySelector('.model-title')!.textContent = entry.name
    link.querySelector('.model-setting span')!.textContent = [entry.setting, entry.era]
      .filter(Boolean)
      .join(' · ')
    list.append(link)
    return { entry, link }
  })
  function filter() {
    let count = 0
    for (const { entry, link } of cards) {
      link.hidden = !matchesModel(entry, search.value)
      if (!link.hidden) count++
    }
    clear.hidden = !search.value
    status.textContent = count ? count + (count === 1 ? ' model' : ' models') : 'No models found'
    status.classList.toggle('empty', count === 0)
  }
  function reset() {
    search.value = ''
    filter()
    search.focus()
  }
  status.classList.remove('pending')
  search.disabled = false
  search.oninput = filter
  clear.onclick = reset
  filter()

  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    const { key } = event
    if (key === 'Escape' && search.value) {
      event.preventDefault()
      reset()
      return
    }
    const typing = document.activeElement === search
    if (key === '/' && !typing) {
      event.preventDefault()
      search.select()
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
  return { keydown, restore }
}
