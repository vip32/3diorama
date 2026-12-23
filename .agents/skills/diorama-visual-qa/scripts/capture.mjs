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
    trace: { type: 'boolean' },
    agx: { type: 'boolean' },
    resolution: { type: 'string', default: '1920' },
    relief: { type: 'string' },
    film: { type: 'string' },
    archive: { type: 'string' },
    raking: { type: 'boolean' },
    'cancel-on-back': { type: 'boolean' },
    ratio: { type: 'string', default: '16:9' },
    zoom: { type: 'string', default: '0' },
  },
})
assert(out && /^[a-z0-9-]+$/.test(id ?? ''), 'Expected OUTPUT_DIRECTORY MODEL [VIEW ...]')
if (!views.length) views.push('formation')
const zoom = Number(values.zoom)
assert(Number.isInteger(zoom) && Math.abs(zoom) <= 30, 'Use an integer zoom step count from -30 to 30')
assert(['16:9', '3:2', '4:3', '1:1', '4:5'].includes(values.ratio), 'Unknown crop')
const [w, h] = values.ratio.split(':').map(Number)
assert(['1920', '2560', '3840'].includes(values.resolution), 'Expected 1920, 2560 or 3840')
const size = [w, h].map((n) => Math.round((Number(values.resolution) * n) / Math.max(w, h)))
const relief = values.relief === undefined ? undefined : Number(values.relief)
const archive = values.archive === undefined ? undefined : Number(values.archive)
if (archive !== undefined)
  assert(values.archive.trim() && Number.isInteger(archive) && archive >= 0 && archive <= 100, 'Use 0–100%')
if (relief !== undefined)
  assert(values.relief.trim() && relief >= 0 && relief <= 200 && relief % 5 === 0, 'Use 0–200 in steps of 5')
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
  page.setDefaultTimeout(values.trace ? 360000 : 120000)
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
  await page.locator('#dock').waitFor({ state: 'visible' })
  // Controls live on tabs. Show the tab before clicking its buttons.
  const tab = (name) => page.locator('#tab-' + name).click()
  await tab('photo')
  await page.getByRole('button', { name: values.ratio, exact: true }).click()
  if (values.trace) {
    assert(
      await page.locator('#renderChoice').isVisible(),
      'Path tracing requires hardware acceleration and floating-point colour buffers',
    )
    await page.locator('#renderMode button[data-value="path"]').click()
  }
  // Selecting Path traced resets the resolution to HD.
  await page.locator('#quality button[data-value="' + values.resolution + '"]').click()
  if (values.agx) {
    await tab('look')
    await page.locator('#tone button[data-value="AgX"]').click()
  }
  if (values.film !== undefined) {
    await tab('look')
    const styles = await page.locator('[data-film]').evaluateAll((items) => items.map((o) => o.dataset.film))
    assert(styles.includes(values.film), 'Available films: ' + styles.join(', '))
    await page.locator('[data-film="' + values.film + '"]').click()
  }
  if (archive !== undefined)
    await page.locator('#archiveCondition').evaluate((input, age) => {
      input.value = String(age / 100)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }, archive)
  const available = await page
    .locator('#views button[data-view]:enabled')
    .evaluateAll((buttons) => buttons.map((b) => b.dataset.view))
  for (const name of views)
    assert(available.includes(name) && /^\w+$/.test(name), 'Available views: ' + available.join(', '))
  await mkdir(out, { recursive: true })
  const gpu = await page
    .locator('#viewer canvas')
    .first()
    .evaluate((canvas) => {
      const gl = canvas.getContext('webgl2')
      const info = gl?.getExtension('WEBGL_debug_renderer_info')
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unreported'
    })
  console.log('Chromium', browser.version(), viewport, 'photo size', size, gpu)
  async function settled() {
    // Wait through the orbit debounce and the last progressive pair. Use
    // animation frames to allow queued resize and view changes to submit.
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
    await page.waitForFunction(
      () => !document.querySelector('canvas[data-interactive]') && document.body.dataset.refining !== 'true',
    )
  }
  for (const name of views) {
    const key = [
      id,
      name,
      values.ratio.replace(':', 'x'),
      'z' + zoom,
      values.mobile ? 'mobile' : 'desktop',
    ].join('-')
    const save = (suffix, data) => writeFile(join(out, key + suffix), data, { flag: 'wx' })
    const start = performance.now()
    await tab('photo')
    await page.locator('#views button[data-view="' + name + '"]').click()
    if (values.raking || relief !== undefined) {
      await page.evaluate(
        ({ raking, relief }) => {
          function slider(id, value) {
            const input = document.getElementById(id)
            input.value = String(value)
            input.dispatchEvent(new Event('input', { bubbles: true }))
          }
          if (raking) {
            document.querySelector('#weather button').click()
            // The time control is a sun arc. Step it from the start of the day.
            const arc = document.getElementById('sunArc')
            arc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
            while (Number(arc.getAttribute('aria-valuenow')) < 18.75 - 1e-6)
              arc.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
            slider('azimuth', 110)
            slider('bank', 4)
            if (!document.getElementById('dive').closest('.ctl').hidden) slider('dive', 0)
            slider('lens', 110)
          }
          if (relief !== undefined) slider('panelRelief', relief / 100)
        },
        { raking: values.raking, relief },
      )
      if (!values.film) {
        await tab('look')
        await page.locator('[data-film="off"]').click()
      }
    }
    for (let i = 0; i < Math.abs(zoom); i++) await page.keyboard.press(zoom > 0 ? '=' : '-')
    await settled()
    const ready = performance.now()
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save').click()])
    const data = await readFile(await download.path())
    console.log(
      name,
      'settle',
      Math.round(ready - start) + ' ms',
      'export',
      Math.round(performance.now() - ready) + ' ms',
    )
    const image = await pixels(data)
    await save('.png', data)
    if (values.baseline) await compare(key + '.png', image)
    await page.keyboard.press('Tab')
    assert(await page.locator('body').evaluate((body) => body.classList.contains('hud-hidden')))
    await page.keyboard.press('Tab')
    await page.locator('#dock').waitFor({ state: 'visible' })
    await settled()
    await save('-ui.png', await page.screenshot())
    console.log('Saved', join(out, key + '.png'))
  }
  let staleDownload = false
  if (values['cancel-on-back']) {
    page.on('download', () => {
      staleDownload = true
    })
    await page.locator('#save').click()
    await page.locator('#save[aria-busy="true"]').waitFor()
  }
  await page.keyboard.press('Backspace')
  await page.locator('#collection').waitFor({ state: 'visible' })
  if (values['cancel-on-back']) {
    await page.locator('#save[aria-busy]').waitFor({ state: 'detached' })
    assert.equal(await page.locator('#toast').textContent(), 'Photo cancelled')
    assert.equal(staleDownload, false, 'Unexpected download after leaving the aircraft')
    assert(await page.locator('#save').isEnabled())
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
