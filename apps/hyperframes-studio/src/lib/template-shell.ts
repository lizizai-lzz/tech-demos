import { INLINE_GSAP_SCRIPT } from "./gsap-inline.ts"

export function compositionShell(options: {
  compositionId: string
  width: number
  height: number
  duration: number
  css: string
  body: string
  timelineScript: string
}): string {
  const { compositionId, width, height, duration, css, body, timelineScript } =
    options
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=${width}, height=${height}" />
<style>
${css}
</style>
</head>
<body>
<div
  id="root"
  data-composition-id="${compositionId}"
  data-start="0"
  data-duration="${duration}"
  data-width="${width}"
  data-height="${height}"
>
${body}
</div>
<script>${INLINE_GSAP_SCRIPT}</script>
<script>
window.__timelines = window.__timelines || {};
${timelineScript}
</script>
</body>
</html>`
}