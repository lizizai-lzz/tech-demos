/**
 * 仅录制浏览器视口（无桌面），用于 PR 验收截图与视频。
 * 用法：先 bun run dev，再 bun scripts/capture-pr-media.mjs
 */
import { chromium } from 'playwright'
import { mkdir, readdir, rename, copyFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const log = (msg) => console.log(`[capture] ${msg}`)
const base = process.env.DEMO_URL ?? 'http://127.0.0.1:5173'
const artifactDir = '/opt/cursor/artifacts'
await mkdir(artifactDir, { recursive: true })

log('launch browser')
const browser = await chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--enable-unsafe-swiftshader',
  ],
})
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: artifactDir, size: { width: 1280, height: 800 } },
  locale: 'zh-CN',
})
const page = await context.newPage()

log('goto')
await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90_000 })
await page.waitForSelector('.sim-canvas canvas', { timeout: 60_000, state: 'visible' })
await page.waitForTimeout(6000)

log('cloth screenshot')
await page.screenshot({
  path: join(artifactDir, 'nedo_web_sim_cloth_screenshot.png'),
})

async function dragOnCanvas(dx = 0, dy = -40) {
  const canvas = page.locator('.sim-canvas canvas').first()
  const box = await canvas.boundingBox()
  if (!box) throw new Error('canvas box missing')
  const cx = box.x + box.width * 0.52
  const cy = box.y + box.height * 0.42
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.mouse.move(cx + dx, cy + dy, { steps: 16 })
  await page.waitForTimeout(600)
  await page.mouse.up()
}

async function openSelectBySection(sectionLabel, optionText) {
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)
  const row = page.locator('aside .space-y-2', {
    has: page.getByText(sectionLabel, { exact: true }),
  })
  await row.locator('[data-slot="select-trigger"]').click({ noWaitAfter: true })
  const menu = page.locator('[data-slot="select-content"][data-open]')
  await menu.waitFor({ state: 'visible', timeout: 15_000 })
  await menu
    .locator('[data-slot="select-item"]', { hasText: optionText })
    .click({ force: true, timeout: 15_000, noWaitAfter: true })
  await page.waitForTimeout(400)
}

log('cloth settle + drag')
await page.waitForTimeout(1500)
await dragOnCanvas(55, -30)

log('material silk')
await openSelectBySection('布料材质', '丝绸')
await page.waitForTimeout(1200)
await dragOnCanvas(-45, 25)

log('switch soft scene')
await openSelectBySection('场景', '软体果冻')
await page.waitForTimeout(2500)
log('soft screenshot')
await page.screenshot({
  path: join(artifactDir, 'nedo_web_sim_soft_screenshot.png'),
})
await dragOnCanvas(30, -20)

log('reset')
await page.getByRole('button', { name: '重置模拟' }).click({ noWaitAfter: true })
await page.waitForTimeout(1500)

log('close context (encode video)')
await context.close()
await browser.close()

const files = await readdir(artifactDir)
const webm = files.find((f) => f.endsWith('.webm'))
const webmPath = webm ? join(artifactDir, webm) : null
const mp4Path = join(artifactDir, 'nedo_web_sim_demo.mp4')
if (webmPath) {
  log('ffmpeg mp4')
  try {
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        webmPath,
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        mp4Path,
      ],
      { stdio: 'inherit' },
    )
  } catch {
    await rename(webmPath, join(artifactDir, 'nedo_web_sim_demo.webm'))
    log('ffmpeg failed, kept webm')
  }
}

await copyFile(
  join(artifactDir, 'nedo_web_sim_cloth_screenshot.png'),
  join(artifactDir, 'nedo_web_sim_screenshot.png'),
)
log('done')