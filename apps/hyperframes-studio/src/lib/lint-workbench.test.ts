import { describe, expect, it } from "bun:test"
import { evaluateRenderGate } from "./lint-workbench.ts"
import type { HyperframeLintResult } from "@hyperframes/lint/browser"

function makeResult(
  partial: Partial<HyperframeLintResult>,
): HyperframeLintResult {
  return {
    ok: partial.ok ?? true,
    errorCount: partial.errorCount ?? 0,
    warningCount: partial.warningCount ?? 0,
    infoCount: partial.infoCount ?? 0,
    findings: partial.findings ?? [],
  }
}

describe("evaluateRenderGate", () => {
  it("无问题时标记可渲染", () => {
    const gate = evaluateRenderGate(makeResult({}))
    expect(gate.blocked).toBe(false)
    expect(gate.label).toBe("可渲染")
  })

  it("存在错误时阻断渲染", () => {
    const gate = evaluateRenderGate(
      makeResult({ errorCount: 1, ok: false }),
    )
    expect(gate.blocked).toBe(true)
    expect(gate.label).toBe("已阻断")
  })

  it("仅有警告时可预览", () => {
    const gate = evaluateRenderGate(
      makeResult({ warningCount: 2, errorCount: 0 }),
    )
    expect(gate.blocked).toBe(false)
    expect(gate.label).toBe("有告警")
  })
})