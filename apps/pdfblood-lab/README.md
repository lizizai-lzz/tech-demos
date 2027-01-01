# pdfblood Lab

单用户、零后端的 **pdfblood** 浏览器工作台：在 Web Worker 中加载 vendored 的 `pdfblood.wasm`，演示 PDF 阅读/表格提取、HTML → PDF（`fromHtml`）以及旋转/选页/合并。

## Agent 一键本地启动

```bash
cd apps/pdfblood-lab && bun install && bun run dev
```

浏览器打开终端里显示的本地 URL（默认 `http://localhost:5173`）。

## 其他命令

```bash
cd apps/pdfblood-lab && bun run build
cd apps/pdfblood-lab && bun test
```

## WASM 运行时

因 npm `pdfblood` 包受仓库 `minimumReleaseAge` 限制，运行时文件来自上游 MIT 仓库，位于 `public/pdfblood/`：

- `browser.mjs` / `core.mjs` / `pdfblood.wasm`
- 示例 `print.pdf`

Worker 入口：`public/pdfblood-lab.worker.mjs`，在 Worker 内 `import './pdfblood/browser.mjs'`。

## 功能切片

1. **Read & Tables** — 自动加载 `print.pdf`，拖拽本地 PDF；首页 Canvas 校样；Markdown / 表格（MD·CSV·JSON）/ 链接 / 图片画廊。
2. **HTML → PDF** — 三套 HTML 预设 + 实时编辑，`fromHtml()` 真机编译。
3. **Page Ops** — `rotate` / `selectPages` / `merge` 与送回 Read 验收。

## 许可

应用代码遵循仓库约定；`public/pdfblood/` 内文件遵循 pdfblood 上游 MIT 许可（见 `LICENSE`）。