import type { Settings } from './settings'

// Each panel owns only the fields it has edited in the current scene.
// Remember the first value through a drag, including zero and false.
export function panelEdits<Key extends keyof Settings>(state: Settings) {
  const originals = new Map<Key, Settings[Key]>()
  return {
    set<K extends Key>(key: K, value: Settings[K]) {
      if (state[key] === value) return
      if (!originals.has(key)) originals.set(key, state[key])
      state[key] = value
    },
    reset() {
      for (const [key, value] of originals) state[key] = value
      originals.clear()
    },
    clear() {
      originals.clear()
    },
    // An external edit replaces the starting point for that field alone.
    forgetChanged(next: Settings) {
      for (const key of originals.keys()) if (next[key] !== state[key]) originals.delete(key)
    },
  }
}
