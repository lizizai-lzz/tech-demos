export const MAX_TEXT_LENGTH = 800;

export const PAUSE_TAGS = ["<p:200>", "<p:500>", "<p:900>"] as const;

export const TONES = ["normal", "thinking", "happy", "excited", "serious", "shout"] as const;
export type Tone = (typeof TONES)[number];

export const VOICES = ["caramel-2-female", "caramel-2-male"] as const;
export type Voice = (typeof VOICES)[number];

export type DialogueLine = {
  text: string;
  voice: Voice;
  tone: Tone;
};

export function validateText(text: string): { ok: true; text: string } | { ok: false; error: string } {
  const t = text.trim();
  if (!t) return { ok: false, error: "台词不能为空。" };
  if (t.length > MAX_TEXT_LENGTH) {
    return { ok: false, error: `台词过长（最多 ${MAX_TEXT_LENGTH} 字）。` };
  }
  return { ok: true, text: t };
}

/** 解析台词中的停顿标记（不校验未知标签）。 */
export function parsePauseMarkers(text: string): { tag: string; index: number }[] {
  const out: { tag: string; index: number }[] = [];
  for (const tag of PAUSE_TAGS) {
    let i = 0;
    while (true) {
      const at = text.indexOf(tag, i);
      if (at < 0) break;
      out.push({ tag, index: at });
      i = at + tag.length;
    }
  }
  return out.sort((a, b) => a.index - b.index);
}

export function normalizeSteps(steps: number): number {
  if (!Number.isFinite(steps)) return 10;
  return Math.min(64, Math.max(4, Math.round(steps)));
}

export function normalizeBestOf(bestOf: number): number {
  if (!Number.isFinite(bestOf)) return 1;
  return Math.min(4, Math.max(1, Math.round(bestOf)));
}

export function normalizeSeed(seed: number | null | undefined): number {
  if (seed == null || !Number.isFinite(seed)) {
    return Math.floor(Math.random() * 1_000_000);
  }
  return Math.min(2 ** 31 - 1, Math.max(0, Math.floor(seed)));
}

/** 双人对话：每行 `声音|语气|台词` 或仅台词（沿用默认）。 */
export function parseDialogueScript(
  raw: string,
  defaults: { voice: Voice; tone: Tone },
): { ok: true; lines: DialogueLine[] } | { ok: false; error: string } {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return { ok: false, error: "剧本至少需要一行。" };
  if (lines.length > 24) return { ok: false, error: "剧本最多 24 行（CPU 上逐行较慢）。" };

  const parsed: DialogueLine[] = [];
  for (const line of lines) {
    const parts = line.split("|").map((p) => p.trim());
    if (parts.length === 1) {
      const v = validateText(parts[0]!);
      if (!v.ok) return v;
      parsed.push({ text: v.text, voice: defaults.voice, tone: defaults.tone });
    } else if (parts.length === 3) {
      const [voiceRaw, toneRaw, textRaw] = parts;
      if (!VOICES.includes(voiceRaw as Voice)) {
        return { ok: false, error: `未知声音：${voiceRaw}` };
      }
      if (!TONES.includes(toneRaw as Tone)) {
        return { ok: false, error: `未知语气：${toneRaw}` };
      }
      const v = validateText(textRaw ?? "");
      if (!v.ok) return v;
      parsed.push({
        text: v.text,
        voice: voiceRaw as Voice,
        tone: toneRaw as Tone,
      });
    } else {
      return {
        ok: false,
        error: '格式应为「台词」或「声音|语气|台词」，例如 caramel-2-female|happy|Hello!',
      };
    }
  }
  return { ok: true, lines: parsed };
}