import type { TemplateParams } from "../template-types.ts"
import { compositionShell } from "../template-shell.ts"

export function buildAiIntroTemplate(params: TemplateParams): string {
  const w = 1920
  const h = 1080
  const duration = 8
  const primary = params.primaryColor
  const accent = params.accentColor
  const title = escapeHtml(params.title || "AI 如何让视频制作像写网页一样简单")
  const subtitle = escapeHtml(params.subtitle || "HyperFrames · HTML 即时间轴")
  const pace = clamp(params.pace, 0.6, 1.6)

  const css = `
body{margin:0;background:#05070f;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#root{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:radial-gradient(1200px 800px at 70% 30%,${primary}33,transparent),linear-gradient(145deg,#05070f 0%,#0c1224 55%,#05070f 100%)}
.clip{position:absolute;box-sizing:border-box}
.grid{inset:0;opacity:.35;background-image:linear-gradient(${accent}22 1px,transparent 1px),linear-gradient(90deg,${accent}22 1px,transparent 1px);background-size:48px 48px}
.ring{left:120px;top:120px;width:320px;height:320px;border-radius:50%;border:3px solid ${accent}88;box-shadow:0 0 80px ${accent}55}
.ring-b{right:160px;bottom:140px;width:220px;height:220px;border-radius:50%;background:linear-gradient(135deg,${primary}aa,${accent}66)}
.badge{left:120px;top:520px;padding:14px 28px;border-radius:999px;background:${primary}33;border:1px solid ${accent}66;color:${accent};font-size:28px;letter-spacing:.12em}
.title{left:0;right:0;top:300px;text-align:center;color:#f8fafc;font-size:92px;font-weight:800;line-height:1.08;text-shadow:0 18px 60px #0008}
.chars span{display:inline-block}
.card{left:120px;right:120px;bottom:120px;padding:36px 48px;border-radius:24px;background:linear-gradient(90deg,${primary}55,${accent}33);border:1px solid #fff2;color:#f1f5f9;font-size:40px;font-weight:600}
`

  const body = `
<div id="grid" class="clip grid" data-start="0" data-duration="${duration}" data-track-index="0"></div>
<div id="ring-a" class="clip ring" data-start="0" data-duration="${duration}" data-track-index="1"></div>
<div id="ring-b" class="clip ring-b" data-start="0" data-duration="${duration}" data-track-index="2"></div>
<div id="badge" class="clip badge" data-start="0.3" data-duration="3.2" data-track-index="3">AI 科普</div>
<h1 id="title" class="clip title" data-start="0.5" data-duration="5.5" data-track-index="4"><span class="chars">${spreadChars(
    title,
  )}</span></h1>
<p id="subtitle" class="clip card" data-start="4.2" data-duration="3.5" data-track-index="5">${subtitle}</p>
`

  const timelineScript = `
const pace = ${pace};
const tl = gsap.timeline({ paused: true });
tl.fromTo('#grid', { scale: 1.08, opacity: 0 }, { scale: 1, opacity: 0.35, duration: 1.2 * pace, ease: 'power2.out' }, 0);
tl.fromTo('#ring-a', { scale: 0.6, rotate: -30, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1.1 * pace, ease: 'back.out(1.4)' }, 0.2);
tl.fromTo('#ring-b', { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 0.9, duration: 1 * pace, ease: 'power3.out' }, 0.5);
tl.fromTo('#badge', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 * pace, ease: 'power2.out' }, 0.35);
tl.fromTo('#title .chars span', { y: 48, opacity: 0, rotateX: -40 }, { y: 0, opacity: 1, rotateX: 0, duration: 0.55 * pace, stagger: 0.04 * pace, ease: 'power3.out' }, 0.55);
tl.fromTo('#subtitle', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 * pace, ease: 'power2.out' }, 4.2);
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

function spreadChars(text: string): string {
  return [...text]
    .map((ch) =>
      ch === " "
        ? '<span>&nbsp;</span>'
        : `<span>${escapeHtml(ch)}</span>`,
    )
    .join("")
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