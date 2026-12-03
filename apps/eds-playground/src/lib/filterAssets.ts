import type { Asset, AssetStatus, AssetType } from "../data/assets";

export type AssetFilter = {
  query: string;
  type: AssetType | "全部";
  status: AssetStatus | "全部";
};

/** 按关键词、类型、状态过滤素材列表（纯函数，供 UI 与单测复用）。 */
export function filterAssets(assets: Asset[], filter: AssetFilter): Asset[] {
  const q = filter.query.trim().toLowerCase();
  return assets.filter((asset) => {
    if (filter.type !== "全部" && asset.type !== filter.type) return false;
    if (filter.status !== "全部" && asset.status !== filter.status) return false;
    if (q && !asset.name.toLowerCase().includes(q)) return false;
    return true;
  });
}