import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const base = process.argv[2] ?? 'http://127.0.0.1:5173/'
const outDir = '/opt/cursor/artifacts'

await mkdir(outDir, { recursive: true })

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-webgl2'],
})
const context = await browser.newContext({
  viewport: { width: 1400, height: 900 },
  recordVideo: { dir: outDir, size: { width: 1400, height: 900 } },
})
const page = await context.newPage()
let webglError = false
page.on('pageerror', (e) => {
  if (String(e).includes('WebGL')) webglError = true
})

await page.goto(base, { waitUntil: 'networkidle', timeout: 60_000 })
await page.waitForTimeout(2500)

const canvas = page.locator('canvas.sections-canvas')
if (await canvas.count() === 0) {
  console.error('FAIL: no canvas (WebGL fallback?)')
  process.exit(1)
}

await page.screenshot({ path: path.join(outDir, 'sections-lab-screenshot.png'), fullPage: false })

// Switch specimen
await page.locator('nav button').first().click()
await page.waitForTimeout(1500)

// Offset slider
const offsetRange = page.locator('footer input[type=range]').first()
await offsetRange.fill('8')
await page.waitForTimeout(1200)

// Click canvas for anatomy pick
const box = await canvas.boundingBox()
if (box) {
  await page.mouse.click(box.x + box.width * 0.55, box.y + box.height * 0.45)
}
await page.waitForTimeout(800)

// Slice map
await page.getByRole('button', { name: /Slice Map/i }).click()
await page.waitForTimeout(1500)

// Macro
await page.getByRole('button', { name: /^Macro$/ }).first().click()
await page.waitForTimeout(3500)

await page.screenshot({ path: path.join(outDir, 'sections-lab-macro.png'), fullPage: false })

await context.close()
await browser.close()

const videos = await import('node:fs/promises').then((fs) =>
  fs.readdir(outDir).then((files) => files.filter((f) => f.endsWith('.webm'))),
)
const latest = videos.sort().pop()
if (latest) {
  const { rename } = await import('node:fs/promises')
  await rename(path.join(outDir, latest), path.join(outDir, 'sections-lab-demo.webm'))
}

console.log('OK: verification complete', webglError ? '(webgl warnings)' : '')