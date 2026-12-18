import { useEffect, useState } from "react"
import type { HyperframeLintResult } from "@hyperframes/lint/browser"
import {
  evaluateRenderGate,
  lintCompositionHtml,
  type RenderGate,
} from "@/lib/lint-workbench"

const EMPTY: HyperframeLintResult = {
  ok: true,
  errorCount: 0,
  warningCount: 0,
  infoCount: 0,
  findings: [],
}

export function useDebouncedLint(html: string, delayMs = 400) {
  const [result, setResult] = useState<HyperframeLintResult>(EMPTY)
  const [gate, setGate] = useState<RenderGate>({
    blocked: false,
    label: "可渲染",
    summary: "等待校验…",
  })
  const [pending, setPending] = useState(false)

  useEffect(() => {
    setPending(true)
    const handle = window.setTimeout(() => {
      void lintCompositionHtml(html).then((lintResult) => {
        setResult(lintResult)
        setGate(evaluateRenderGate(lintResult))
        setPending(false)
      })
    }, delayMs)
    return () => window.clearTimeout(handle)
  }, [html, delayMs])

  return { result, gate, pending }
}