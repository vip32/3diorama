// The renderer and the time-of-day control share one sun curve: the sine of
// the elevation peaks at 0.883 at 12:47 and reaches the horizon either side.
const noon = 12.79
const halfDay = 7.17
const peak = 0.883

export function sunAngle(time: number) {
  return (((time - noon) / halfDay) * Math.PI) / 2
}
export function sunHeight(time: number) {
  return peak * Math.cos(sunAngle(time))
}
export function sunElevation(time: number) {
  return (Math.asin(sunHeight(time)) * 180) / Math.PI
}
// Clock time on the morning (-1) or afternoon (+1) side at a given elevation.
export function timeAtElevation(degrees: number, side: -1 | 1) {
  const height = Math.sin((degrees * Math.PI) / 180) / peak
  return noon + side * ((halfDay * 2) / Math.PI) * Math.acos(Math.max(-1, Math.min(1, height)))
}
export function dayPhase(time: number) {
  const elevation = sunElevation(time)
  if (elevation < 0) return time < noon ? 'Before sunrise' : 'After sunset'
  if (elevation < 12) return 'Golden hour'
  if (elevation > 42) return 'Midday'
  return time < noon ? 'Morning' : 'Afternoon'
}
