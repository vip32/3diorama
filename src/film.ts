// One catalogue for the viewer, preset validator, developer panel and shader.
// Persist the names only. Numeric indices are local to the current build.
export const films = {
  off: { label: 'Off · Original colours', suffix: '', mono: false },
  mono: { label: 'Historical B&W', suffix: '-Historical', mono: true },
  colour: { label: 'Historical colour', suffix: '-Historical-Colour', mono: false },
  kodachrome: { label: 'Kodachrome · 1940s', suffix: '-Kodachrome', mono: false },
  ortho: { label: 'Orthochromatic B&W', suffix: '-Ortho', mono: true },
  gun: { label: '16 mm gun camera', suffix: '-Gun-Camera', mono: true },
  newsprint: { label: 'Wartime newsprint', suffix: '-Newsprint', mono: true },
  ektachrome: { label: 'Ektachrome · 1960s', suffix: '-Ektachrome', mono: false },
  recon: { label: 'Aerial reconnaissance', suffix: '-Recon', mono: true },
  infrared: { label: 'Colour infrared', suffix: '-Colour-Infrared', mono: false },
} as const
export type FilmStyle = keyof typeof films
export const filmStyles = Object.keys(films) as FilmStyle[]

export function archiveLabel(age: number) {
  if (!age) return 'Pristine'
  const stage = age < 0.5 ? 'Preserved' : age < 0.84 ? 'Aged' : 'Deteriorated'
  return stage + ' ' + Math.round(100 * age) + '%'
}
