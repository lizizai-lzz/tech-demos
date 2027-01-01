import { chromium } from 'playwright'
import { mkdir, readdir, rename } from 'node:fs/promises'

const base = 'http://127.0.0.1:5173'
const artifactDir = '/opt/cursor/artifacts'
const shotDir = `${artifactDir}/screenshots`
await mkdir(shotDir, { recursive: true })

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({
  viewport: { width: 1400, height: 900 },
  recordVideo: { dir: artifactDir, size: { width: 1400, height: 900 } },
})
const page = await context.newPage()
await page.goto(base, { waitUntil: 'networkidle' })

await page.screenshot({ path: `${shotDir}/pdd-kit-studio-intent.png`, fullPage: true })

await page.getByRole('button', { name: /进入证明对比/ }).click()
await page.waitForTimeout(800)
await page.screenshot({ path: `${shotDir}/pdd-kit-studio-prove.png`, fullPage: true })

const fixBtn = page.getByRole('button', { name: /一键按反例修复/ })
if (await fixBtn.isVisible().catch(() => false)) {
  await fixBtn.click()
  await page.waitForTimeout(600)
}

await page.getByRole('button', { name: /3\. 对抗审查/ }).click()
await page.waitForTimeout(500)
await page.getByRole('button', { name: /4\. PDD 报告/ }).click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${shotDir}/pdd-kit-studio-report.png`, fullPage: true })

await context.close()
await browser.close()

const files = await readdir(artifactDir)
const webm = files.find((f) => f.endsWith('.webm'))
if (webm) {
  await rename(`${artifactDir}/${webm}`, `${artifactDir}/pdd-kit-studio-demo.webm`)
}
console.log('capture done')