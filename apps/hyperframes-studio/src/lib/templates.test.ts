import { describe, expect, it } from "bun:test"
import { buildTemplateHtml, TEMPLATES } from "./templates/index.ts"
import { lintCompositionHtml, evaluateRenderGate } from "./lint-workbench.ts"

describe("内置 HyperFrames 模板", () => {
  it.each(TEMPLATES.map((t) => [t.id, t]))(
    "%s 应通过 lint 且无渲染阻断",
    async (id, template) => {
      const html = buildTemplateHtml(id as string, template.defaultParams)
      expect(html.includes("cdn.jsdelivr.net")).toBe(false)
      expect(html.includes("fonts.googleapis")).toBe(false)
      const result = await lintCompositionHtml(html)
      expect(result.errorCount).toBe(0)
      expect(evaluateRenderGate(result).blocked).toBe(false)
    },
  )
})

describe("buildTemplateHtml", () => {
  it("注入自定义标题", () => {
    const def = TEMPLATES[0]!
    const html = buildTemplateHtml(def.id, {
      ...def.defaultParams,
      title: "测试标题独一无二",
    })
    expect(html).toContain("<span>测</span><span>试</span>")
  })
})