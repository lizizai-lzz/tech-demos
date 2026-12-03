import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

mkdirSync("/opt/cursor/artifacts", { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await page.screenshot({ path: "/opt/cursor/artifacts/unslop_clinic_dashboard.png", fullPage: true });

await page.getByRole("button", { name: "卡片堆叠首页" }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: "/opt/cursor/artifacts/unslop_clinic_home.png", fullPage: true });

const toggle = page.getByRole("switch", { name: "切换治疗前后对照" });
await toggle.click();
await page.waitForTimeout(400);
await page.screenshot({ path: "/opt/cursor/artifacts/unslop_clinic_after.png", fullPage: true });

await toggle.click();
await page.getByRole("button", { name: "营销落地页" }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: "/opt/cursor/artifacts/unslop_clinic_landing.png", fullPage: true });

await browser.close();
console.log("screenshots ok");