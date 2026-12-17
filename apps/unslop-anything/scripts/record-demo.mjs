import { chromium } from "playwright";
import { mkdirSync, renameSync } from "node:fs";
import path from "node:path";

mkdirSync("/opt/cursor/artifacts", { recursive: true });

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: "/tmp/unslop-vid", size: { width: 1280, height: 800 } },
});
const page = await context.newPage();
await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.getByRole("button", { name: "卡片堆叠首页" }).click();
await page.waitForTimeout(1000);
await page.getByRole("switch", { name: "切换治疗前后对照" }).click();
await page.waitForTimeout(1000);
await page.getByRole("switch", { name: "切换治疗前后对照" }).click();
await page.getByRole("button", { name: "营销落地页" }).click();
await page.waitForTimeout(1000);
await page.getByRole("button", { name: "展开" }).click();
await page.waitForTimeout(800);

const video = page.video();
await page.close();
await context.close();
await browser.close();
if (video) {
  const src = await video.path();
  const dest = "/opt/cursor/artifacts/unslop_clinic_demo.mp4";
  try {
    renameSync(src, dest);
  } catch {
    const { copyFileSync, unlinkSync } = await import("node:fs");
    copyFileSync(src, dest);
    unlinkSync(src);
  }
  console.log("video saved", dest);
}