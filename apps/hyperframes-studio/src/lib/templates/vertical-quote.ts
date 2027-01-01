import type { TemplateParams } from "../template-types.ts"
import { compositionShell } from "../template-shell.ts"

export function buildVerticalQuoteTemplate(params: TemplateParams): string {
  const w = 1080
  const h = 1920
  const duration = 7
  const primary = params.primaryColor
  const accent = params.accentColor
  const title = escapeHtml(params.title || "用 HTML 描述时间轴")
  const subtitle = escapeHtml(params.subtitle || "改一行代码，画面立刻更新")
  const pace = clamp(params.pace, 0.6, 1.6)
  const keyword = title.split(" ")[0]?.slice(0, 6) || "HTML"

  const css = `
body{margin:0;background:#020617;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#root{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:radial-gradient(900px 700px at 50% 10%,${primary}44,transparent),linear-gradient(180deg,#020617,#0f172a)}
.clip{position:absolute;box-sizing:border-box}
.glow{left:80px;right:80px;top:260px;height:520px;border-radius:40px;background:linear-gradient(135deg,${primary}55,${accent}33);filter:blur(0px)}
.tag{left:80px;top:120px;padding:12px 22px;border-radius:999px;background:#0f172a;border:1px solid ${accent}88;color:${accent};font-size:26px}
.quote{left:80px;right:80px;top:320px;color:#f8fafc;font-size:64px;line-height:1.35;font-weight:700}
.quote em{font-style:normal;color:${accent}}
.sub{left:80px;right:80px;top:780px;color:#cbd5e1;font-size:36px;line-height:1.5}
.progress-track{left:80px;right:80px;bottom:220px;height:14px;border-radius:999px;background:#1e293b;overflow:hidden}
.progress-fill{height:100%;width:0%;background:linear-gradient(90deg,${primary},${accent});border-radius:999px}
.brand{left:0;right:0;bottom:80px;text-align:center;color:#94a3b8;font-size:28px;letter-spacing:.2em}
`

  const body = `
<div id="glow" class="clip glow" data-start="0" data-duration="${duration}" data-track-index="0"></div>
<p id="tag" class="clip tag" data-start="0.2" data-duration="3" data-track-index="1">知识金句</p>
<h1 id="quote" class="clip quote" data-start="0.5" data-duration="5.5" data-track-index="2">「<em>${highlightKeyword(title, keyword)}</em>」<br/>${subtitle}</h1>
<p id="hint" class="clip sub" data-start="2.5" data-duration="4" data-track-index="3">适合短视频封面、片头金句与口播铺垫</p>
<div id="progress-track" class="clip progress-track" data-start="0" data-duration="${duration}" data-track-index="4">
  <div id="progress-fill" class="progress-fill"></div>
</div>
<p id="brand" class="clip brand" data-start="0" data-duration="${duration}" data-track-index="5">HYPERFRAMES STUDIO</p>
`

  const timelineScript = `
const pace = ${pace};
const tl = gsap.timeline({ paused: true });
tl.fromTo('#glow', { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9 * pace, ease: 'power2.out' }, 0);
tl.fromTo('#tag', { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45 * pace, ease: 'power2.out' }, 0.25);
tl.fromTo('#quote', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 * pace, ease: 'power3.out' }, 0.55);
tl.fromTo('#hint', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6 * pace, ease: 'power2.out' }, 2.5);
tl.fromTo('#progress-fill', { width: '0%' }, { width: '100%', duration: ${duration - 0.5} * pace, ease: 'none' }, 0.4);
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

function highlightKeyword(title: string, keyword: string): string {
  const safe = escapeHtml(title)
  const safeKw = escapeHtml(keyword)
  if (!safe.includes(safeKw)) return safe
  return safe.replace(safeKw, `<em>${safeKw}</em>`)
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