import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Download, Loader2, Mic2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { concatWavUrls, decodeWavPeaks, formatSeconds } from "@/lib/audio";
import {
  TONES,
  VOICES,
  type Tone,
  type Voice,
  normalizeBestOf,
  normalizeSeed,
  normalizeSteps,
  parseDialogueScript,
  validateText,
} from "@/lib/validation";

type Health = {
  status: string;
  device: string;
  voices: string[];
  styles: string[];
};

type GenResult = {
  id: string;
  name: string;
  url: string;
  duration: number;
  elapsed: number;
  text: string;
  voice: string;
  style: string;
  seed: number;
  steps: number;
  best_of: number;
  peaks?: number[];
};

const EXAMPLES = [
  "Hey, um... I'm Caramel. This is actually my voice.",
  'I... I think we should wait <p:500> and see what happens.',
  "<p:200> Okay! <p:500> Let's try a happier line.",
  "Stay serious. This is not a drill.",
] as const;

async function generateOne(body: Record<string, unknown>): Promise<GenResult> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "生成失败");
  const url = `/generations/${data.name}`;
  const peaks = (await decodeWavPeaks(url)).peaks;
  return {
    id: crypto.randomUUID(),
    name: data.name,
    url,
    duration: data.duration,
    elapsed: data.elapsed,
    text: body.text as string,
    voice: body.voice as string,
    style: body.style as string,
    seed: body.seed as number,
    steps: body.steps as number,
    best_of: body.best_of as number,
    peaks,
  };
}

function Waveform({ peaks }: { peaks: number[] }) {
  return (
    <div className="flex h-12 w-full items-end gap-px rounded-md bg-muted/40 px-1 py-1">
      {peaks.map((p, i) => (
        <div
          key={i}
          className="min-w-0 flex-1 rounded-sm bg-primary/70"
          style={{ height: `${Math.max(8, p * 100)}%` }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [healthErr, setHealthErr] = useState<string | null>(null);
  const [tab, setTab] = useState<"single" | "dialogue">("single");

  const [text, setText] = useState<string>(EXAMPLES[0]);
  const [voice, setVoice] = useState<Voice>("caramel-2-female");
  const [tone, setTone] = useState<Tone>("normal");
  const [seed, setSeed] = useState(697);
  const [lockSeed, setLockSeed] = useState(true);
  const [steps, setSteps] = useState(10);
  const [bestOf, setBestOf] = useState(1);

  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<GenResult | null>(null);
  const [history, setHistory] = useState<GenResult[]>([]);

  const [dialogueRaw, setDialogueRaw] = useState(
    "caramel-2-female|happy|Hi there!\ncaramel-2-male|thinking|Hmm... good question.",
  );
  const [dialogueGap, setDialogueGap] = useState(400);
  const [dialogueUrls, setDialogueUrls] = useState<string[]>([]);
  const [dialogueBlobUrl, setDialogueBlobUrl] = useState<string | null>(null);
  const [dialogueProgress, setDialogueProgress] = useState("");

  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const pollHealth = useCallback(async () => {
    try {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error("引擎未就绪");
      setHealth(await res.json());
      setHealthErr(null);
    } catch (e) {
      setHealth(null);
      setHealthErr(e instanceof Error ? e.message : "无法连接引擎");
    }
  }, []);

  useEffect(() => {
    void pollHealth();
    const id = window.setInterval(() => void pollHealth(), 5000);
    return () => clearInterval(id);
  }, [pollHealth]);

  useEffect(() => {
    if (!busy) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    const t0 = performance.now();
    timerRef.current = window.setInterval(() => {
      setElapsed((performance.now() - t0) / 1000);
    }, 200);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [busy]);

  const runGenerate = async () => {
    const v = validateText(text);
    if (!v.ok) {
      setError(v.error);
      return;
    }
    setError(null);
    setBusy(true);
    setElapsed(0);
    try {
      const s = lockSeed ? seed : normalizeSeed(undefined);
      if (!lockSeed) setSeed(s);
      const body = {
        text: v.text,
        voice,
        style: tone,
        steps: normalizeSteps(steps),
        best_of: normalizeBestOf(bestOf),
        seed: normalizeSeed(s),
      };
      const result = await generateOne(body);
      setCurrent(result);
      setHistory((h) => [result, ...h]);
      setTimeout(() => audioRef.current?.play().catch(() => {}), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "生成失败");
    } finally {
      setBusy(false);
    }
  };

  const runDialogue = async () => {
    const parsed = parseDialogueScript(dialogueRaw, { voice, tone });
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setBusy(true);
    setElapsed(0);
    setDialogueUrls([]);
    if (dialogueBlobUrl) URL.revokeObjectURL(dialogueBlobUrl);
    setDialogueBlobUrl(null);
    const urls: string[] = [];
    try {
      for (let i = 0; i < parsed.lines.length; i++) {
        const line = parsed.lines[i]!;
        setDialogueProgress(`第 ${i + 1}/${parsed.lines.length} 行生成中…`);
        const s = normalizeSeed(lockSeed ? seed + i : undefined);
        const result = await generateOne({
          text: line.text,
          voice: line.voice,
          style: line.tone,
          steps: normalizeSteps(steps),
          best_of: normalizeBestOf(bestOf),
          seed: s,
        });
        urls.push(result.url);
        setHistory((h) => [result, ...h]);
      }
      setDialogueUrls(urls);
      setDialogueProgress("正在拼接音频…");
      const blob = await concatWavUrls(urls, dialogueGap);
      const blobUrl = URL.createObjectURL(blob);
      setDialogueBlobUrl(blobUrl);
      setDialogueProgress("完成");
    } catch (e) {
      setError(e instanceof Error ? e.message : "对话生成失败");
    } finally {
      setBusy(false);
    }
  };

  const device = health?.device ?? "…";
  const ready = health?.status === "ready";

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <header className="mb-8 border-b pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Mic2 className="size-7" />
          <h1 className="text-2xl font-semibold tracking-tight">Caramel-2 本地语音工作台</h1>
        </div>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          基于{" "}
          <a
            className="underline"
            href="https://github.com/naklecha/caramel-2"
            target="_blank"
            rel="noreferrer"
          >
            naklecha/caramel-2
          </a>{" "}
         （Apache-2.0，Cloudy）· 台词在你本机运行，不离开设备
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {healthErr ? (
            <Badge variant="destructive">引擎：{healthErr}</Badge>
          ) : ready ? (
            <Badge variant="secondary">引擎就绪 · 设备 {device}</Badge>
          ) : (
            <Badge variant="outline">
              <Loader2 className="animate-spin" /> 引擎加载中…
            </Badge>
          )}
          <Badge variant="outline">仅英文合成</Badge>
        </div>
        {device.includes("CPU") && (
          <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-950 dark:text-amber-100">
            CPU 模式下每句短台词可能需要<strong>数分钟</strong>。默认 best-of=1、步数 10。生成过程中请勿重复点击。
          </p>
        )}
      </header>

      <div className="mb-4 flex gap-2">
        <Button
          variant={tab === "single" ? "default" : "outline"}
          size="sm"
          onClick={() => setTab("single")}
        >
          单句合成
        </Button>
        <Button
          variant={tab === "dialogue" ? "default" : "outline"}
          size="sm"
          onClick={() => setTab("dialogue")}
        >
          双人对话
        </Button>
      </div>

      {tab === "single" ? (
        <Card>
          <CardHeader>
            <CardTitle>单句合成</CardTitle>
            <CardDescription>支持 um、结巴与停顿标记 &lt;p:200&gt; / &lt;p:500&gt; / &lt;p:900&gt;</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex, i) => (
                <Button
                  key={ex}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setText(ex)}
                  title={ex}
                >
                  示例 {i + 1}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground line-clamp-2">{EXAMPLES.join(" · ")}</p>
            <div>
              <Label htmlFor="text">英文台词</Label>
              <Textarea
                id="text"
                className="mt-1 min-h-[100px]"
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={busy}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>声音</Label>
                <div className="mt-1 flex flex-col gap-1">
                  {VOICES.map((v) => (
                    <label key={v} className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        checked={voice === v}
                        onChange={() => setVoice(v)}
                        disabled={busy}
                      />
                      {v === "caramel-2-female" ? "女声" : "男声"}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <Label>语气</Label>
                <select
                  className="mt-1 w-full rounded-lg border border-input bg-background px-2 py-2 text-sm"
                  value={tone}
                  onChange={(e) => setTone(e.target.value as Tone)}
                  disabled={busy}
                >
                  {TONES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <ParamRow
              seed={seed}
              setSeed={setSeed}
              lockSeed={lockSeed}
              setLockSeed={setLockSeed}
              steps={steps}
              setSteps={setSteps}
              bestOf={bestOf}
              setBestOf={setBestOf}
              disabled={busy}
            />
            <Button disabled={busy || !ready} onClick={() => void runGenerate()}>
              {busy ? (
                <>
                  <Loader2 className="animate-spin" /> 生成中 {formatSeconds(elapsed)}
                </>
              ) : (
                "生成语音"
              )}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
            {current && (
              <ResultPanel result={current} audioRef={audioRef} label="当前结果" />
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>双人对话</CardTitle>
            <CardDescription>
              每行「台词」，或「声音|语气|台词」。将逐行调用引擎，再在浏览器内拼接（默认行间 400ms 静音）。
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Textarea
              className="min-h-[140px] font-mono text-sm"
              value={dialogueRaw}
              onChange={(e) => setDialogueRaw(e.target.value)}
              disabled={busy}
            />
            <div className="flex items-center gap-2 text-sm">
              <Label htmlFor="gap">行间停顿 (ms)</Label>
              <input
                id="gap"
                type="number"
                className="w-24 rounded-lg border border-input px-2 py-1"
                value={dialogueGap}
                onChange={(e) => setDialogueGap(Number(e.target.value))}
                disabled={busy}
              />
            </div>
            <ParamRow
              seed={seed}
              setSeed={setSeed}
              lockSeed={lockSeed}
              setLockSeed={setLockSeed}
              steps={steps}
              setSteps={setSteps}
              bestOf={bestOf}
              setBestOf={setBestOf}
              disabled={busy}
            />
            <Button disabled={busy || !ready} onClick={() => void runDialogue()}>
              {busy ? (
                <>
                  <Loader2 className="animate-spin" /> {dialogueProgress || formatSeconds(elapsed)}
                </>
              ) : (
                "逐行生成并拼接"
              )}
            </Button>
            {dialogueBlobUrl && (
              <div className="rounded-xl border p-4">
                <p className="mb-2 text-sm font-medium">整段对话</p>
                <audio controls src={dialogueBlobUrl} className="w-full" />
                <a
                  href={dialogueBlobUrl}
                  download="caramel-dialogue.wav"
                  className="mt-2 inline-flex items-center gap-1 text-sm underline"
                >
                  <Download className="size-4" /> 下载合并 WAV
                </a>
              </div>
            )}
            {dialogueUrls.length > 0 && !dialogueBlobUrl && (
              <p className="text-xs text-muted-foreground">已生成 {dialogueUrls.length} 段</p>
            )}
          </CardContent>
        </Card>
      )}

      {history.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-medium">本次会话历史</h2>
          <ul className="flex flex-col gap-3">
            {history.map((h) => (
              <li key={h.id}>
                <ResultPanel result={h} compact />
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-12 text-xs text-muted-foreground">
        NOTICE：本引擎含 Cloudy（https://cloudy.so）署名，详见 engine/LICENSE 与 engine/NOTICE。
      </footer>
    </div>
  );
}

function ParamRow(props: {
  seed: number;
  setSeed: (n: number) => void;
  lockSeed: boolean;
  setLockSeed: (v: boolean) => void;
  steps: number;
  setSteps: (n: number) => void;
  bestOf: number;
  setBestOf: (n: number) => void;
  disabled: boolean;
}) {
  const {
    seed,
    setSeed,
    lockSeed,
    setLockSeed,
    steps,
    setSteps,
    bestOf,
    setBestOf,
    disabled,
  } = props;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div>
        <Label>Seed</Label>
        <div className="mt-1 flex gap-2">
          <input
            type="number"
            className="w-full rounded-lg border border-input px-2 py-1 text-sm"
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value))}
            disabled={disabled || !lockSeed}
          />
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            title="随机 seed"
            disabled={disabled}
            onClick={() => setSeed(normalizeSeed(undefined))}
          >
            <RefreshCw />
          </Button>
        </div>
        <label className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={lockSeed}
            onChange={(e) => setLockSeed(e.target.checked)}
            disabled={disabled}
          />
          固定 seed
        </label>
      </div>
      <div>
        <Label>扩散步数</Label>
        <input
          type="number"
          className="mt-1 w-full rounded-lg border border-input px-2 py-1 text-sm"
          value={steps}
          onChange={(e) => setSteps(Number(e.target.value))}
          disabled={disabled}
        />
      </div>
      <div>
        <Label>best-of</Label>
        <input
          type="number"
          className="mt-1 w-full rounded-lg border border-input px-2 py-1 text-sm"
          value={bestOf}
          onChange={(e) => setBestOf(Number(e.target.value))}
          disabled={disabled}
        />
      </div>
    </div>
  );
}

function ResultPanel({
  result,
  audioRef,
  label,
  compact,
}: {
  result: GenResult;
  audioRef?: RefObject<HTMLAudioElement | null>;
  label?: string;
  compact?: boolean;
}) {
  return (
    <div className={`rounded-xl border bg-card ${compact ? "p-3" : "p-4"}`}>
      {label && <p className="mb-2 text-sm font-medium">{label}</p>}
      <p className="text-sm line-clamp-2">{result.text}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {result.voice} · {result.style} · seed {result.seed} · 步数 {result.steps} · best-of{" "}
        {result.best_of} · 音频 {result.duration.toFixed(2)}s · 生成耗时{" "}
        {formatSeconds(result.elapsed)}
      </p>
      {result.peaks && <Waveform peaks={result.peaks} />}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <audio ref={audioRef} controls src={result.url} className="min-w-[200px] flex-1" />
        <a
          href={result.url}
          download={result.name}
          className="inline-flex items-center gap-1 text-sm text-primary underline"
        >
          <Download className="size-4" /> WAV
        </a>
      </div>
    </div>
  );
}