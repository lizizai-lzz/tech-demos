import { chromium } from 'playwright'
import { copyFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const outDir = '/opt/cursor/artifacts'
mkdirSync(outDir, { recursive: true })
const videoDir = path.join(outDir, 'ming-demo-videos')
mkdirSync(videoDir, { recursive: true })

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: videoDir, size: { width: 1280, height: 800 } },
})
const page = await context.newPage()
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
await page.screenshot({
  path: path.join(outDir, 'ming-design-layer-screenshot.png'),
  fullPage: true,
})

const toggles = page.locator('[data-slot="switch"]')
await toggles.nth(3).click()
await page.waitForTimeout(500)
await toggles.nth(3).click()
await page.waitForTimeout(400)

await page.getByRole('button', { name: '角色绑定拆层' }).click()
await page.waitForTimeout(700)

await page.getByRole('button', { name: '框选提取' }).click()
await page.waitForTimeout(500)
await page.getByRole('button', { name: '台灯' }).click()
await page.waitForTimeout(600)
await page.getByRole('button', { name: '马克杯' }).click()
await page.waitForTimeout(600)

await page.getByRole('button', { name: '一般设计拆层' }).click()
await page.waitForTimeout(400)
const compareBtn = page.getByRole('button', { name: '开启对照' })
if (await compareBtn.isVisible()) await compareBtn.click()
await page.waitForTimeout(300)
await page.locator('input[type="range"]').fill('70')
await page.waitForTimeout(500)

await page.getByRole('button', { name: '导出可见图层 ZIP' }).click()
await page.waitForTimeout(800)

const video = page.video()
await context.close()
await browser.close()

if (video) {
  const src = await video.path()
  const dest = path.join(outDir, 'ming-design-layer-demo.webm')
  copyFileSync(src, dest)
  console.log('screenshot + video saved:', dest)
}