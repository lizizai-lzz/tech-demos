/** 解码 WAV 并绘制波形采样（归一化 0–1）。 */
export async function decodeWavPeaks(
  url: string,
  barCount = 120,
): Promise<{ duration: number; peaks: number[] }> {
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const ctx = new AudioContext();
  const audio = await ctx.decodeAudioData(buf.slice(0));
  const ch = audio.getChannelData(0);
  const block = Math.max(1, Math.floor(ch.length / barCount));
  const peaks: number[] = [];
  for (let i = 0; i < barCount; i++) {
    let max = 0;
    const start = i * block;
    const end = Math.min(ch.length, start + block);
    for (let j = start; j < end; j++) {
      const v = Math.abs(ch[j] ?? 0);
      if (v > max) max = v;
    }
    peaks.push(max);
  }
  const peakMax = Math.max(...peaks, 1e-6);
  await ctx.close();
  return { duration: audio.duration, peaks: peaks.map((p) => p / peakMax) };
}

/** 将多段 WAV（48kHz 单声道/多声道）按顺序拼接，行间插入静音（毫秒）。 */
export async function concatWavUrls(
  urls: string[],
  gapMs: number,
): Promise<Blob> {
  const ctx = new AudioContext({ sampleRate: 48000 });
  const buffers: AudioBuffer[] = [];
  for (const url of urls) {
    const res = await fetch(url);
    const ab = await res.arrayBuffer();
    buffers.push(await ctx.decodeAudioData(ab.slice(0)));
  }
  const sr = 48000;
  const gapSamples = Math.floor((gapMs / 1000) * sr);
  let total = 0;
  for (const b of buffers) total += b.length;
  if (buffers.length > 1) total += gapSamples * (buffers.length - 1);

  const channels = Math.max(...buffers.map((b) => b.numberOfChannels), 1);
  const offline = new OfflineAudioContext(channels, total, sr);
  let offset = 0;
  for (let i = 0; i < buffers.length; i++) {
    const b = buffers[i]!;
    const src = offline.createBufferSource();
    src.buffer = b;
    src.connect(offline.destination);
    src.start(offset / sr);
    offset += b.length;
    if (i < buffers.length - 1) offset += gapSamples;
  }
  const rendered = await offline.startRendering();
  const wav = audioBufferToWav(rendered);
  await ctx.close();
  return new Blob([wav], { type: "audio/wav" });
}

function audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
  const numCh = buffer.numberOfChannels;
  const sr = buffer.sampleRate;
  const frames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numCh * bytesPerSample;
  const dataSize = frames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeStr = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);
  let pos = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, buffer.getChannelData(c)[i] ?? 0));
      view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      pos += 2;
    }
  }
  return ab;
}

export function formatSeconds(s: number): string {
  if (!Number.isFinite(s)) return "—";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return m > 0 ? `${m} 分 ${sec} 秒` : `${sec} 秒`;
}