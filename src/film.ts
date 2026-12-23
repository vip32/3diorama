// One catalogue for the viewer, preset validator, developer panel and shader.
// Persist the names only. Numeric indices are local to the current build.
// `short` and `note` caption the cards in the Look tab.
export const films = {
  off: { label: 'Off · Original colours', short: 'Off', note: 'Original', suffix: '', mono: false },
  mono: {
    label: 'Historical B&W',
    short: 'B&W print',
    note: 'Historical',
    suffix: '-Historical',
    mono: true,
  },
  colour: {
    label: 'Historical colour',
    short: 'Colour print',
    note: 'Historical',
    suffix: '-Historical-Colour',
    mono: false,
  },
  kodachrome: {
    label: 'Kodachrome · 1940s',
    short: 'Kodachrome',
    note: '1940s',
    suffix: '-Kodachrome',
    mono: false,
  },
  ortho: {
    label: 'Orthochromatic B&W',
    short: 'Ortho B&W',
    note: 'Early WWII',
    suffix: '-Ortho',
    mono: true,
  },
  gun: { label: '16 mm gun camera', short: 'Gun camera', note: '16 mm', suffix: '-Gun-Camera', mono: true },
  newsprint: {
    label: 'Wartime newsprint',
    short: 'Newsprint',
    note: 'Halftone',
    suffix: '-Newsprint',
    mono: true,
  },
  ektachrome: {
    label: 'Ektachrome · 1960s',
    short: 'Ektachrome',
    note: '1960s',
    suffix: '-Ektachrome',
    mono: false,
  },
  recon: {
    label: 'Aerial reconnaissance',
    short: 'Recon',
    note: 'High altitude',
    suffix: '-Recon',
    mono: true,
  },
  infrared: {
    label: 'Colour infrared',
    short: 'Infrared',
    note: 'Vietnam era',
    suffix: '-Colour-Infrared',
    mono: false,
  },
} as const
export type FilmStyle = keyof typeof films
export const filmStyles = Object.keys(films) as FilmStyle[]

export function archiveLabel(age: number) {
  if (!age) return 'Pristine'
  const stage = age < 0.5 ? 'Preserved' : age < 0.84 ? 'Aged' : 'Deteriorated'
  return stage + ' ' + Math.round(100 * age) + '%'
}
