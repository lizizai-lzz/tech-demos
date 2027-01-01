export type AspectRatio = "16:9" | "9:16"

export type TemplateParams = {
  title: string
  subtitle: string
  primaryColor: string
  accentColor: string
  /** 0.75 ~ 1.5，影响 GSAP 时间轴整体节奏 */
  pace: number
}

export type TemplateDefinition = {
  id: string
  name: string
  description: string
  aspect: AspectRatio
  duration: number
  defaultParams: TemplateParams
  build: (params: TemplateParams) => string
}

export const DEFAULT_TEMPLATE_PARAMS: TemplateParams = {
  title: "",
  subtitle: "",
  primaryColor: "#3b82f6",
  accentColor: "#22d3ee",
  pace: 1,
}