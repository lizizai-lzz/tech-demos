import { chromium } from 'playwright'
import { mkdir, copyFile, readdir } from 'node:fs/promises'
import path from 'node:path'

const BASE = process.env.DEMO_URL ?? 'http://127.0.0.1:5173'
const ARTIFACTS = '/opt/cursor/artifacts'

await mkdir(ARTIFACTS, { recursive: true })

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1400, height: 900 },
  recordVideo: { dir: ARTIFACTS, size: { width: 1400, height: 900 } },
})
const page = await context.newPage()

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

await page.goto(BASE, { waitUntil: 'networkidle' })
await sleep(800)

await page.screenshot({
  path: path.join(ARTIFACTS, 'medgemma-2-workbench.png'),
  fullPage: true,
})

const caseButtons = [
  /病历检索路径/,
  /临床计算路径/,
  /依据引用路径/,
]

for (const pattern of caseButtons) {
  await page.getByRole('button', { name: pattern }).click()
  await sleep(500)
  await page.getByRole('button', { name: '播放全部' }).click()
  await sleep(1200)
}

await page.getByRole('button', { name: /依据引用路径/ }).click()
await sleep(400)
await page.getByRole('button', { name: '播放全部' }).click()
await sleep(800)
await page.getByRole('button', { name: /引用 c1/ }).first().click()
await sleep(1200)

await page.getByRole('button', { name: /26B MoE/ }).click()
await sleep(400)
await page.getByRole('button', { name: /病历检索路径/ }).click()
await page.getByRole('button', { name: '播放全部' }).click()
await sleep(1500)

await page.getByRole('button', { name: /E4B/ }).click()
await sleep(600)

const video = page.video()
await context.close()
await browser.close()

if (video) {
  const webmPath = await video.path()
  const dest = path.join(ARTIFACTS, 'medgemma-2-demo-walkthrough.webm')
  await copyFile(webmPath, dest)
  console.log('video:', dest)
}
console.log('screenshot:', path.join(ARTIFACTS, 'medgemma-2-workbench.png'))