import { describe, expect, test } from "bun:test";
import { SEED_ASSETS } from "../data/assets";
import { filterAssets } from "./filterAssets";

describe("filterAssets", () => {
  test("空关键词返回全部（在类型/状态为全部时）", () => {
    const result = filterAssets(SEED_ASSETS, {
      query: "",
      type: "全部",
      status: "全部",
    });
    expect(result.length).toBe(SEED_ASSETS.length);
  });

  test("按名称关键词过滤（不区分大小写）", () => {
    const result = filterAssets(SEED_ASSETS, {
      query: "纹理",
      type: "全部",
      status: "全部",
    });
    expect(result.every((a) => a.name.includes("纹理"))).toBe(true);
    expect(result.length).toBe(2);
  });

  test("组合类型与状态筛选", () => {
    const result = filterAssets(SEED_ASSETS, {
      query: "",
      type: "音频",
      status: "已发布",
    });
    expect(result).toEqual([
      expect.objectContaining({ id: "a3" }),
      expect.objectContaining({ id: "a6" }),
    ]);
  });

  test("无匹配时返回空数组", () => {
    const result = filterAssets(SEED_ASSETS, {
      query: "不存在的关键词 xyz",
      type: "全部",
      status: "全部",
    });
    expect(result).toEqual([]);
  });
});