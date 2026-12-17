import { describe, expect, test } from "bun:test";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const { scan } = require("unslop-anything/skills/unslop-anything/scripts/detect.js");

const root = path.join(import.meta.dir, "..");

function rulesIn(fixtureRel: string): Set<string> {
  const file = path.join(root, fixtureRel);
  const result = scan([file], { platform: "web" });
  return new Set(result.findings.map((f: { rule: string }) => f.rule));
}

describe("unslop-anything@3.2.0 预置样板", () => {
  test("紫渐变仪表盘命中核心 slop 规则", () => {
    const rules = rulesIn("fixtures/dashboard/before.tsx");
    expect(rules.has("slop-gradient")).toBe(true);
    expect(rules.has("gradient-text")).toBe(true);
    expect(rules.has("sparkle-icon")).toBe(true);
    expect(rules.has("invented-stat")).toBe(true);
    expect(rules.has("status-dot")).toBe(true);
  });

  test("卡片首页命中嵌套卡片与营销文案", () => {
    const rules = rulesIn("fixtures/home/before.tsx");
    expect(rules.has("nested-cards")).toBe(true);
    expect(rules.has("buzzword-copy")).toBe(true);
    expect(rules.has("welcome-back")).toBe(true);
  });

  test("落地页命中渐变与社会证明", () => {
    const rules = rulesIn("fixtures/landing/before.tsx");
    expect(rules.has("slop-gradient")).toBe(true);
    expect(rules.has("unverified-claim")).toBe(true);
    expect(rules.has("gradient-text")).toBe(true);
  });

  test("手写治疗后对照应无命中或显著更少", () => {
    const before = scan([path.join(root, "fixtures/dashboard/before.tsx")], {
      platform: "web",
    }).findings.length;
    const after = scan([path.join(root, "fixtures/dashboard/after.tsx")], {
      platform: "web",
    }).findings.length;
    expect(after).toBeLessThan(before);
    expect(after).toBe(0);
  });
});