# Office Kit Lab — 浏览器里的 Rust/WASM Office 文档解析、图表渲染与双向编辑工作台

> 来源：公开 X 兜底拣选（非本人书签）
> 原始帖子：https://x.com/kushalbyatnal/status/2135424027992666562 （2026-12-22，@kushalbyatnal）
> 开源仓库：https://github.com/extend-hq/office-kit （MIT，npm `@extend-ai/pages@0.6.7`、`@extend-ai/slides@0.6.4`、`@extend-ai/office-charts@0.4.0`）

## Goal
在浏览器里做一个单用户的 **Extend Office Kit** 本地工作台：用 Rust 编译的 WASM 包毫秒级解析与预览 `.docx` / `.pptx`、查看面向 AI Agent 的结构化 Block JSON、对 Word 文档做行内编辑并双向回写导出 `.docx`，同时实时渲染 2D/3D Office Chart XML 为矢量 SVG。

## MVP

**包含（单用户、主路径）：**
- **Word 解析、Agent 透视与双向回写（`@extend-ai/pages@0.6.7`）**：内置 1 份开箱即用的真实 `.docx` 示例文档（含标题、正文、表格与批注）并支持拖拽上传本地 `.docx` / `.odt`；通过 `loadPages()` 在浏览器纯本地解析，展示解析耗时（ms）与 Block 统计，分栏查看 **HTML 渲染预览** 与 **Agent 结构化 Block JSON**；支持在界面中直接修改段落文本后调用 `serialize_docx_wasm(model, package)` 回写并下载新的 `.docx`（同时支持点击重新解析校验回写结果）。
- **PowerPoint 幻灯片结构透视（`@extend-ai/slides@0.6.4`）**：内置 1 份多页真实 `.pptx` 示例演示文稿并支持拖拽上传本地 `.pptx` / `.odp`；展示解析耗时（ms）、左侧页码导航、主视图幻灯片 HTML 预览（`export_presentation_wasm`）及右侧对应页的 Agent 结构化块清单（`parse_presentation_bundle_wasm`）。
- **Office 图表 SVG 渲染实验室（`@extend-ai/office-charts@0.4.0`）**：加载 `@extend-ai/office-charts/full`，内置 4 个典型 Office Open XML 图表预设（2D 分组柱状图、折线面积趋势图、3D 饼图、3D 圆锥/散点图）；支持调整数值参数或直接编辑 Chart XML，毫秒级调用 `renderChart(xml, options)` 输出高保真矢量 SVG，并支持一键下载 `.svg`。
- **依赖与运行护栏**：先在 `apps/office-kit-lab/bunfig.toml` 写明 `minimumReleaseAge = 259200`；锁定 `@extend-ai/pages@0.6.7`、`@extend-ai/slides@0.6.4`、`@extend-ai/office-charts@0.4.0`（均发布于 2026-12-22，满足 72 小时发布年龄护栏）。在 `README.md` 中提供 Agent 可读的一键本地启动教程（`cd apps/office-kit-lab && bun install && bun run dev`）。

**明确不做（Outs）：**
- 不做账号登录、云端存储、多人协同或分享链接。
- 不接外部 LLM API（保持 100% 本地离线可跑，聚焦 Office Kit 本身的 WASM 解析、渲染与回写能力）。
- 不做完整富文本 WYSIWYG 排版器或 Excel 公式计算引擎（仅覆盖 Word 段落级编辑回写、PPT 结构预览与 Office Chart XML 渲染）。
- 不做多语言切换（界面用简体中文）。

## Tasks（垂直切片，按序交付）

1. **脚手架与护栏**：在 `apps/office-kit-lab/` 先建 `bunfig.toml`（`minimumReleaseAge = 259200`），用 `bunx create-vite` 初始化 React + TypeScript 项目，接入 shadcn/ui 极简样式，安装 `@extend-ai/pages@0.6.7`、`@extend-ai/slides@0.6.4`、`@extend-ai/office-charts@0.4.0`，确认 Vite 开发与生产构建都能正确加载各包的 `.wasm` 资源。
2. **Word 解析与双向编辑闭环**：内置合法的 `.docx` 示例文件（或通过轻量生成脚本预置到 `public/samples/`），完成默认加载 → `loadPages()` WASM 解析 → 耗时统计 + HTML 预览 + Block JSON 检查 → 行内改字 → `serialize_docx_wasm` 导出并可重新解析验证；支持拖拽上传本地 `.docx`。
3. **PowerPoint 幻灯片透视闭环**：预置多页合法 `.pptx` 示例文件，接通 `loadSlides()` 解析、页码切换、HTML 预览与每页结构化 Block JSON 检查，并支持拖拽上传本地 `.pptx`。
4. **Office 图表 SVG 实验室与单测**：接通 `@extend-ai/office-charts/full`，补齐 4 个 2D/3D Chart XML 预设、快捷数值调参/XML 编辑、实时 SVG 预览与下载；补充关键解析/回写与图表渲染逻辑的单测，并打磨窄屏布局与错误态提示。
5. **文档与验收素材**：补全 `README.md`（含 MIT 协议说明与 Agent 可读的一键本地启动步骤）；在真实运行的页面录制至少 1 张截图和 1 段视频（演示 Word 解析与改字回写、切换 PPT 幻灯片透视、以及切换 3D 饼图/柱状图实时调参渲染 SVG），附到唯一 PR。

## Stack rationale
- **Bun + Vite + React + TypeScript**：符合仓库规范，开发构建快，易于正确打包和加载 Rust/WASM 模块。
- **`@extend-ai/pages@0.6.7` + `@extend-ai/slides@0.6.4` + `@extend-ai/office-charts@0.4.0`**：Extend Office Kit 官方 MIT 开源 WASM 套件，100% 浏览器端运行、零服务端依赖，精准覆盖文档解析、结构提取、双向回写与 2D/3D Office 图表渲染。
- **shadcn/ui + Tailwind CSS**：极简清晰的标签页与分栏布局，突出文档渲染与图表 SVG 本体。

## Deferred
- 接入 `@extend-ai/office-art` 做独立 SmartArt / 矢量图形检查器。
- 支持批量拖入多份 Office 文档做 Agent Chunk 对比与 Token 估算。
- 接入本地或自带 Key 的 LLM，演示 Agent 自动读取 Block JSON 并提交文档修订。
