import type { TemplateDefinition, TemplateParams } from "../template-types.ts"
import { buildAiIntroTemplate } from "./ai-intro.ts"
import { buildDataGrowthTemplate } from "./data-growth.ts"
import { buildVerticalQuoteTemplate } from "./vertical-quote.ts"

export const TEMPLATES: TemplateDefinition[] = [
  {
    id: "ai-intro-16x9",
    name: "AI 科普标题开场",
    description: "横屏 16:9 · 几何动效 + 逐字标题 + 章节卡片",
    aspect: "16:9",
    duration: 8,
    defaultParams: {
      title: "AI 如何让视频制作像写网页一样简单",
      subtitle: "HyperFrames · HTML 即时间轴",
      primaryColor: "#3b82f6",
      accentColor: "#22d3ee",
      pace: 1,
    },
    build: buildAiIntroTemplate,
  },
  {
    id: "data-growth-16x9",
    name: "数据增长动态卡片",
    description: "横屏 16:9 · 指标计数 + 柱状对比 + 字幕条",
    aspect: "16:9",
    duration: 9,
    defaultParams: {
      title: "核心指标季度增长",
      subtitle: "活跃用户 +128% · 留存率 76%",
      primaryColor: "#6366f1",
      accentColor: "#a78bfa",
      pace: 1,
    },
    build: buildDataGrowthTemplate,
  },
  {
    id: "quote-9x16",
    name: "竖屏知识金句卡",
    description: "竖屏 9:16 · 金句高亮 + 底部进度条",
    aspect: "9:16",
    duration: 7,
    defaultParams: {
      title: "用 HTML 描述时间轴",
      subtitle: "改一行代码，画面立刻更新",
      primaryColor: "#ec4899",
      accentColor: "#f472b6",
      pace: 1,
    },
    build: buildVerticalQuoteTemplate,
  },
]

export function getTemplateById(id: string): TemplateDefinition | undefined {
  return TEMPLATES.find((t) => t.id === id)
}

export function buildTemplateHtml(
  templateId: string,
  params: TemplateParams,
): string {
  const def = getTemplateById(templateId)
  if (!def) {
    throw new Error(`未知模板: ${templateId}`)
  }
  return def.build(params)
}

export function inferTemplateIdFromHtml(html: string): string | null {
  const match = TEMPLATES.find((t) => {
    try {
      return t.build(t.defaultParams) === html
    } catch {
      return false
    }
  })
  return match?.id ?? null
}