import { packedLighting } from './tools/packedLighting.ts'
import { webPlates } from './tools/webPlates.ts'
import { projectDefaults } from './tools/projectDefaults.ts'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
const licenses = [
  'three',
  'three-mesh-bvh',
  'lucide',
  '@fontsource-variable/inter',
  '@fontsource-variable/source-serif-4',
  '@fontsource/ibm-plex-mono',
]
const credits =
  licenses
    .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
    .join('\n\n') +
  '\n\nCrew faces and skin textures - MakeHuman Community / MPFB, Margaret Toigo and Mindfront - CC0 1.0'
export default defineConfig(({ mode }) => {
  const web = mode === 'web'
  return {
    base: './',
    assetsInclude: ['**/*.bin'],
    plugins: [
      projectDefaults(),
      {
        name: 'airframe-html',
        transformIndexHtml(html, context) {
          // Put the HUD before the large inlined module so the browser can paint
          // the loading indicator while the single-file build is downloading.
          if (!web && context.bundle) {
            const entry = html.match(/<script type="module"[^>]* src="[^"]+"><\/script>/)?.[0]
            if (entry) html = html.replace(entry, '').replace('</body>', entry + '</body>')
          }
          return html.replace(
            '</body>',
            '<template id="third-party-licenses">' +
              credits.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
              '</template></body>',
          )
        },
      },
      web ? [packedLighting(), webPlates()] : viteSingleFile(),
    ],
    build: {
      target: 'es2022',
      ...(web && { outDir: 'dist-web', assetsInlineLimit: 0 }),
    },
  }
})
