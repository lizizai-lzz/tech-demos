import type { TemplateParams } from "../template-types.ts"
import { compositionShell } from "../template-shell.ts"

export function buildDataGrowthTemplate(params: TemplateParams): string {
  const w = 1920
  const h = 1080
  const duration = 9
  const primary = params.primaryColor
  const accent = params.accentColor
  const title = escapeHtml(params.title || "核心指标季度增长")
  const subtitle = escapeHtml(params.subtitle || "活跃用户 +128% · 留存率 76%")
  const pace = clamp(params.pace, 0.6, 1.6)

  const css = `
body{margin:0;background:#0b1020;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#root{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:linear-gradient(180deg,#0b1020,#111827)}
.clip{position:absolute;box-sizing:border-box}
.panel{left:80px;top:80px;right:80px;bottom:200px;border-radius:32px;background:#0f172aee;border:1px solid #334155}
.label{left:120px;top:120px;color:#94a3b8;font-size:32px;letter-spacing:.08em}
.metric{left:120px;top:190px;color:#f8fafc;font-size:120px;font-weight:800;font-variant-numeric:tabular-nums}
.metric small{font-size:48px;color:${accent};margin-left:12px}
.bar-wrap{left:120px;top:420px;width:1680px;height:320px;display:flex;align-items:flex-end;gap:36px}
.bar{flex:1;border-radius:16px 16px 6px 6px;background:linear-gradient(180deg,${accent},${primary});transform-origin:bottom center}
.bar-labels{left:120px;top:760px;width:1680px;display:flex;justify-content:space-between;color:#cbd5e1;font-size:28px}
.caption{left:0;right:0;bottom:0;height:160px;background:linear-gradient(90deg,${primary}cc,${accent}99);display:flex;align-items:center;padding:0 80px;color:#f8fafc;font-size:44px;font-weight:600}
`

  const body = `
<div id="panel" class="clip panel" data-start="0" data-duration="${duration}" data-track-index="0"></div>
<p id="label" class="clip label" data-start="0.2" data-duration="${duration}" data-track-index="1">DATA CARD</p>
<div id="metric" class="clip metric" data-start="0.4" data-duration="${duration}" data-track-index="2"><span id="metric-val">0</span><small>%</small></div>
<div id="bars" class="clip bar-wrap" data-start="1.2" data-duration="6.5" data-track-index="3">
  <div id="b1" class="bar" style="height:42%"></div>
  <div id="b2" class="bar" style="height:58%"></div>
  <div id="b3" class="bar" style="height:73%"></div>
  <div id="b4" class="bar" style="height:100%"></div>
</div>
<div id="bar-labels" class="clip bar-labels" data-start="1.4" data-duration="6" data-track-index="4">
  <span>Q1</span><span>Q2</span><span>Q3</span><span>Q4</span>
</div>
<p id="caption" class="clip caption" data-start="5.8" data-duration="3" data-track-index="5">${title} · ${subtitle}</p>
`

  const timelineScript = `
const pace = ${pace};
const counter = { val: 0 };
const tl = gsap.timeline({ paused: true });
tl.fromTo('#panel', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 * pace, ease: 'power2.out' }, 0);
tl.fromTo('#label', { opacity: 0 }, { opacity: 1, duration: 0.4 * pace }, 0.25);
tl.to(counter, { val: 128, duration: 2.2 * pace, ease: 'power2.out', onUpdate: () => {
  const el = document.getElementById('metric-val');
  if (el) el.textContent = String(Math.round(counter.val));
}}, 0.5);
tl.fromTo('#b1', { scaleY: 0 }, { scaleY: 1, duration: 0.55 * pace, ease: 'power2.out' }, 1.2);
tl.fromTo('#b2', { scaleY: 0 }, { scaleY: 1, duration: 0.6 * pace, ease: 'power2.out' }, 1.45);
tl.fromTo('#b3', { scaleY: 0 }, { scaleY: 1, duration: 0.65 * pace, ease: 'power2.out' }, 1.7);
tl.fromTo('#b4', { scaleY: 0 }, { scaleY: 1, duration: 0.75 * pace, ease: 'power2.out' }, 1.95);
tl.fromTo('#caption', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 * pace, ease: 'power2.out' }, 5.8);
window.__timelines['main'] = tl;
`

  return compositionShell({
    compositionId: "main",
    width: w,
    height: h,
    duration,
    css,
    body,
    timelineScript,
  })
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}