import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
const licenses = [
  'three',
  'lucide',
  '@fontsource-variable/inter',
  '@fontsource-variable/source-serif-4',
  '@fontsource/ibm-plex-mono',
]
const credits = licenses
  .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n')
export default defineConfig({
  assetsInclude: ['**/*.bin'],
  plugins: [
    {
      name: 'include-licenses',
      transformIndexHtml(html) {
        return html.replace(
          '</body>',
          '<template id="third-party-licenses">' +
            credits.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
            '</template></body>',
        )
      },
    },
    viteSingleFile(),
  ],
  build: { target: 'es2022' },
})
