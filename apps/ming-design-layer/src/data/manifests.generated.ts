/* 由 scripts/generate-samples.ts 生成，请勿手改 */
import type { SampleManifest } from './types'

export const GENERATED_MANIFESTS: SampleManifest[] = [
  {
    "id": "design-poster",
    "mode": "design",
    "title": "海报排版拆层",
    "description": "一般设计拆层：背景、装饰、标题、主体",
    "width": 480,
    "height": 360,
    "original": "original.png",
    "layers": [
      {
        "id": "bg",
        "name": "背景",
        "file": "01-background.png",
        "defaultVisible": true
      },
      {
        "id": "orn",
        "name": "装饰",
        "file": "02-ornaments.png",
        "defaultVisible": true
      },
      {
        "id": "title",
        "name": "标题区",
        "file": "03-title.png",
        "defaultVisible": true
      },
      {
        "id": "subj",
        "name": "主体",
        "file": "04-subject.png",
        "defaultVisible": true
      }
    ]
  },
  {
    "id": "character-rig",
    "mode": "character",
    "title": "角色绑定拆层",
    "description": "按语义与遮挡顺序：背景 → 阴影 → 肢体 → 服装 → 五官 → 头发 → 头饰",
    "width": 480,
    "height": 480,
    "original": "original.png",
    "layers": [
      {
        "id": "bg",
        "name": "背景",
        "file": "01-background.png",
        "defaultVisible": true
      },
      {
        "id": "shadow",
        "name": "脚下阴影",
        "file": "02-shadow.png",
        "defaultVisible": true
      },
      {
        "id": "legs",
        "name": "腿部",
        "file": "03-legs.png",
        "defaultVisible": true
      },
      {
        "id": "garment",
        "name": "服装",
        "file": "04-garment.png",
        "defaultVisible": true
      },
      {
        "id": "arm-l",
        "name": "左臂",
        "file": "05-arm-left.png",
        "defaultVisible": true
      },
      {
        "id": "arm-r",
        "name": "右臂",
        "file": "06-arm-right.png",
        "defaultVisible": true
      },
      {
        "id": "face",
        "name": "五官",
        "file": "07-face.png",
        "defaultVisible": true
      },
      {
        "id": "hair",
        "name": "头发",
        "file": "08-hair.png",
        "defaultVisible": true
      },
      {
        "id": "hat",
        "name": "头饰",
        "file": "09-headwear.png",
        "defaultVisible": true
      }
    ]
  },
  {
    "id": "bbox-scene",
    "mode": "bbox",
    "title": "框选提取（0–999 xyxy）",
    "description": "点选预置归一化框，展示预计算的 RGBA 提取层",
    "width": 480,
    "height": 360,
    "original": "original.png",
    "layers": [
      {
        "id": "bg",
        "name": "背景",
        "file": "01-background.png",
        "defaultVisible": true
      },
      {
        "id": "plant",
        "name": "绿植",
        "file": "02-plant.png",
        "defaultVisible": true
      },
      {
        "id": "lamp",
        "name": "台灯（全场景）",
        "file": "03-lamp.png",
        "defaultVisible": true
      },
      {
        "id": "mug",
        "name": "马克杯（全场景）",
        "file": "04-mug.png",
        "defaultVisible": true
      },
      {
        "id": "extract-lamp",
        "name": "提取 · 台灯",
        "file": "extract-lamp.png",
        "defaultVisible": false
      },
      {
        "id": "extract-mug",
        "name": "提取 · 马克杯",
        "file": "extract-mug.png",
        "defaultVisible": false
      }
    ],
    "bboxes": [
      {
        "id": "lamp",
        "label": "台灯",
        "xyxy": [
          400,
          260,
          610,
          860
        ],
        "extractLayerId": "extract-lamp",
        "hideLayerIds": [
          "lamp"
        ]
      },
      {
        "id": "mug",
        "label": "马克杯",
        "xyxy": [
          700,
          560,
          870,
          820
        ],
        "extractLayerId": "extract-mug",
        "hideLayerIds": [
          "mug"
        ]
      }
    ]
  }
] as SampleManifest[]
