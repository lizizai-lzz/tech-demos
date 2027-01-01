import {
  lintHyperframeHtml,
  shouldBlockRender,
  type HyperframeLintResult,
} from "@hyperframes/lint/browser"

export type RenderGate = {
  blocked: boolean
  label: "可渲染" | "有告警" | "已阻断"
  summary: string
}

export async function lintCompositionHtml(
  html: string,
): Promise<HyperframeLintResult> {
  return lintHyperframeHtml(html, {
    host: "cli",
    filePath: "index.html",
  })
}

export function evaluateRenderGate(result: HyperframeLintResult): RenderGate {
  const blocked = shouldBlockRender(
    true,
    false,
    result.errorCount,
    result.warningCount,
  )
  if (blocked) {
    return {
      blocked: true,
      label: "已阻断",
      summary: `${result.errorCount} 个错误${result.warningCount ? `、${result.warningCount} 个警告` : ""}`,
    }
  }
  if (result.warningCount > 0) {
    return {
      blocked: false,
      label: "有告警",
      summary: `${result.warningCount} 个警告，可继续预览`,
    }
  }
  return {
    blocked: false,
    label: "可渲染",
    summary: "校验通过，可安全预览",
  }
}