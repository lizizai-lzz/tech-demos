import { describe, expect, test } from "bun:test";
import {
  normalizeBestOf,
  normalizeSeed,
  normalizeSteps,
  parseDialogueScript,
  parsePauseMarkers,
  validateText,
} from "./validation";

describe("validateText", () => {
  test("拒绝空文本", () => {
    expect(validateText("  ").ok).toBe(false);
  });
  test("接受带停顿的台词", () => {
    const r = validateText('Wait <p:500> okay.');
    expect(r.ok).toBe(true);
  });
});

describe("parsePauseMarkers", () => {
  test("按出现顺序解析", () => {
    const m = parsePauseMarkers("a <p:200> b <p:900> c");
    expect(m.map((x) => x.tag)).toEqual(["<p:200>", "<p:900>"]);
  });
});

describe("normalize", () => {
  test("steps 范围", () => {
    expect(normalizeSteps(3)).toBe(4);
    expect(normalizeSteps(10)).toBe(10);
    expect(normalizeSteps(99)).toBe(64);
  });
  test("best_of 范围", () => {
    expect(normalizeBestOf(0)).toBe(1);
    expect(normalizeBestOf(5)).toBe(4);
  });
  test("seed 整数", () => {
    expect(normalizeSeed(1.7)).toBe(1);
    expect(normalizeSeed(-1)).toBe(0);
  });
});

describe("parseDialogueScript", () => {
  const defaults = { voice: "caramel-2-female" as const, tone: "normal" as const };
  test("纯台词行", () => {
    const r = parseDialogueScript("Hello!\nHi there.", defaults);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.lines).toHaveLength(2);
  });
  test("三列格式", () => {
    const r = parseDialogueScript("caramel-2-male|serious|Stay back.", defaults);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.lines[0]?.voice).toBe("caramel-2-male");
      expect(r.lines[0]?.tone).toBe("serious");
    }
  });
});