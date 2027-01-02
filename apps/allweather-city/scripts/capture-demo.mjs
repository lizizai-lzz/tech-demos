import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const outDir = '/opt/cursor/artifacts'
const base = 'http://127.0.0.1:5178/'

await mkdir(outDir, { recursive: true })

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
await page.goto(base, { waitUntil: 'networkidle', timeout: 120000 })

// 等天空与城市就绪（HUD 风速出现）
await page.waitForFunction(
  () => document.body.innerText.includes('m/s') && !document.body.innerText.includes('正在加载'),
  { timeout: 120000 },
)
await page.waitForTimeout(2500)

await page.screenshot({ path: path.join(outDir, 'allweather_city_clear.png'), type: 'png' })

const videoDir = path.join(outDir, 'pw-video-' + Date.now())
await browser.close()

const browser2 = await chromium.launch({ headless: true })
const ctx = await browser2.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } },
})
const page2 = await ctx.newPage()
await page2.goto(base, { waitUntil: 'networkidle', timeout: 120000 })
await page2.waitForFunction(
  () => document.body.innerText.includes('m/s') && !document.body.innerText.includes('正在加载'),
  { timeout: 120000 },
)
await page2.waitForTimeout(2000)

// 晴/少云 -> 雨 -> 雪 -> 风暴锋面
async function choosePreset(label) {
  const weatherLabel = page2.locator('text=天气预设').first()
  await weatherLabel.scrollIntoViewIfNeeded()
  const card = page2.locator('[data-slot="card"]').last()
  const trigger = card.locator('button').filter({ hasText: /晴|少云|多云|雨|雪|雾|风暴/ }).first()
  await trigger.click()
  await page2.getByRole('option', { name: label }).click()
}

await choosePreset('少云')
await page2.waitForTimeout(5000)
await choosePreset('雨')
await page2.waitForTimeout(6000)
await choosePreset('雪')
await page2.waitForTimeout(5000)
await page2.getByRole('button', { name: /播放风暴锋面/ }).click()
await page2.waitForTimeout(8000)

await ctx.close()
await browser2.close()

import { readdir, copyFile } from 'node:fs/promises'
const files = await readdir(videoDir)
const webm = files.find((f) => f.endsWith('.webm'))
if (webm) {
  await copyFile(path.join(videoDir, webm), path.join(outDir, 'allweather_city_weather_walkthrough.webm'))
  console.log('video', path.join(outDir, 'allweather_city_weather_walkthrough.webm'))
}
console.log('screenshot', path.join(outDir, 'allweather_city_clear.png'))