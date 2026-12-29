import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { SAMPLES, type SampleId } from "@/data/samples";
import { ruleLabelZh, SEVERITY_ZH } from "@/lib/rule-zh";
import { cn } from "@/lib/utils";
import { Stethoscope } from "lucide-react";

function severityVariant(sev: string): "destructive" | "default" | "secondary" {
  if (sev === "critical") return "destructive";
  if (sev === "noticeable") return "default";
  return "secondary";
}

export default function App() {
  const [sampleId, setSampleId] = useState<SampleId>("dashboard");
  const [showAfter, setShowAfter] = useState(false);
  const [showSource, setShowSource] = useState(false);

  const sample = useMemo(
    () => SAMPLES.find((s) => s.id === sampleId) ?? SAMPLES[0],
    [sampleId],
  );
  const Preview = showAfter ? sample.After : sample.Before;
  const counts = sample.report.counts ?? {
    total: sample.report.findings.length,
    critical: 0,
    noticeable: 0,
    minor: 0,
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Stethoscope className="mt-0.5 size-6 text-muted-foreground" aria-hidden />
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Unslop 诊室</h1>
              <p className="text-sm text-muted-foreground max-w-xl">
                空跑演示：用官方 <code className="text-xs">unslop-anything@3.2.0</code> 规则扫描预置样板，不接大模型、不自动改码。
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <Button
                key={s.id}
                type="button"
                size="sm"
                variant={s.id === sampleId ? "default" : "outline"}
                onClick={() => {
                  setSampleId(s.id);
                  setShowAfter(false);
                }}
              >
                {s.title}
              </Button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[1fr_340px]">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-medium">{sample.title}</h2>
              <p className="text-sm text-muted-foreground">{sample.tagline}</p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <span className={cn(!showAfter && "font-medium")}>治疗前</span>
              <Switch
                checked={showAfter}
                onCheckedChange={setShowAfter}
                aria-label="切换治疗前后对照"
              />
              <span className={cn(showAfter && "font-medium")}>治疗后</span>
            </label>
          </div>

          {showAfter && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              <strong>手写对照：</strong>右侧「治疗后」界面由作者人工编写，用于展示去 AI 味方向，<em>不是</em>官方 <code>treat</code> 或大模型自动修复结果。
            </p>
          )}

          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-sm">
                {showAfter ? "治疗后预览" : "治疗前预览"}
              </CardTitle>
              <CardDescription>样板界面刻意做成典型 AI slop 或手写对照。</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="preview-stage max-h-[520px] overflow-auto">
                <Preview />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm">供检测器扫描的源码</CardTitle>
              <Button type="button" size="sm" variant="ghost" onClick={() => setShowSource((v) => !v)}>
                {showSource ? "收起" : "展开"}
              </Button>
            </CardHeader>
            {showSource && (
              <CardContent>
                <pre className="max-h-64 overflow-auto rounded-lg bg-muted/60 p-3 text-xs leading-relaxed">
                  <code>{sample.beforeSource}</code>
                </pre>
              </CardContent>
            )}
          </Card>
        </section>

        <aside className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">诊断报告（官方 JSON）</CardTitle>
              <CardDescription>
                由 <code className="text-xs">bunx unslop-anything detect --json</code> 对「治疗前」源码生成。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!showAfter ? (
                <>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">共 {counts.total} 条命中</Badge>
                    {counts.noticeable > 0 && (
                      <Badge>明显 {counts.noticeable}</Badge>
                    )}
                    {counts.minor > 0 && (
                      <Badge variant="secondary">轻微 {counts.minor}</Badge>
                    )}
                  </div>
                  <ul className="max-h-[420px] space-y-2 overflow-auto text-sm">
                    {sample.report.findings.map((f, i) => (
                      <li
                        key={`${f.rule}-${f.line}-${i}`}
                        className="rounded-lg border border-border p-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={severityVariant(f.severity)} className="font-mono text-[10px]">
                            {f.rule}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {SEVERITY_ZH[f.severity] ?? f.severity} · 第 {f.line} 行
                          </span>
                        </div>
                        <p className="mt-1 font-medium">{ruleLabelZh(f.rule, f.message)}</p>
                        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{f.snippet}</p>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  切换到「治疗前」可查看官方检测命中。治疗后为手写对照，检测针对治疗前源码。
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">本 demo 边界</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>无 LLM、无后端、不扫描你本机任意仓库。</p>
              <p>
                上游：
                <a
                  className="underline ml-1"
                  href="https://github.com/erkamyaman/unslop-anything"
                  target="_blank"
                  rel="noreferrer"
                >
                  erkamyaman/unslop-anything
                </a>
              </p>
            </CardContent>
          </Card>
        </aside>
      </main>
    </div>
  );
}