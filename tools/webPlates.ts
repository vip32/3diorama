import type { Plugin } from 'vite'

// Keep the full-resolution source PNGs for colour sampling and the offline
// viewer. Only these eight scene plates need WebP copies for the web build.
const plates = ['channel', 'weather', 'nadir', 'salient', 'steppe', 'kursk', 'stalingrad', 'volga']

export function webPlates(): Plugin {
  const files = new Map<string, string>()
  return {
    name: 'web-plates',
    enforce: 'pre',
    apply: 'build',
    configResolved({ root }) {
      for (const plate of plates) files.set(root + '/assets/' + plate + '.png', plate + '.webp')
    },
    async load(id) {
      const name = files.get(id)
      if (!name) return
      const { createCanvas, loadImage } = await import('@napi-rs/canvas')
      const image = await loadImage(id)
      const canvas = createCanvas(image.width, image.height)
      canvas.getContext('2d').drawImage(image, 0, 0)
      const source = await canvas.encode('webp', 98)
      const ref = this.emitFile({ type: 'asset', name, source })
      return 'export default import.meta.ROLLUP_FILE_URL_' + ref
    },
  }
}
