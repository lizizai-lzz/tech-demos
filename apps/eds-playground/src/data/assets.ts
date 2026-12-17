export type AssetStatus = "草稿" | "已发布" | "已归档";
export type AssetType = "纹理" | "模型" | "音频" | "材质";

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  status: AssetStatus;
  updatedAt: string;
  favorited: boolean;
  description: string;
}

export const SEED_ASSETS: Asset[] = [
  {
    id: "a1",
    name: "森林地表纹理 A",
    type: "纹理",
    status: "已发布",
    updatedAt: "2025-11-28T10:15:00Z",
    favorited: true,
    description: "4K 无缝贴图，含法线与粗糙度通道。",
  },
  {
    id: "a2",
    name: "中世纪城门模型",
    type: "模型",
    status: "草稿",
    updatedAt: "2025-11-30T08:42:00Z",
    favorited: false,
    description: "LOD0–LOD2，约 12 万三角面。",
  },
  {
    id: "a3",
    name: "环境风声循环",
    type: "音频",
    status: "已发布",
    updatedAt: "2025-11-25T16:20:00Z",
    favorited: false,
    description: "立体声 WAV，48 kHz，可无缝循环。",
  },
  {
    id: "a4",
    name: "金属划痕材质",
    type: "材质",
    status: "已归档",
    updatedAt: "2025-10-12T09:00:00Z",
    favorited: false,
    description: "基于物理的金属材质实例，含磨损参数。",
  },
  {
    id: "a5",
    name: "角色布料纹理包",
    type: "纹理",
    status: "草稿",
    updatedAt: "2025-12-01T14:05:00Z",
    favorited: false,
    description: "多套布料织法与污渍变体。",
  },
  {
    id: "a6",
    name: "载具引擎音效",
    type: "音频",
    status: "已发布",
    updatedAt: "2025-11-18T11:30:00Z",
    favorited: true,
    description: "分层引擎轰鸣，支持 RPM 混合。",
  },
  {
    id: "a7",
    name: "岩石柱模型集",
    type: "模型",
    status: "已发布",
    updatedAt: "2025-11-22T07:55:00Z",
    favorited: false,
    description: "模块化石柱，含破坏碎片网格。",
  },
  {
    id: "a8",
    name: "全息 UI 材质",
    type: "材质",
    status: "草稿",
    updatedAt: "2025-11-29T19:12:00Z",
    favorited: false,
    description: "扫描线与噪点动画，适合 HUD 元素。",
  },
];