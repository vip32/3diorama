export const files = import.meta.glob<string>('../assets/*.bin', {
  eager: true,
  query: '?url',
  import: 'default',
})
