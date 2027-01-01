import type { ReactNode } from "react"
import type { HyperframeLintResult } from "@hyperframes/lint/browser"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { RenderGate } from "@/lib/lint-workbench"
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react"

type LintPanelProps = {
  result: HyperframeLintResult
  gate: RenderGate
  pending: boolean
}

export function LintPanel({ result, gate, pending }: LintPanelProps) {
  const badgeVariant =
    gate.label === "已阻断"
      ? "destructive"
      : gate.label === "有告警"
        ? "secondary"
        : "default"

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <PanelTitle
          icon={pending ? Loader2 : gate.blocked ? AlertCircle : CheckCircle2}
          spin={pending}
        >
          实时体检
        </PanelTitle>
        <Badge variant={badgeVariant}>{gate.label}</Badge>
      </div>
      <p className="text-muted-foreground text-xs">{gate.summary}</p>
      <ScrollArea className="min-h-0 flex-1 rounded-md border p-2">
        <ul className="space-y-2 text-xs">
          {result.findings.length === 0 ? (
            <li className="text-muted-foreground">暂无问题</li>
          ) : (
            result.findings.map((finding, index) => (
              <li
                key={`${finding.code}-${index}`}
                className="border-border/60 border-b pb-2 last:border-0"
              >
                <div className="flex items-center gap-2 font-medium">
                  <Badge
                    variant={
                      finding.severity === "error"
                        ? "destructive"
                        : finding.severity === "warning"
                          ? "secondary"
                          : "outline"
                    }
                    className="text-[10px]"
                  >
                    {finding.severity}
                  </Badge>
                  <code className="text-[10px]">{finding.code}</code>
                </div>
                <p className="mt-1 leading-relaxed">{finding.message}</p>
                {finding.fixHint ? (
                  <p className="text-muted-foreground mt-1">{finding.fixHint}</p>
                ) : null}
              </li>
            ))
          )}
        </ul>
      </ScrollArea>
    </div>
  )
}

function PanelTitle({
  children,
  icon: Icon,
  spin,
}: {
  children: ReactNode
  icon: React.ComponentType<{ className?: string }>
  spin?: boolean
}) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-semibold">
      <Icon
        className={`text-muted-foreground size-4 ${spin ? "animate-spin" : ""}`}
      />
      {children}
    </h3>
  )
}