// Exercise the built viewer and its PNG export offline. Keep browser tooling out of the app bundle.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { createCanvas, loadImage } from '@napi-rs/canvas'

const {
  positionals: [out, id, ...views],
  values,
} = parseArgs({
  allowPositionals: true,
  options: {
    baseline: { type: 'string' },
    mobile: { type: 'boolean' },
    ratio: { type: 'string', default: '16:9' },
    zoom: { type: 'string', default: '0' },
  },
})
assert(out && /^[a-z0-9-]+$/.test(id ?? ''), 'Expected OUTPUT_DIRECTORY MODEL [VIEW ...]')
if (!views.length) views.push('formation')
const zoom = Number(values.zoom)
assert(Number.isInteger(zoom) && Math.abs(zoom) <= 30, 'Use an integer zoom step count from -30 to 30')
assert(['16:9', '3:2', '1:1', '4:5'].includes(values.ratio), 'Unknown crop')
const [w, h] = values.ratio.split(':').map(Number)
const size = [w, h].map((n) => Math.round((1920 * n) / Math.max(w, h)))
const viewport = values.mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const file = pathToFileURL('dist/index.html')
assert(existsSync(file), 'Run npm run build from the 3Diorama root first')
file.hash = id
const require = createRequire(import.meta.url)
// Resolve either a project install, NODE_PATH, or the Linux Playwright CLI's bundled copy.
const { chromium } = require(
  require.resolve('playwright-core', { paths: [process.cwd(), '/usr/lib/node_modules/@playwright/cli'] }),
)

async function pixels(data) {
  const img = await loadImage(data)
  assert.deepEqual([img.width, img.height], size, 'Unexpected PNG dimensions')
  const ctx = createCanvas(...size).getContext('2d')
  ctx.drawImage(img, 0, 0)
  const rgba = ctx.getImageData(0, 0, ...size).data
  const pixels = new Uint32Array(rgba.buffer, rgba.byteOffset, rgba.length / 4)
  assert(
    pixels.some((pixel) => pixel !== pixels[0]),
    'Empty or solid-colour export',
  )
  return rgba
}

async function compare(name, current) {
  const previous = await pixels(await readFile(join(values.baseline, name)))
  let total = 0,
    changed = 0
  for (let i = 0; i < current.length; i += 4) {
    let peak = 0
    for (let c = i; c < i + 3; c++) {
      const delta = Math.abs(current[c] - previous[c])
      total += delta
      peak = Math.max(peak, delta)
    }
    if (peak > 8) changed++
  }
  const count = current.length / 4
  console.log(
    name,
    'mean RGB error (0–255)',
    (total / (3 * count)).toFixed(4),
    'pixels with a channel delta above 8',
    ((100 * changed) / count).toFixed(3) + '%',
  )
}

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: [
    '--enable-gpu',
    '--disable-dev-shm-usage',
    ...(process.env.QA_ANGLE ? ['--use-angle=' + process.env.QA_ANGLE] : []),
  ],
})
try {
  const page = await browser.newPage({ offline: true, viewport, deviceScaleFactor: 1, acceptDownloads: true })
  const errors = []
  page.setDefaultTimeout(120000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(file.href)
  const ids = await page.locator('#modelList a').evaluateAll((cards) => cards.map((a) => a.hash.slice(1)))
  assert(ids.includes(id), 'Expected one of ' + ids.join(', '))
  await page.waitForFunction(
    () =>
      document.querySelector('#loading.failed') ||
      (!document.querySelector('#viewer').hidden && document.querySelector('#loading').hidden),
  )
  const failure = await page.locator('#loading.failed').allTextContents()
  assert(!failure.length, failure.join(' '))
  assert.equal(new URL(page.url()).hash, file.hash, 'Unknown model or failed navigation')
  await page.keyboard.press('p')
  await page.locator('#photo').waitFor({ state: 'visible' })
  await page.getByRole('button', { name: values.ratio, exact: true }).click()
  await page.selectOption('#quality', '1920')
  const available = await page
    .locator('#preset option:enabled')
    .evaluateAll((options) => options.map((o) => o.value))
  for (const name of views)
    assert(available.includes(name) && /^\w+$/.test(name), 'Available views: ' + available.join(', '))
  await mkdir(out, { recursive: true })
  console.log('Chromium', browser.version(), viewport, 'photo size', size)
  for (const name of views) {
    const key = [
      id,
      name,
      values.ratio.replace(':', 'x'),
      'z' + zoom,
      values.mobile ? 'mobile' : 'desktop',
    ].join('-')
    const save = (suffix, data) => writeFile(join(out, key + suffix), data, { flag: 'wx' })
    await page.selectOption('#preset', name)
    for (let i = 0; i < Math.abs(zoom); i++) await page.keyboard.press(zoom > 0 ? '=' : '-')
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save').click()])
    const data = await readFile(await download.path())
    const image = await pixels(data)
    await save('.png', data)
    if (values.baseline) await compare(key + '.png', image)
    await page.keyboard.press('Tab')
    assert(await page.locator('body').evaluate((body) => body.classList.contains('hud-hidden')))
    await page.keyboard.press('Tab')
    await page.locator('#photo').waitFor({ state: 'visible' })
    await save('-ui.png', await page.screenshot())
    console.log('Saved', join(out, key + '.png'))
  }
  await page.keyboard.press('Backspace')
  await page.locator('#collection').waitFor({ state: 'visible' })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
