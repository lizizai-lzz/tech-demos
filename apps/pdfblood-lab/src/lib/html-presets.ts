export type HtmlPresetId = 'invoice' | 'report' | 'spec'

export const HTML_PRESETS: Record<
  HtmlPresetId,
  { label: string; description: string; html: string }
> = {
  invoice: {
    label: '商业发票 Invoice',
    description: 'A5 风格发票，适合 fromHtml 速度演示',
    html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { font-family: system-ui, sans-serif; margin: 0; padding: 28px; color: #1a1410; background: #fff; }
  h1 { font-size: 22px; margin: 0 0 4px; letter-spacing: 0.02em; }
  .meta { font-size: 11px; color: #5c5348; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border-bottom: 1px solid #d9d2c6; padding: 8px 6px; text-align: left; }
  th { font-weight: 600; background: #f3efe6; }
  .total { margin-top: 16px; text-align: right; font-size: 14px; font-weight: 700; }
  .stamp { margin-top: 24px; padding: 10px; border: 2px solid #c41e3a; color: #c41e3a; display: inline-block; font-size: 11px; }
</style>
</head>
<body>
<h1>Invoice 2026-017</h1>
<p class="meta">pdfblood Lab · Issued 2026-12-30 · Client: Demo Co.</p>
<table>
  <thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
  <tbody>
    <tr><td>WASM PDF engine integration</td><td>1</td><td>$1,200</td><td>$1,200</td></tr>
    <tr><td>HTML to PDF verification</td><td>3</td><td>$180</td><td>$540</td></tr>
    <tr><td>Support (30 days)</td><td>1</td><td>$0</td><td>$0</td></tr>
  </tbody>
</table>
<p class="total">Total: $1,740</p>
<span class="stamp">Printed with pdfblood fromHtml</span>
</body>
</html>`,
  },
  report: {
    label: '技术简报 Tech Report',
    description: '多级标题与代码块排版',
    html: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<style>
  body { font-family: Georgia, serif; max-width: 640px; margin: 32px auto; padding: 0 24px; line-height: 1.55; color: #1a1410; }
  h1 { font-size: 26px; border-bottom: 2px solid #1a1410; padding-bottom: 8px; }
  h2 { font-size: 16px; margin-top: 28px; text-transform: uppercase; letter-spacing: 0.08em; }
  code, pre { font-family: ui-monospace, monospace; font-size: 11px; background: #f3efe6; }
  pre { padding: 12px; overflow: hidden; }
  ul { padding-left: 20px; }
</style>
</head>
<body>
<h1>pdfblood WASM 技术简报</h1>
<p>在浏览器 Web Worker 中运行 <strong>pdfblood.wasm</strong>，主线程保持 60fps 响应。</p>
<h2>关键指标</h2>
<ul>
  <li>364 页 → Markdown：约 440 ms（官方基准）</li>
  <li>单页 HTML 发票 → PDF：约 8 ms</li>
  <li>二进制体积：约 8.1 MB（单文件）</li>
</ul>
<h2>示例调用</h2>
<pre>const pdf = await open(bytes, { maxMemory: '256M' })
const md = await pdf.extractMarkdown()
await pdf.close()</pre>
<p><em>无 Python、无 Chromium、无云端 API。</em></p>
</body>
</html>`,
  },
  spec: {
    label: '单页清单 Spec Sheet',
    description: '紧凑参数表 + 勾选清单',
    html: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<style>
  body { font-family: system-ui, sans-serif; margin: 24px; font-size: 12px; color: #1a1410; }
  h1 { font-size: 18px; margin-bottom: 4px; }
  .grid { display: grid; grid-template-columns: 140px 1fr; gap: 6px 12px; margin: 16px 0; }
  .grid div:nth-child(odd) { font-weight: 600; color: #5c5348; }
  .check { margin: 8px 0; }
  .check::before { content: "☑ "; color: #c41e3a; }
</style>
</head>
<body>
<h1>打印作业规格单</h1>
<p>订单 #PB-LAB-001 · 单页 A4</p>
<div class="grid">
  <div>纸张</div><div>90g 未涂布机械浆</div>
  <div>色彩</div><div>黑 + Pantone 485C 红</div>
  <div>出血</div><div>3 mm 四边</div>
  <div>引擎</div><div>pdfblood fromHtml + merge</div>
</div>
<p class="check">校样 PDF 已在 Read 面板验证</p>
<p class="check">表格 Markdown / CSV / JSON 已导出</p>
<p class="check">页码旋转与合并测试通过</p>
</body>
</html>`,
  },
}