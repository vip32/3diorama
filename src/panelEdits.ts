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
    // Restore every edit, or only the listed fields.
    reset(keys?: readonly Key[]) {
      for (const [key, value] of originals) {
        if (keys && !keys.includes(key)) continue
        state[key] = value
        originals.delete(key)
      }
    },
    // The value before the first edit, or the current one if untouched.
    original<K extends Key>(key: K): Settings[K] {
      return originals.has(key) ? (originals.get(key) as Settings[K]) : state[key]
    },
    // An edit that was undone by hand is no longer an edit.
    edited(key: Key) {
      return originals.has(key) && originals.get(key) !== state[key]
    },
    anyEdited(keys: readonly Key[]) {
      return keys.some((key) => originals.has(key) && originals.get(key) !== state[key])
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
