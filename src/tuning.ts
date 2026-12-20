// The published viewer opts in per page load. Only Vite development builds
// include the project writer, regardless of the query string.
export const openTuning = new URLSearchParams(location.search).has('debug')
export const tuningEnabled = import.meta.env.DEV || openTuning
